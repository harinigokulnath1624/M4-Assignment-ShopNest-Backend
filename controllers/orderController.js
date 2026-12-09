const mongoose = require('mongoose');
const Order = require('../models/Order');
const Product = require('../models/Product');

const createOrder = async (req, res) => {
  const { items } = req.body;

  if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
    return res.status(400).json({
      success: false,
      message: 'Provide between 1 and 50 order items.',
    });
  }

  const seenProductIds = new Set();
  for (const item of items) {
    if (!item || !mongoose.isValidObjectId(item.productId)) {
      return res.status(400).json({ success: false, message: 'Every item must contain a valid productId.' });
    }
    const productId = String(item.productId);
    if (seenProductIds.has(productId)) {
      return res.status(400).json({ success: false, message: 'Duplicate product IDs are not allowed. Combine quantities for each product.' });
    }
    seenProductIds.add(productId);
    if (!Number.isInteger(item.quantity) || item.quantity < 1 || item.quantity > 1000) {
      return res.status(400).json({ success: false, message: 'Each item quantity must be a positive integer no greater than 1000.' });
    }
  }

  const productIds = items.map((item) => item.productId);
  const products = await Product.find({ _id: { $in: productIds } }).select('_id name price');
  if (products.length !== items.length) {
    return res.status(400).json({ success: false, message: 'One or more products do not exist.' });
  }

  const productsById = new Map(products.map((product) => [String(product._id), product]));
  const orderItems = items.map((item) => {
    const product = productsById.get(String(item.productId));
    return {
      productId: product._id,
      name: product.name,
      quantity: item.quantity,
      price: product.price,
    };
  });

  // Use only current database prices. GST/tax is intentionally excluded.
  const rawTotal = orderItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
  const totalAmount = Math.round((rawTotal + Number.EPSILON) * 100) / 100;

  const order = await Order.create({
    userId: req.user.id,
    items: orderItems,
    totalAmount,
    status: 'pending',
  });

  return res.status(201).json({
    success: true,
    message: 'Order placed successfully.',
    data: { order },
  });
};

const getMyOrders = async (req, res) => {
  const orders = await Order.find({ userId: req.user.id })
    .sort({ createdAt: -1, _id: -1 })
    .populate('items.productId', 'name category imageUrl');

  return res.status(200).json({
    success: true,
    count: orders.length,
    data: { orders },
  });
};

const updateOrderStatus = async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    return res.status(400).json({ success: false, message: 'Invalid order ID.' });
  }

  const order = await Order.findByIdAndUpdate(
    id,
    { status: req.body.status },
    { new: true, runValidators: true }
  ).populate('items.productId', 'name category imageUrl');

  if (!order) {
    return res.status(404).json({ success: false, message: 'Order not found.' });
  }

  return res.status(200).json({
    success: true,
    message: 'Order status updated successfully.',
    data: { order },
  });
};

module.exports = { createOrder, getMyOrders, updateOrderStatus };
