require("dotenv").config();

const mongoose = require("mongoose");
const connectDB = require("../config/db");
const User = require("../models/User");

/**
 * Create the first administrator without exposing a public admin-registration route.
 * Existing regular accounts are never silently promoted by this script.
 */
const ensureAdminAccount = async () => {
  var email = process.env.ADMIN_EMAIL || "adminacc@gmail.com";
  var password = process.env.ADMIN_PASSWORD || "Admin@123!@";
  if (typeof email !== "string" || !email.trim()) {
    throw new Error(
      "ADMIN_EMAIL is required to initialize the administrator account.",
    );
  }
  if (
    typeof password !== "string" ||
    password.length < 8 ||
    password.length > 72
  ) {
    throw new Error("ADMIN_PASSWORD must contain between 8 and 72 characters.");
  }
  if (Buffer.byteLength(password, "utf8") > 72) {
    throw new Error("ADMIN_PASSWORD cannot exceed 72 UTF-8 bytes.");
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new Error("ADMIN_EMAIL must be a valid email address.");
  }
  const existingUser = await User.findOne({ email: normalizedEmail });

  if (existingUser) {
    if (existingUser.role === "admin")
      return { created: false, user: existingUser };
    throw new Error(
      "ADMIN_EMAIL already belongs to a regular user. Choose a different email; this script does not promote existing users.",
    );
  }

  try {
    const admin = await User.create({
      name: "ShopNest Administrator",
      email: normalizedEmail,
      password,
      role: "admin",
    });
    return { created: true, user: admin };
  } catch (error) {
    // Handle a concurrent invocation safely without printing the supplied credentials.
    if (error.code === 11000) {
      const concurrentUser = await User.findOne({ email: normalizedEmail });
      if (concurrentUser && concurrentUser.role === "admin") {
        return { created: false, user: concurrentUser };
      }
    }
    throw error;
  }
};

const run = async () => {
  try {
    if (!process.env.MONGO_URI) throw new Error("MONGO_URI is required.");
    await connectDB();
    const result = await ensureAdminAccount({
      email: process.env.ADMIN_EMAIL,
      password: process.env.ADMIN_PASSWORD,
    });
    console.log(
      result.created
        ? `Administrator account initialized for ${result.user.email}.`
        : `Administrator account already exists for ${result.user.email}; no changes made.`,
    );
  } catch (error) {
    console.error("Administrator initialization failed:", error.message);
    process.exitCode = 1;
  } finally {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.connection.close().catch(() => {});
    }
  }
};

if (require.main === module) run();

module.exports = { ensureAdminAccount };
