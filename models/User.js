const mongoose = require('mongoose');
const bcrypt = require('bcrypt');

const SALT_ROUNDS = 12;

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required.'],
      trim: true,
      minlength: [2, 'Name must contain at least 2 characters.'],
      maxlength: [80, 'Name cannot exceed 80 characters.'],
    },
    email: {
      type: String,
      required: [true, 'Email is required.'],
      unique: true,
      lowercase: true,
      trim: true,
      maxlength: 254,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Please provide a valid email address.'],
    },
    password: {
      type: String,
      required: [true, 'Password is required.'],
      minlength: [8, 'Password must contain at least 8 characters.'],
      maxlength: 72,
      select: false,
    },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
      immutable: true,
    },
  },
  { timestamps: true, versionKey: false }
);

userSchema.pre('save', async function hashPassword() {
  if (!this.isModified('password')) return;

  // bcrypt only processes the first 72 bytes; reject longer UTF-8 passwords.
  if (Buffer.byteLength(this.password, 'utf8') > 72) {
    const validationError = new mongoose.Error.ValidationError(this);
    validationError.addError('password', new mongoose.Error.ValidatorError({
      path: 'password',
      value: '[redacted]',
      message: 'Password cannot exceed 72 bytes.',
    }));
    throw validationError;
  }

  this.password = await bcrypt.hash(this.password, SALT_ROUNDS);
});

userSchema.methods.comparePassword = function comparePassword(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

// Never serialize password hashes, even if a query explicitly selected one.
userSchema.set('toJSON', {
  transform(_doc, ret) {
    delete ret.password;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('User', userSchema);
