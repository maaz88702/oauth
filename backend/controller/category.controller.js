const Category = require('../models/Category.model');

const category_get = async (req, res) => {
  try {
    const Categorydata = await Category.find();
    return res.status(200).json({ Categorydata });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const category_post = async (req, res) => {
  try {
    const { name, description } = req.body;
    const newData = await Category.create({ name, description });
    return res.status(201).json(newData);
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

module.exports = { category_get, category_post };
