const Payment = require('../models/Payment.model');

const createPayment = async (req, res) => {
  try {
    const { order_id, payment_method, status } = req.body;

    if (!order_id || !payment_method) {
      return res.status(400).json({ error: 'order_id and payment_method are required' });
    }

    const payment = await Payment.create({ order_id, payment_method, status });
    return res.status(201).json(payment);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const getAllPayments = async (req, res) => {
  try {
    const payments = await Payment.find().populate('order_id');
    return res.status(200).json(payments);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const getPaymentById = async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.id).populate('order_id');

    if (!payment) {
      return res.status(404).json({ message: 'Payment not found' });
    }

    return res.status(200).json(payment);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const updatePaymentStatus = async (req, res) => {
  try {
    const updatedPayment = await Payment.findByIdAndUpdate(
      req.params.id,
      { $set: { status: req.body.status } },
      { new: true, runValidators: true }
    );

    if (!updatedPayment) {
      return res.status(404).json({ message: 'Payment not found' });
    }

    return res.status(200).json(updatedPayment);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const deletePayment = async (req, res) => {
  try {
    const deletedPayment = await Payment.findByIdAndDelete(req.params.id);

    if (!deletedPayment) {
      return res.status(404).json({ message: 'Payment not found' });
    }

    return res.status(200).json({ message: 'Payment deleted successfully' });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

module.exports = { createPayment, getAllPayments, getPaymentById, updatePaymentStatus, deletePayment };
