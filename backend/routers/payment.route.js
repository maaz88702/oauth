const router = require('express').Router();
const {
  createPayment,
  getAllPayments,
  getPaymentById,
  updatePaymentStatus,
  deletePayment
} = require('../controller/payment.controller');

router.post('/', createPayment);
router.get('/', getAllPayments);
router.get('/:id', getPaymentById);
router.patch('/:id', updatePaymentStatus);
router.delete('/:id', deletePayment);

module.exports = router;
