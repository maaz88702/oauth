const Cart = require('../models/Cart.model');

const cart_get = async (req, res) => {
  try {
    const cartData = await Cart.find().populate('user_id').populate('product_id');
    return res.status(200).json(cartData);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const cart_post = async (req, res) => {
  try {
    const { user_id, product_id, quantity } = req.body;

    if (!user_id || !product_id) {
      return res.status(400).json({ message: 'user_id and product_id are required' });
    }

    const newCart = await Cart.create({ user_id, product_id, quantity });

    return res.status(201).json({ newCart, message: 'Product added to cart' });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const cart_delete = async (req, res) => {
  try {
    const deletedCart = await Cart.findByIdAndDelete(req.params.id);

    if (!deletedCart) {
      return res.status(404).json({ message: 'Cart item not found' });
    }

    return res.status(200).json({ message: 'Cart item deleted' });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const cart_patch = async (req, res) => {
  try {
    const updatedCart = await Cart.findByIdAndUpdate(
      req.params.id,
      { $set: { quantity: req.body.quantity } },
      { new: true, runValidators: true }
    );

    if (!updatedCart) {
      return res.status(404).json({ message: 'Cart item not found' });
    }

    return res.status(200).json(updatedCart);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

module.exports = { cart_get, cart_post, cart_delete, cart_patch };
