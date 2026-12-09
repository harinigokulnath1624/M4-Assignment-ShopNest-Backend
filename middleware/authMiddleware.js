const jwt = require('jsonwebtoken');
const User = require('../models/User');

const protect = async (req, res, next) => {
  const authorization = req.headers.authorization;
  if (!authorization || !authorization.startsWith('Bearer ')) {
    return res.status(401).json({ success: false, message: 'Authentication required. Provide a Bearer token.' });
  }

  const token = authorization.slice(7).trim();
  if (!token) {
    return res.status(401).json({ success: false, message: 'Authentication token is missing.' });
  }

  try {
    if (!process.env.JWT_SECRET) {
      throw new Error('JWT_SECRET is not configured.');
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
    const user = await User.findById(decoded.id).select('_id name email role createdAt updatedAt');

    if (!user) {
      return res.status(401).json({ success: false, message: 'The account associated with this token no longer exists.' });
    }

    // Always use the current database role, not a potentially stale token role.
    req.user = {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
    };
    return next();
  } catch (error) {
    if (error.name === 'TokenExpiredError') {
      return res.status(401).json({ success: false, message: 'Authentication token has expired.' });
    }
    if (error.name === 'JsonWebTokenError' || error.name === 'NotBeforeError') {
      return res.status(401).json({ success: false, message: 'Invalid authentication token.' });
    }
    return next(error);
  }
};

module.exports = { protect };
