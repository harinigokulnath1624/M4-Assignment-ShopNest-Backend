require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const Product = require('../models/Product');
const products = require('../data/products.json');

const seedProducts = async () => {
  if (!Array.isArray(products) || products.length !== 12) {
    throw new Error('The ShopNest product seed file must contain exactly 12 products.');
  }

  await connectDB();
  let insertedOrUpdated = 0;

  for (const product of products) {
    const { name, category, ...fields } = product;
    await Product.findOneAndUpdate(
      { name, category },
      { $set: { name, category, ...fields } },
      { upsert: true, new: true, runValidators: true, setDefaultsOnInsert: true }
    );
    insertedOrUpdated += 1;
  }

  console.log(`ShopNest product seed completed: ${insertedOrUpdated} catalogue records inserted or updated.`);
};

seedProducts()
  .catch((error) => {
    console.error('ShopNest product seeding failed:', error.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) await mongoose.connection.close();
  });
