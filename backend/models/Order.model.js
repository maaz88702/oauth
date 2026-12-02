const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  total_amount: {
    type: Number, 
    required: true,
  },
  status: {
    type: String,
    enum: ['pending', 'shipped', 'delivered', 'cancelled'],
    default: 'pending',
  },
  payment_status: {
    type: String,
    enum: ['paid', 'unpaid', 'failed', 'refunded'],
    default: 'unpaid',
  },
  created_at: {
    type: Date,
    default: Date.now,
  },
  orderItems: [
  {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'OrderItem',
        required: true,
  }
  ],
  trackingStatus: {
    type: String,
    enum: ['confirmed', 'processing', 'packed', 'shipped', 'out_for_delivery', 'delivered', 'cancelled', 'returned'],
    default: 'confirmed'
  },
  cancellationReason: String,
  returnReason: String,
  refundStatus: {
    type: String,
    enum: ['none', 'requested', 'approved', 'rejected', 'processed'],
    default: 'none'
  }
});

const Order = mongoose.model('Order', orderSchema);

module.exports = Order;