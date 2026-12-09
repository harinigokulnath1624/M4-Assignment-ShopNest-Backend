const mongoose = require('mongoose');
const Product = require('../models/Product');

const isValidObjectId = (id) => /^[a-f\d]{24}$/i.test(id) && mongoose.isValidObjectId(id);

const getProducts = async (req, res) => {
  const filter = {};
  if (req.query.category !== undefined) filter.category = req.query.category.trim();
  if (req.query.maxPrice !== undefined) filter.price = { $lte: Number(req.query.maxPrice) };

  const products = await Product.find(filter).sort({ createdAt: -1, _id: 1 }).lean();
  return res.status(200).json({
    success: true,
    count: products.length,
    data: { products },
  });
};

const getProductById = async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: 'Invalid product ID.' });
  }

  const product = await Product.findById(req.params.id);
  if (!product) return res.status(404).json({ success: false, message: 'Product not found.' });
  return res.status(200).json({ success: true, data: { product } });
};

const createProduct = async (req, res) => {
  const allowedFields = ['name', 'category', 'price', 'originalPrice', 'rating', 'imageUrl', 'description'];
  const payload = Object.fromEntries(allowedFields
    .filter((field) => req.body[field] !== undefined)
    .map((field) => [field, req.body[field]]));

  const product = await Product.create(payload);
  return res.status(201).json({ success: true, message: 'Product created successfully.', data: { product } });
};

const updateProduct = async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: 'Invalid product ID.' });
  }

  const allowedFields = ['name', 'category', 'price', 'originalPrice', 'rating', 'imageUrl', 'description'];
  const updates = Object.fromEntries(allowedFields
    .filter((field) => req.body[field] !== undefined)
    .map((field) => [field, req.body[field]]));

  if (Object.keys(updates).length === 0) {
    return res.status(400).json({ success: false, message: 'Provide at least one supported product field to update.' });
  }

  const product = await Product.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
    context: 'query',
  });
  if (!product) return res.status(404).json({ success: false, message: 'Product not found.' });

  return res.status(200).json({ success: true, message: 'Product updated successfully.', data: { product } });
};

const deleteProduct = async (req, res) => {
  if (!isValidObjectId(req.params.id)) {
    return res.status(400).json({ success: false, message: 'Invalid product ID.' });
  }

  const product = await Product.findByIdAndDelete(req.params.id);
  if (!product) return res.status(404).json({ success: false, message: 'Product not found.' });
  return res.status(200).json({ success: true, message: 'Product deleted successfully.' });
};

module.exports = { getProducts, getProductById, createProduct, updateProduct, deleteProduct };
