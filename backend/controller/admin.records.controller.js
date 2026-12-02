const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('../models/User.model');
const Order = require('../models/Order.model');
const OrderItem = require('../models/OrderItem.model');
const Payment = require('../models/Payment.model');
const Address = require('../models/Address.model');
const Cart = require('../models/Cart.model');
const AuditLog = require('../models/AuditLog.model');
const Notification = require('../models/Notification.model');

const parsePagination = (query) => {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || 10));

  return { page, limit, skip: (page - 1) * limit };
};

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const sendError = (res, error, fallback = 'Request could not be completed') =>
  res.status(500).json({ success: false, message: error.message || fallback });

const listUsers = async (req, res) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};

    if (req.query.search) {
      const term = { $regex: escapeRegex(req.query.search), $options: 'i' };
      filter.$or = [{ name: term }, { email: term }];
    }

    if (req.query.role) filter.role = req.query.role;

    const [items, total] = await Promise.all([
      User.find(filter)
        .select('-password')
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      User.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      items,
      total,
      page,
      limit,
      pages: Math.max(1, Math.ceil(total / limit))
    });
  } catch (error) {
    return sendError(res, error, 'Unable to load customers');
  }
};

const getUser = async (req, res) => {
  try {
    const user = await User.findById(req.params.id).select('-password');

    if (!user) {
      return res.status(404).json({ success: false, message: 'Customer not found' });
    }

    await AuditLog.create({
      actorId: req.user?.id,
      action: 'update',
      entity: 'customer',
      entityId: String(user._id),
      details: update
    });
    if (update.role) {
      await Notification.create({
        userId: user._id,
        type: 'account',
        title: 'Account role updated',
        message: `Your account role is now ${update.role}.`
      });
    }

    const [orders, addresses, carts] = await Promise.all([
      Order.countDocuments({ user_id: user._id }),
      Address.countDocuments({ userID: user._id }),
      Cart.countDocuments({ user_id: user._id })
    ]);

    return res.status(200).json({ success: true, user, stats: { orders, addresses, carts } });
  } catch (error) {
    return sendError(res, error, 'Unable to load customer');
  }
};

const updateUser = async (req, res) => {
  try {
    const allowed = ['name', 'email', 'phone', 'gender', 'age', 'address', 'role'];
    const update = {};

    allowed.forEach((key) => {
      if (req.body[key] !== undefined && req.body[key] !== '') update[key] = req.body[key];
    });

    if (update.email) update.email = String(update.email).toLowerCase().trim();
    if (update.role && !['user', 'admin'].includes(update.role)) {
      return res.status(400).json({ success: false, message: 'Invalid role' });
    }

    if (String(req.params.id) === String(req.user.id) && update.role && update.role !== 'admin') {
      return res.status(400).json({ success: false, message: 'You cannot remove your own admin access' });
    }

    if (req.body.password) {
      update.password = await bcrypt.hash(String(req.body.password), 10);
    }

    const user = await User.findByIdAndUpdate(req.params.id, { $set: update }, {
      new: true,
      runValidators: true
    }).select('-password');

    if (!user) {
      return res.status(404).json({ success: false, message: 'Customer not found' });
    }

    return res.status(200).json({ success: true, message: 'Customer updated', user });
  } catch (error) {
    return sendError(res, error, 'Unable to update customer');
  }
};

const deleteUser = async (req, res) => {
  try {
    if (String(req.params.id) === String(req.user.id)) {
      return res.status(400).json({ success: false, message: 'You cannot delete your own account' });
    }

    const orders = await Order.find({ user_id: req.params.id }).select('_id');
    const orderIds = orders.map((order) => order._id);

    await Promise.all([
      Payment.deleteMany({ order_id: { $in: orderIds } }),
      Order.deleteMany({ user_id: req.params.id }),
      OrderItem.deleteMany({ userId: req.params.id }),
      Address.deleteMany({ userID: req.params.id }),
      Cart.deleteMany({ user_id: req.params.id })
    ]);

    const user = await User.findByIdAndDelete(req.params.id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'Customer not found' });
    }

    return res.status(200).json({ success: true, message: 'Customer and related records deleted' });
  } catch (error) {
    return sendError(res, error, 'Unable to delete customer');
  }
};

const listPayments = async (req, res) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};

    if (req.query.status) filter.status = req.query.status;
    if (req.query.payment_method) filter.payment_method = req.query.payment_method;

    const [items, total] = await Promise.all([
      Payment.find(filter)
        .populate({ path: 'order_id', populate: { path: 'user_id', select: 'name email' } })
        .sort({ created_at: -1 })
        .skip(skip)
        .limit(limit),
      Payment.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      items,
      total,
      page,
      limit,
      pages: Math.max(1, Math.ceil(total / limit))
    });
  } catch (error) {
    return sendError(res, error, 'Unable to load payments');
  }
};

const createPayment = async (req, res) => {
  try {
    const { order_id, payment_method, status } = req.body;

    if (!order_id || !payment_method) {
      return res
        .status(400)
        .json({ success: false, message: 'Order and payment method are required' });
    }

    const payment = await Payment.create({ order_id, payment_method, ...(status ? { status } : {}) });

    return res.status(201).json({ success: true, message: 'Payment created', payment });
  } catch (error) {
    return sendError(res, error, 'Unable to create payment');
  }
};

const updatePayment = async (req, res) => {
  try {
    const update = {};

    ['status', 'payment_method'].forEach((key) => {
      if (req.body[key] !== undefined && req.body[key] !== '') update[key] = req.body[key];
    });

    const payment = await Payment.findByIdAndUpdate(req.params.id, { $set: update }, {
      new: true,
      runValidators: true
    });

    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment not found' });
    }

    return res.status(200).json({ success: true, message: 'Payment updated', payment });
  } catch (error) {
    return sendError(res, error, 'Unable to update payment');
  }
};

const deletePayment = async (req, res) => {
  try {
    const payment = await Payment.findByIdAndDelete(req.params.id);

    if (!payment) {
      return res.status(404).json({ success: false, message: 'Payment not found' });
    }

    return res.status(200).json({ success: true, message: 'Payment deleted' });
  } catch (error) {
    return sendError(res, error, 'Unable to delete payment');
  }
};

const listAddresses = async (req, res) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};

    if (req.query.search) {
      const term = { $regex: escapeRegex(req.query.search), $options: 'i' };
      filter.$or = [{ city: term }, { streetAddress: term }];
    }

    const [items, total] = await Promise.all([
      Address.find(filter)
        .populate('userID', 'name email')
        .sort({ _id: -1 })
        .skip(skip)
        .limit(limit),
      Address.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      items,
      total,
      page,
      limit,
      pages: Math.max(1, Math.ceil(total / limit))
    });
  } catch (error) {
    return sendError(res, error, 'Unable to load addresses');
  }
};

const createAddress = async (req, res) => {
  try {
    const { userID, city, postalCode, province, streetAddress } = req.body;

    if (!userID || !city || !postalCode || !streetAddress) {
      return res.status(400).json({
        success: false,
        message: 'Customer, city, postal code and street address are required'
      });
    }

    const address = await Address.create({ userID, city, postalCode, province, streetAddress });

    return res.status(201).json({ success: true, message: 'Address created', address });
  } catch (error) {
    return sendError(res, error, 'Unable to create address');
  }
};

const updateAddress = async (req, res) => {
  try {
    const update = {};

    ['userID', 'city', 'postalCode', 'province', 'streetAddress'].forEach((key) => {
      if (req.body[key] !== undefined && req.body[key] !== '') update[key] = req.body[key];
    });

    if (update.postalCode !== undefined) update.postalCode = Number(update.postalCode);

    const address = await Address.findByIdAndUpdate(req.params.id, { $set: update }, {
      new: true,
      runValidators: true
    });

    if (!address) {
      return res.status(404).json({ success: false, message: 'Address not found' });
    }

    return res.status(200).json({ success: true, message: 'Address updated', address });
  } catch (error) {
    return sendError(res, error, 'Unable to update address');
  }
};

const deleteAddress = async (req, res) => {
  try {
    const address = await Address.findByIdAndDelete(req.params.id);

    if (!address) {
      return res.status(404).json({ success: false, message: 'Address not found' });
    }

    return res.status(200).json({ success: true, message: 'Address deleted' });
  } catch (error) {
    return sendError(res, error, 'Unable to delete address');
  }
};

const listCarts = async (req, res) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};

    if (req.query.user_id && mongoose.isValidObjectId(req.query.user_id)) {
      filter.user_id = req.query.user_id;
    }

    const [items, total] = await Promise.all([
      Cart.find(filter)
        .populate('user_id', 'name email')
        .populate('product_id', 'name price images')
        .sort({ updatedAt: -1 })
        .skip(skip)
        .limit(limit),
      Cart.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      items,
      total,
      page,
      limit,
      pages: Math.max(1, Math.ceil(total / limit))
    });
  } catch (error) {
    return sendError(res, error, 'Unable to load carts');
  }
};

const createCart = async (req, res) => {
  try {
    const { user_id, product_id, quantity } = req.body;

    if (!user_id || !product_id) {
      return res.status(400).json({ success: false, message: 'Customer and product are required' });
    }

    const cart = await Cart.create({ user_id, product_id, ...(quantity ? { quantity } : {}) });

    return res.status(201).json({ success: true, message: 'Cart item created', cart });
  } catch (error) {
    return sendError(res, error, 'Unable to create cart item');
  }
};

const updateCart = async (req, res) => {
  try {
    const update = {};

    if (req.body.quantity !== undefined && req.body.quantity !== '') {
      update.quantity = Number(req.body.quantity);
    }

    const cart = await Cart.findByIdAndUpdate(req.params.id, { $set: update }, {
      new: true,
      runValidators: true
    });

    if (!cart) {
      return res.status(404).json({ success: false, message: 'Cart item not found' });
    }

    return res.status(200).json({ success: true, message: 'Cart item updated', cart });
  } catch (error) {
    return sendError(res, error, 'Unable to update cart item');
  }
};

const deleteCart = async (req, res) => {
  try {
    const cart = await Cart.findByIdAndDelete(req.params.id);

    if (!cart) {
      return res.status(404).json({ success: false, message: 'Cart item not found' });
    }

    return res.status(200).json({ success: true, message: 'Cart item deleted' });
  } catch (error) {
    return sendError(res, error, 'Unable to delete cart item');
  }
};

const listOrderItems = async (req, res) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};

    if (req.query.userId && mongoose.isValidObjectId(req.query.userId)) {
      filter.userId = req.query.userId;
    }

    const [items, total] = await Promise.all([
      OrderItem.find(filter)
        .populate('userId', 'name email')
        .populate('productId', 'name price')
        .sort({ _id: -1 })
        .skip(skip)
        .limit(limit),
      OrderItem.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      items,
      total,
      page,
      limit,
      pages: Math.max(1, Math.ceil(total / limit))
    });
  } catch (error) {
    return sendError(res, error, 'Unable to load order items');
  }
};

const createOrderItem = async (req, res) => {
  try {
    const { userId, productId, quantity } = req.body;

    if (!userId || !productId) {
      return res.status(400).json({ success: false, message: 'Customer and product are required' });
    }

    const item = await OrderItem.create({ userId, productId, ...(quantity ? { quantity } : {}) });

    return res.status(201).json({ success: true, message: 'Order item created', item });
  } catch (error) {
    return sendError(res, error, 'Unable to create order item');
  }
};

const updateOrderItem = async (req, res) => {
  try {
    const update = {};

    if (req.body.quantity !== undefined && req.body.quantity !== '') {
      update.quantity = Number(req.body.quantity);
    }

    const item = await OrderItem.findByIdAndUpdate(req.params.id, { $set: update }, {
      new: true,
      runValidators: true
    });

    if (!item) {
      return res.status(404).json({ success: false, message: 'Order item not found' });
    }

    return res.status(200).json({ success: true, message: 'Order item updated', item });
  } catch (error) {
    return sendError(res, error, 'Unable to update order item');
  }
};

const deleteOrderItem = async (req, res) => {
  try {
    const item = await OrderItem.findByIdAndDelete(req.params.id);

    if (!item) {
      return res.status(404).json({ success: false, message: 'Order item not found' });
    }

    return res.status(200).json({ success: true, message: 'Order item deleted' });
  } catch (error) {
    return sendError(res, error, 'Unable to delete order item');
  }
};

module.exports = {
  listUsers,
  getUser,
  updateUser,
  deleteUser,
  listPayments,
  createPayment,
  updatePayment,
  deletePayment,
  listAddresses,
  createAddress,
  updateAddress,
  deleteAddress,
  listCarts,
  createCart,
  updateCart,
  deleteCart,
  listOrderItems,
  createOrderItem,
  updateOrderItem,
  deleteOrderItem
};
