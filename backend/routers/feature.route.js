const router = require('express').Router();
const { rateLimit } = require('express-rate-limit');
const { auth, requireAdmin } = require('../middleware/auth.middleware');
const feature = require('../controller/feature.controller');

const passwordResetRequestLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many reset requests. Please try again later.' }
});
const passwordResetAttemptLimit = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many reset attempts. Please try again later.' }
});

router.post('/password/reset-request', passwordResetRequestLimit, feature.requestPasswordReset);
router.post('/password/reset', passwordResetAttemptLimit, feature.resetPassword);
router.post('/email/verify', passwordResetAttemptLimit, feature.verifyEmail);
router.get('/reviews/:productId', feature.listReviews);

router.use(auth);
router.get('/wishlist', feature.listWishlist);
router.post('/wishlist/toggle', feature.toggleWishlist);
router.get('/reviews/:productId', feature.listReviews);
router.post('/reviews', feature.upsertReview);
router.get('/notifications', feature.listNotifications);
router.post('/notifications/read', feature.markNotificationsRead);
router.get('/addresses', feature.listAddresses);
router.post('/addresses', feature.saveAddress);
router.patch('/addresses/:id', feature.saveAddress);
router.delete('/addresses/:id', feature.deleteAddress);
router.post('/email/verification-request', feature.requestEmailVerification);
router.post('/coupons/validate', feature.validateCoupon);
router.post('/orders/:id/action', feature.updateMyOrder);

router.use(requireAdmin);
router.get('/coupons', feature.listCoupons);
router.post('/coupons', feature.saveCoupon);
router.patch('/coupons/:id', feature.saveCoupon);
router.delete('/coupons/:id', feature.deleteCoupon);
router.get('/reports/sales', feature.salesReport);
router.get('/audit', feature.auditLogs);

module.exports = router;
