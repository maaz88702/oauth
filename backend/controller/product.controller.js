const fs = require('fs');
const path = require('path');
const Product = require('../models/Product.model');

const uploadsDir = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

const product_get = async (req, res) => {
  try {
    const data = await Product.find().populate('category');

    return res.status(200).json({
      message: data.length === 0 ? 'No products found' : 'Products fetched successfully',
      data
    });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const product_post = async (req, res) => {
  try {
    const { name, description, price, category } = req.body;
    const images = (req.files || []).map((file) => `/uploads/${file.filename}`);

    if (!name || !description || price === undefined) {
      return res.status(400).json({ error: 'Name, description and price are required.' });
    }

    if (images.length === 0) {
      return res.status(400).json({ error: 'At least one image is required.' });
    }

    const newProduct = await Product.create({ name, description, price, category, images });

    return res.status(201).json({ message: 'Product created', product: newProduct });
  } catch (error) {
    return res.status(500).json({ error: error.message });
  }
};

const delete_product = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ error: 'Product not found' });
    }

    product.images.forEach((imagePath) => {
      const filePath = path.join(uploadsDir, path.basename(imagePath));

      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    });

    await Product.findByIdAndDelete(req.params.id);

    return res.status(200).json({ message: 'Product and images deleted successfully' });
  } catch (error) {
    return res.status(500).json({ error: `Failed to delete product: ${error.message}` });
  }
};

module.exports = { product_post, product_get, delete_product };
