const express = require("express");
const { body, param } = require("express-validator");
const {
  createOrder,
  getMyOrders,
  updateOrderStatus,
} = require("../controllers/orderController");
const { protect } = require("../middleware/authMiddleware");
const { authorize } = require("../middleware/roleMiddleware");

const router = express.Router();

const orderItemsValidation = body("items")
  .isArray({ min: 1, max: 50 })
  .withMessage("Items must be an array containing between 1 and 50 entries.");

router.post(
  "/",
  protect,
  orderItemsValidation,
  body("items.*.productId")
    .isMongoId()
    .withMessage("Each productId must be a valid MongoDB ID."),
  body("items.*.quantity")
    .isInt({ min: 1, max: 1000 })
    .withMessage("Each quantity must be an integer between 1 and 1000."),

  createOrder,
);

router.get("/my", protect, getMyOrders);

router.put(
  "/:id/status",
  protect,
  authorize("admin"),
  param("id").isMongoId().withMessage("A valid MongoDB order ID is required."),
  body("status")
    .isIn(["pending", "shipped", "delivered"])
    .withMessage("Status must be pending, shipped, or delivered."),

  updateOrderStatus,
);

module.exports = router;
