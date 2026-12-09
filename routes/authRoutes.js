const express = require("express");
const { body } = require("express-validator");
const {
  register,
  login,
  registerAdmin,
} = require("../controllers/authController");
const { ensureAdminAccount } = require("../scripts/seedAdmin");
const router = express.Router();

const emailValidation = body("email")
  .trim()
  .isEmail()
  .withMessage("A valid email address is required.")
  .normalizeEmail();

router.post(
  "/register",

  body("name")
    .isString()
    .trim()
    .isLength({ min: 2, max: 80 })
    .withMessage("Name must be between 2 and 80 characters."),
  emailValidation,
  body("password")
    .isString()
    .isLength({ min: 8, max: 72 })
    .withMessage("Password must be between 8 and 72 characters."),

  register,
);

router.post(
  "/login",

  emailValidation,
  body("password").isString().notEmpty().withMessage("Password is required."),
  login,
);

router.post("/create-admin", registerAdmin);

module.exports = router;
