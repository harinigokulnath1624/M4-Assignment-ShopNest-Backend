const express = require("express");
const { body, param, query } = require("express-validator");
const {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
} = require("../controllers/productController");
const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

const router = express.Router();
const objectIdParam = param("id")
  .matches(/^[a-f\d]{24}$/i)
  .withMessage("A valid MongoDB product ID is required.");
const productFields = [
  body("name")
    .optional()
    .isString()
    .trim()
    .isLength({ min: 2, max: 160 })
    .withMessage("Name must be 2–160 characters."),
  body("category")
    .optional()
    .isString()
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage("Category must be 2–80 characters."),
  body("price")
    .optional()
    .isFloat({ min: 0 })
    .withMessage("Price must be a non-negative number.")
    .toFloat(),
  body("originalPrice")
    .optional({ nullable: true })
    .isFloat({ min: 0 })
    .withMessage("Original price must be non-negative.")
    .toFloat(),
  body("rating")
    .optional({ nullable: true })
    .isFloat({ min: 0, max: 5 })
    .withMessage("Rating must be between 0 and 5.")
    .toFloat(),
  body("imageUrl")
    .optional({ nullable: true })
    .isString()
    .trim()
    .isLength({ max: 2048 })
    .withMessage("Image URL must be at most 2048 characters."),
  body("description")
    .optional({ nullable: true })
    .isString()
    .trim()
    .isLength({ max: 5000 })
    .withMessage("Description must be at most 5000 characters."),
];

router.get(
  "/",
  query("category")
    .optional()
    .isString()
    .trim()
    .notEmpty()
    .withMessage("Category cannot be empty."),
  query("maxPrice")
    .optional()
    .isFloat({ min: 0 })
    .withMessage("maxPrice must be a non-negative number."),

  getProducts,
);
router.get("/:id", objectIdParam, getProductById);
const createProductFields = [
  body("name")
    .isString()
    .trim()
    .isLength({ min: 2, max: 160 })
    .withMessage("Name must be 2–160 characters."),
  body("category")
    .isString()
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage("Category must be 2–80 characters."),
  body("price")
    .isFloat({ min: 0 })
    .withMessage("Price must be a non-negative number.")
    .toFloat(),
  ...productFields.slice(3),
];

router.post(
  "/",
  protect,
  authorize("admin"),
  createProductFields,
  createProduct,
);
router.put(
  "/:id",
  protect,
  authorize("admin"),
  objectIdParam,
  productFields,
  updateProduct,
);
router.delete(
  "/:id",
  protect,
  authorize("admin"),
  objectIdParam,

  deleteProduct,
);

module.exports = router;
