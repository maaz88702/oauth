const Order = require('../models/Order.model');
const OrderItem = require('../models/OrderItem.model');
const Product = require('../models/Product.model');

const createOrder = async (req, res) => {
  try {
    const { user_id, total_amount, orderItems } = req.body;

    if (!user_id || total_amount === undefined || !Array.isArray(orderItems) || orderItems.length === 0) {
      return res.status(400).json({ error: 'Missing required fields' });
    }

    const order = await Order.create({ user_id, total_amount, orderItems });
    const items = await OrderItem.find({ _id: { $in: orderItems } });
    for (const item of items) {
      const product = await Product.findById(item.productId);
      if (product) {
        product.stock = Math.max(0, (Number(product.stock) || 0) - Math.max(1, Number(item.quantity) || 1));
        await product.save();
      }
    }
    return res.status(201).json(order);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find().populate('user_id').populate('orderItems');
    return res.status(200).json(orders);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const getOrderById = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('user_id', 'name email')
      .populate('orderItems', 'name price category');

    if (!order) {
      return res.status(404).json({ error: 'Order not found' });
    }

    return res.status(200).json(order);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const updateOrder = async (req, res) => {
  try {
    const { status, payment_status } = req.body;
    const updatedOrder = await Order.findByIdAndUpdate(
      req.params.id,
      { $set: { status, payment_status } },
      { new: true, runValidators: true }
    );

    if (!updatedOrder) {
      return res.status(404).json({ error: 'Order not found' });
    }

    return res.status(200).json(updatedOrder);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const deleteOrder = async (req, res) => {
  try {
    const deletedOrder = await Order.findByIdAndDelete(req.params.id);

    if (!deletedOrder) {
      return res.status(404).json({ error: 'Order not found' });
    }

    return res.status(200).json({ message: 'Order deleted successfully' });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

module.exports = { createOrder, getAllOrders, getOrderById, updateOrder, deleteOrder };
