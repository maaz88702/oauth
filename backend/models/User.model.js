const mongoose = require('mongoose');

const validateEmail = (email) => /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(email);
const validatePhone = (phone) => /^\d{7,15}$/.test(phone);

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      unique: true,
      validate: {
        validator: validateEmail,
        message: 'Invalid email format'
      }
    },
    phone: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
      validate: {
        validator: validatePhone,
        message: 'Invalid phone number format'
      }
    },
    gender: {
      type: String,
      enum: ['Male', 'Female', 'male', 'female']
    },
    age: {
      type: Number,
      min: 1
    },
    password: {
      type: String,
      validate: {
        validator: function (value) {
          return Boolean(value) || Boolean(this.authProviders?.length);
        },
        message: 'Password is required for local accounts'
      }
    },
    address: {
      type: String,
      trim: true
    },
    authProviders: {
      type: [
        {
          provider: {
            type: String,
            required: true,
            enum: ['google', 'facebook', 'github', 'apple']
          },
          providerId: {
            type: String,
            required: true
          }
        }
      ],
      default: []
    },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user'
    },
    authVersion: {
      type: Number,
      default: 0
    },
    emailVerified: {
      type: Boolean,
      default: false
    }
  },
  { timestamps: true }
);

const User = mongoose.model('User', userSchema);

module.exports = User;
