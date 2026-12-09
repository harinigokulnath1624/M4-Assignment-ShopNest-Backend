const mongoose = require('mongoose');

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required.'],
      trim: true,
      minlength: [2, 'Product name must contain at least 2 characters.'],
      maxlength: [160, 'Product name cannot exceed 160 characters.'],
    },
    category: {
      type: String,
      required: [true, 'Product category is required.'],
      trim: true,
      minlength: [2, 'Product category must contain at least 2 characters.'],
      maxlength: [80, 'Product category cannot exceed 80 characters.'],
    },
    price: {
      type: Number,
      required: [true, 'Product price is required.'],
      min: [0, 'Product price cannot be negative.'],
      validate: { validator: Number.isFinite, message: 'Product price must be a finite number.' },
    },
    originalPrice: {
      type: Number,
      min: [0, 'Original price cannot be negative.'],
      validate: { validator: Number.isFinite, message: 'Original price must be a finite number.' },
    },
    rating: {
      type: Number,
      min: [0, 'Rating cannot be below 0.'],
      max: [5, 'Rating cannot exceed 5.'],
    },
    imageUrl: { type: String, trim: true, maxlength: 2048 },
    description: { type: String, trim: true, maxlength: 5000 },
  },
  { timestamps: true, versionKey: false }
);

productSchema.index({ category: 1, price: 1 });

module.exports = mongoose.model('Product', productSchema);
