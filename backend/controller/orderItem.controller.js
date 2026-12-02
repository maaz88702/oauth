const OrderItem = require('../models/OrderItem.model');

const OrderItem_post = async (req, res) => {
  try {
    const { userId, productId, quantity } = req.body;

    if (!userId || !productId) {
      return res.status(400).json({ message: 'userId and productId are required' });
    }

    const newOrderItem = await OrderItem.create({ userId, productId, quantity });
    return res.status(201).json({ message: 'Order item saved', newOrderItem });
  } catch (error) {
    return res.status(400).json({ error: error.message });
  }
};

const OrderItem_get = async (req, res) => {
  try {
    const data = await OrderItem.find().populate('userId').populate('productId');
    return res.status(200).json(data);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

module.exports = { OrderItem_post, OrderItem_get };
