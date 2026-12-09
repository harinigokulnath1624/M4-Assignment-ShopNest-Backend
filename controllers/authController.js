const User = require("../models/User");
const generateToken = require("../utils/generateToken");

const publicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  role: user.role,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

const register = async (req, res) => {
  const { name, email, password } = req.body;
  const normalizedEmail = email.toLowerCase().trim();

  const existingUser = await User.findOne({ email: normalizedEmail }).select(
    "_id",
  );
  if (existingUser) {
    return res.status(409).json({
      success: false,
      message: "An account with this email already exists.",
    });
  }

  try {
    // Role is deliberately not read from req.body: public signups are always regular users.
    const user = await User.create({
      name: name.trim(),
      email: normalizedEmail,
      password,
      role: "user",
    });
    const token = generateToken(user);

    return res.status(201).json({
      success: true,
      message: "Registration successful.",
      data: { token, user: publicUser(user) },
    });
  } catch (error) {
    // The unique index also protects against concurrent duplicate registrations.
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "An account with this email already exists.",
      });
    }
    throw error;
  }
};

const login = async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.toLowerCase().trim() }).select(
    "+password",
  );

  // Keep the response identical for an unknown email and an incorrect password.
  if (!user || !(await user.comparePassword(password))) {
    return res
      .status(401)
      .json({ success: false, message: "Invalid email or password." });
  }

  const token = generateToken(user);
  return res.status(200).json({
    success: true,
    message: "Login successful.",
    data: { token, user: publicUser(user) },
  });
};

const registerAdmin = async (req, res) => {
  var email = process.env.ADMIN_EMAIL || "adminacc@gmail.com";
  var password = process.env.ADMIN_PASSWORD || "Admin@123!@";
  const normalizedEmail = email.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new Error("ADMIN_EMAIL must be a valid email address.");
  }
  const existingUser = await User.findOne({ email: normalizedEmail });

  if (existingUser) {
    if (existingUser.role === "admin")
      return res
        .status(500)
        .json({ success: false, message: "Admin already exists" });
  }

  const admin = await User.create({
    name: "ShopNest Administrator",
    email: normalizedEmail,
    password,
    role: "admin",
  });
  return res.status(200).json({ success: true });
};

module.exports = { register, login, registerAdmin };
