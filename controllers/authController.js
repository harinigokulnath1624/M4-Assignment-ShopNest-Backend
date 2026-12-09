const User = require('../models/User');
const generateToken = require('../utils/generateToken');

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

  const existingUser = await User.findOne({ email: normalizedEmail }).select('_id');
  if (existingUser) {
    return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
  }

  try {
    // Role is deliberately not read from req.body: public signups are always regular users.
    const user = await User.create({ name: name.trim(), email: normalizedEmail, password, role: 'user' });
    const token = generateToken(user);

    return res.status(201).json({
      success: true,
      message: 'Registration successful.',
      data: { token, user: publicUser(user) },
    });
  } catch (error) {
    // The unique index also protects against concurrent duplicate registrations.
    if (error.code === 11000) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists.' });
    }
    throw error;
  }
};

const login = async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');

  // Keep the response identical for an unknown email and an incorrect password.
  if (!user || !(await user.comparePassword(password))) {
    return res.status(401).json({ success: false, message: 'Invalid email or password.' });
  }

  const token = generateToken(user);
  return res.status(200).json({
    success: true,
    message: 'Login successful.',
    data: { token, user: publicUser(user) },
  });
};

module.exports = { register, login };
