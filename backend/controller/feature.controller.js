const crypto = require('crypto');
const bcrypt = require('bcryptjs');
const { sendPasswordResetEmail } = require('../utils/email');
const { passwordPolicyError } = require('../utils/passwordPolicy');
const User = require('../models/User.model');
const Product = require('../models/Product.model');
const Order = require('../models/Order.model');
const Address = require('../models/Address.model');
const Wishlist = require('../models/Wishlist.model');
const Review = require('../models/Review.model');
const Coupon = require('../models/Coupon.model');
const Notification = require('../models/Notification.model');
const AuditLog = require('../models/AuditLog.model');
const PasswordReset = require('../models/PasswordReset.model');

const ok = (res, data, status = 200) => res.status(status).json({ success: true, ...data });

const listWishlist = async (req, res) => {
  const items = await Wishlist.find({ userId: req.user.id }).populate('productId');
  ok(res, { items: items.map((item) => item.productId).filter(Boolean) });
};

const toggleWishlist = async (req, res) => {
  const { productId } = req.body;
  const existing = await Wishlist.findOne({ userId: req.user.id, productId });
  if (existing) {
    await existing.deleteOne();
    return ok(res, { wished: false });
  }
  await Wishlist.create({ userId: req.user.id, productId });
  ok(res, { wished: true });
};

const listReviews = async (req, res) => {
  const reviews = await Review.find({ productId: req.params.productId })
    .populate('userId', 'name')
    .sort({ createdAt: -1 });
  const average = reviews.length ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length : 0;
  ok(res, { reviews, average: Number(average.toFixed(1)), count: reviews.length });
};

const upsertReview = async (req, res) => {
  const { productId, rating, comment } = req.body;
  if (!productId || !Number.isInteger(Number(rating)) || Number(rating) < 1 || Number(rating) > 5) {
    return res.status(400).json({ success: false, message: 'Product and rating from 1 to 5 are required.' });
  }
  const review = await Review.findOneAndUpdate(
    { userId: req.user.id, productId },
    { $set: { rating: Number(rating), comment: String(comment || '').trim() } },
    { upsert: true, new: true, runValidators: true }
  ).populate('userId', 'name');
  ok(res, { review }, 201);
};

const validateCoupon = async (req, res) => {
  const code = String(req.body.code || '').trim().toUpperCase();
  const subtotal = Math.max(0, Number(req.body.subtotal) || 0);
  const coupon = await Coupon.findOne({ code, active: true });
  if (!coupon) return res.status(404).json({ success: false, message: 'Coupon not found.' });
  if (coupon.expiresAt && coupon.expiresAt < new Date()) return res.status(400).json({ success: false, message: 'Coupon has expired.' });
  if (subtotal < coupon.minOrder) return res.status(400).json({ success: false, message: `Minimum order is $${coupon.minOrder}.` });
  const discount = coupon.type === 'percent'
    ? Math.min(subtotal, subtotal * Number(coupon.value) / 100)
    : Math.min(subtotal, Number(coupon.value));
  ok(res, { code: coupon.code, discount: Number(discount.toFixed(2)), total: Number((subtotal - discount).toFixed(2)) });
};

const listCoupons = async (req, res) => ok(res, { items: await Coupon.find().sort({ createdAt: -1 }) });
const saveCoupon = async (req, res) => {
  const payload = {
    code: String(req.body.code || '').trim().toUpperCase(),
    type: req.body.type || 'percent',
    value: Number(req.body.value),
    minOrder: Number(req.body.minOrder) || 0,
    active: req.body.active !== false,
    expiresAt: req.body.expiresAt ? new Date(req.body.expiresAt) : undefined
  };
  if (!payload.code || !Number.isFinite(payload.value)) return res.status(400).json({ success: false, message: 'Code and value are required.' });
  const coupon = req.params.id
    ? await Coupon.findByIdAndUpdate(req.params.id, payload, { new: true, runValidators: true })
    : await Coupon.create(payload);
  ok(res, { coupon }, req.params.id ? 200 : 201);
};
const deleteCoupon = async (req, res) => {
  await Coupon.findByIdAndDelete(req.params.id);
  ok(res, { deleted: true });
};

const listNotifications = async (req, res) => ok(res, { items: await Notification.find({ userId: req.user.id }).sort({ createdAt: -1 }).limit(50) });
const markNotificationsRead = async (req, res) => {
  await Notification.updateMany({ userId: req.user.id, read: false }, { $set: { read: true } });
  ok(res, { updated: true });
};

const listAddresses = async (req, res) => ok(res, { items: await Address.find({ userID: req.user.id }).sort({ isDefault: -1, createdAt: -1 }) });
const saveAddress = async (req, res) => {
  const payload = {
    userID: req.user.id,
    city: req.body.city,
    postalCode: Number(req.body.postalCode),
    province: req.body.province,
    streetAddress: req.body.streetAddress,
    isDefault: Boolean(req.body.isDefault)
  };
  if (!payload.city || !payload.postalCode || !payload.streetAddress) return res.status(400).json({ success: false, message: 'City, postal code and street address are required.' });
  if (payload.isDefault) await Address.updateMany({ userID: req.user.id }, { $set: { isDefault: false } });
  const address = req.params.id
    ? await Address.findOneAndUpdate({ _id: req.params.id, userID: req.user.id }, payload, { new: true, runValidators: true })
    : await Address.create(payload);
  if (!address) return res.status(404).json({ success: false, message: 'Address not found.' });
  ok(res, { address }, req.params.id ? 200 : 201);
};
const deleteAddress = async (req, res) => {
  const address = await Address.findOneAndDelete({ _id: req.params.id, userID: req.user.id });
  if (!address) return res.status(404).json({ success: false, message: 'Address not found.' });
  ok(res, { deleted: true });
};

const hashToken = (token) => crypto.createHash('sha256').update(token).digest('hex');
const PASSWORD_RESET_TTL_MS = 15 * 60 * 1000;

const requestPasswordReset = async (req, res) => {
  const email = typeof req.body?.email === 'string' ? req.body.email.toLowerCase().trim() : '';
  const user = email ? await User.findOne({ email }) : null;
  if (user) {
    const token = crypto.randomBytes(32).toString('hex');
    await PasswordReset.deleteMany({ userId: user._id, purpose: 'password_reset', used: false });
    const reset = await PasswordReset.create({
      userId: user._id,
      token: hashToken(token),
      purpose: 'password_reset',
      expiresAt: new Date(Date.now() + PASSWORD_RESET_TTL_MS)
    });

    try {
      await sendPasswordResetEmail(user.email, token);
    } catch (error) {
      console.error('Unable to deliver password reset email:', error);
      await PasswordReset.deleteOne({ _id: reset._id });
    }
  }

  ok(res, { message: 'If an account exists for this email, a reset link will be sent shortly.' }, 202);
};
const resetPassword = async (req, res) => {
  const { token, password } = req.body || {};
  const passwordError = passwordPolicyError(password);
  if (passwordError) return res.status(400).json({ success: false, message: passwordError });
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/i.test(token)) {
    return res.status(400).json({ success: false, message: 'Reset link is invalid or expired.' });
  }

  const tokenHash = hashToken(token);
  const resetQuery = {
    token: tokenHash,
    purpose: 'password_reset',
    used: false,
    expiresAt: { $gt: new Date() }
  };
  const eligibleReset = await PasswordReset.findOne(resetQuery).select('userId');
  if (!eligibleReset) return res.status(400).json({ success: false, message: 'Reset link is invalid or expired.' });

  const hashedPassword = await bcrypt.hash(password, 12);
  const reset = await PasswordReset.findOneAndUpdate(
    resetQuery,
    { $set: { used: true } },
    { new: true }
  );
  if (!reset) return res.status(400).json({ success: false, message: 'Reset link is invalid or expired.' });
  const user = await User.findByIdAndUpdate(
    reset.userId,
    { $set: { password: hashedPassword }, $inc: { authVersion: 1 } },
    { new: true }
  );
  if (!user) return res.status(400).json({ success: false, message: 'Reset link is invalid or expired.' });
  ok(res, { message: 'Password updated.' });
};
const requestEmailVerification = async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
  const token = crypto.randomBytes(24).toString('hex');
  await PasswordReset.create({
    userId: user._id,
    token: hashToken(token),
    purpose: 'email_verification',
    expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000)
  });
  ok(res, { verificationToken: token });
};
const verifyEmail = async (req, res) => {
  const token = req.body?.token;
  if (typeof token !== 'string' || !/^[a-f0-9]{48}$/i.test(token)) {
    return res.status(400).json({ success: false, message: 'Verification link is invalid or expired.' });
  }
  const reset = await PasswordReset.findOneAndUpdate(
    {
      token: hashToken(token),
      purpose: 'email_verification',
      used: false,
      expiresAt: { $gt: new Date() }
    },
    { $set: { used: true } },
    { new: true }
  );
  if (!reset) return res.status(400).json({ success: false, message: 'Verification link is invalid or expired.' });
  await User.findByIdAndUpdate(reset.userId, { $set: { emailVerified: true } });
  ok(res, { message: 'Email verified.' });
};

const salesReport = async (req, res) => {
  const start = req.query.start ? new Date(req.query.start) : new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
  const end = req.query.end ? new Date(req.query.end) : new Date();
  const match = { created_at: { $gte: start, $lte: end } };
  const [orders, revenue, lowStock] = await Promise.all([
    Order.find(match).populate('user_id', 'name email').populate({ path: 'orderItems', populate: { path: 'productId', select: 'name price' } }),
    Order.aggregate([{ $match: match }, { $group: { _id: null, paid: { $sum: { $cond: [{ $eq: ['$payment_status', 'paid'] }, '$total_amount', 0] } }, total: { $sum: '$total_amount' } } }]),
    Product.find({ $expr: { $lte: ['$stock', '$lowStockThreshold'] } }).select('name stock lowStockThreshold')
  ]);
  ok(res, { start, end, orders, revenue: revenue[0] || { paid: 0, total: 0 }, lowStock });
};

const auditLogs = async (req, res) => ok(res, { items: await AuditLog.find().populate('actorId', 'name email').sort({ createdAt: -1 }).limit(100) });

const updateMyOrder = async (req, res) => {
  const order = await Order.findOne({ _id: req.params.id, user_id: req.user.id });
  if (!order) return res.status(404).json({ success: false, message: 'Order not found.' });
  if (req.body.action === 'cancel') {
    if (!['pending', 'confirmed'].includes(order.status) && !['confirmed', 'processing'].includes(order.trackingStatus)) {
      return res.status(400).json({ success: false, message: 'This order can no longer be cancelled.' });
    }
    order.status = 'cancelled';
    order.trackingStatus = 'cancelled';
    order.cancellationReason = req.body.reason || 'Cancelled by customer';
  } else if (req.body.action === 'return') {
    if (order.trackingStatus !== 'delivered') return res.status(400).json({ success: false, message: 'Only delivered orders can be returned.' });
    order.trackingStatus = 'returned';
    order.returnReason = req.body.reason || 'Return requested';
    order.refundStatus = 'requested';
  } else {
    return res.status(400).json({ success: false, message: 'Invalid order action.' });
  }
  await order.save();
  await Notification.create({
    userId: req.user.id,
    type: 'order',
    title: req.body.action === 'cancel' ? 'Order cancelled' : 'Return requested',
    message: `Order #${String(order._id).slice(-8)} was ${req.body.action === 'cancel' ? 'cancelled' : 'submitted for return'}.`
  });
  ok(res, { order });
};

module.exports = {
  listWishlist, toggleWishlist, listReviews, upsertReview, validateCoupon, listCoupons, saveCoupon, deleteCoupon,
  listNotifications, markNotificationsRead, listAddresses, saveAddress, deleteAddress,
  requestPasswordReset, resetPassword, requestEmailVerification, verifyEmail, salesReport, auditLogs, updateMyOrder
};
