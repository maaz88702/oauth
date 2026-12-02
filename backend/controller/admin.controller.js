const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');
const Product = require('../models/Product.model');
const Category = require('../models/Category.model');
const Order = require('../models/Order.model');
const OrderItem = require('../models/OrderItem.model');
const Payment = require('../models/Payment.model');
const Cart = require('../models/Cart.model');
const User = require('../models/User.model');
const Notification = require('../models/Notification.model');
const AuditLog = require('../models/AuditLog.model');

const uploadsDir = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

const parsePagination = (query) => {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const limit = Math.min(100, Math.max(1, Number.parseInt(query.limit, 10) || 10));

  return { page, limit, skip: (page - 1) * limit };
};

const escapeRegex = (value) => String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const parseArray = (value) => {
  if (Array.isArray(value)) return value;
  if (typeof value !== 'string' || !value.trim()) return [];

  try {
    const parsed = JSON.parse(value);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return value
      .split(',')
      .map((entry) => entry.trim())
      .filter(Boolean);
  }
};

const uploadedPaths = (files) => (files || []).map((file) => `/uploads/${file.filename}`);

const removeFiles = (imagePaths) => {
  (imagePaths || []).forEach((imagePath) => {
    if (typeof imagePath !== 'string' || !imagePath.startsWith('/uploads/')) return;

    const filePath = path.join(uploadsDir, path.basename(imagePath));

    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }
  });
};

const sendError = (res, error, fallback = 'Request could not be completed') =>
  res.status(500).json({ success: false, message: error.message || fallback });

const validAmount = (value) => Number.isFinite(Number(value)) && Number(value) >= 0;

const overview = async (req, res) => {
  try {
    const [users, products, categories, orders, payments, carts, orderItems] = await Promise.all([
      User.countDocuments(),
      Product.countDocuments(),
      Category.countDocuments(),
      Order.countDocuments(),
      Payment.countDocuments(),
      Cart.countDocuments(),
      OrderItem.countDocuments()
    ]);

    const [revenue, statusCounts, paymentCounts, recentOrders, recentUsers, salesByDay] = await Promise.all([
      Order.aggregate([
        { $match: { payment_status: 'paid' } },
        { $group: { _id: null, total: { $sum: '$total_amount' } } }
      ]),
      Order.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Order.aggregate([{ $group: { _id: '$payment_status', count: { $sum: 1 } } }]),
      Order.find()
        .sort({ created_at: -1 })
        .limit(6)
        .populate('user_id', 'name email')
        .populate({
          path: 'orderItems',
          populate: { path: 'productId', select: 'name price images' }
        }),
      User.find()
        .sort({ createdAt: -1 })
        .limit(6)
        .select('name email role createdAt'),
      Order.aggregate([
        {
          $match: {
            created_at: { $gte: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000) }
          }
        },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$created_at' } },
            total: { $sum: '$total_amount' },
            orders: { $sum: 1 }
          }
        },
        { $sort: { _id: 1 } }
      ])
    ]);

    const countMap = (rows) =>
      rows.reduce((result, row) => ({ ...result, [row._id || 'unknown']: row.count }), {});

    return res.status(200).json({
      success: true,
      stats: { users, products, categories, orders, payments, carts, orderItems },
      revenue: revenue[0]?.total || 0,
      ordersByStatus: countMap(statusCounts),
      paymentsByStatus: countMap(paymentCounts),
      recentOrders,
      recentUsers,
      salesByDay
    });
  } catch (error) {
    return sendError(res, error, 'Unable to load dashboard overview');
  }
};

const listProducts = async (req, res) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};

    if (req.query.search) {
      filter.name = { $regex: escapeRegex(req.query.search), $options: 'i' };
    }

    if (req.query.category && mongoose.isValidObjectId(req.query.category)) {
      filter.category = req.query.category;
    }

    const sorts = {
      newest: { createdAt: -1 },
      oldest: { createdAt: 1 },
      name: { name: 1 },
      price_asc: { price: 1 },
      price_desc: { price: -1 }
    };

    const [items, total] = await Promise.all([
      Product.find(filter)
        .populate('category', 'name')
        .sort(sorts[req.query.sort] || sorts.newest)
        .skip(skip)
        .limit(limit),
      Product.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      items,
      total,
      page,
      limit,
      pages: Math.max(1, Math.ceil(total / limit))
    });
  } catch (error) {
    return sendError(res, error, 'Unable to load products');
  }
};

const getProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id).populate('category', 'name');

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    return res.status(200).json({ success: true, product });
  } catch (error) {
    return sendError(res, error, 'Unable to load product');
  }
};

const createProduct = async (req, res) => {
  try {
    const { name, description, price, category, stock, lowStockThreshold } = req.body;
    const images = [...uploadedPaths(req.files), ...parseArray(req.body.imageUrls)];

    if (!name || !description || price === undefined || price === '') {
      return res
        .status(400)
        .json({ success: false, message: 'Name, description and price are required' });
    }

    if (!validAmount(price)) {
      return res.status(400).json({ success: false, message: 'Price must be a non-negative number' });
    }

    if (images.length === 0) {
      return res.status(400).json({ success: false, message: 'At least one image is required' });
    }

    if (category && !mongoose.isValidObjectId(category)) {
      return res.status(400).json({ success: false, message: 'Invalid category' });
    }

    const product = await Product.create({
      name: String(name).trim(),
      description: String(description).trim(),
      price: Number(price),
      category: category || undefined,
      stock: stock === undefined ? 0 : Math.max(0, Number(stock) || 0),
      lowStockThreshold: lowStockThreshold === undefined ? 5 : Math.max(0, Number(lowStockThreshold) || 0),
      images
    });

    return res.status(201).json({ success: true, message: 'Product created', product });
  } catch (error) {
    return sendError(res, error, 'Unable to create product');
  }
};

const updateProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    const { name, description, price, category, imageUrls, stock, lowStockThreshold } = req.body;
    const removed = parseArray(req.body.removeImages);
    const added = [...uploadedPaths(req.files), ...parseArray(imageUrls)];

    if (price !== undefined && price !== '' && !validAmount(price)) {
      return res.status(400).json({ success: false, message: 'Price must be a non-negative number' });
    }

    if (name !== undefined) product.name = String(name).trim();
    if (description !== undefined) product.description = String(description).trim();
    if (price !== undefined && price !== '') product.price = Number(price);
    if (stock !== undefined) product.stock = Math.max(0, Number(stock) || 0);
    if (lowStockThreshold !== undefined) product.lowStockThreshold = Math.max(0, Number(lowStockThreshold) || 0);

    if (category !== undefined) {
      if (category && !mongoose.isValidObjectId(category)) {
        return res.status(400).json({ success: false, message: 'Invalid category' });
      }
      product.category = category || undefined;
    }

    if (removed.length) {
      product.images = product.images.filter((image) => !removed.includes(image));
      removeFiles(removed);
    }

    if (added.length) {
      product.images = [...product.images, ...added];
    }

    if (product.images.length === 0) {
      return res.status(400).json({ success: false, message: 'At least one image is required' });
    }

    await product.save();

    return res.status(200).json({ success: true, message: 'Product updated', product });
  } catch (error) {
    return sendError(res, error, 'Unable to update product');
  }
};

const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);

    if (!product) {
      return res.status(404).json({ success: false, message: 'Product not found' });
    }

    removeFiles(product.images);
    await Cart.deleteMany({ product_id: product._id });

    return res.status(200).json({ success: true, message: 'Product deleted' });
  } catch (error) {
    return sendError(res, error, 'Unable to delete product');
  }
};

const listCategories = async (req, res) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};

    if (req.query.search) {
      filter.name = { $regex: escapeRegex(req.query.search), $options: 'i' };
    }

    const [categories, total] = await Promise.all([
      Category.find(filter).sort({ name: 1 }).skip(skip).limit(limit),
      Category.countDocuments(filter)
    ]);

    const items = await Promise.all(
      categories.map(async (category) => ({
        ...category.toObject(),
        productCount: await Product.countDocuments({ category: category._id })
      }))
    );

    return res.status(200).json({
      success: true,
      items,
      total,
      page,
      limit,
      pages: Math.max(1, Math.ceil(total / limit))
    });
  } catch (error) {
    return sendError(res, error, 'Unable to load categories');
  }
};

const createCategory = async (req, res) => {
  try {
    const { name, description } = req.body;

    const cleanName = String(name || '').trim();

    if (!cleanName) {
      return res.status(400).json({ success: false, message: 'Category name is required' });
    }

    if (
      await Category.exists({
        name: { $regex: `^${escapeRegex(cleanName)}$`, $options: 'i' }
      })
    ) {
      return res.status(400).json({ success: false, message: 'Category already exists' });
    }

    const category = await Category.create({
      name: cleanName,
      description: description ? String(description).trim() : ''
    });

    return res.status(201).json({ success: true, message: 'Category created', category });
  } catch (error) {
    return sendError(res, error, 'Unable to create category');
  }
};

const updateCategory = async (req, res) => {
  try {
    const { name, description } = req.body;
    const cleanName = name !== undefined ? String(name).trim() : null;

    if (name !== undefined && !cleanName) {
      return res.status(400).json({ success: false, message: 'Category name is required' });
    }

    if (
      cleanName &&
      (await Category.exists({
        _id: { $ne: req.params.id },
        name: { $regex: `^${escapeRegex(cleanName)}$`, $options: 'i' }
      }))
    ) {
      return res.status(400).json({ success: false, message: 'Category already exists' });
    }

    const category = await Category.findByIdAndUpdate(
      req.params.id,
      {
        ...(cleanName ? { name: cleanName } : {}),
        ...(description !== undefined ? { description: String(description).trim() } : {})
      },
      { new: true, runValidators: true }
    );

    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    return res.status(200).json({ success: true, message: 'Category updated', category });
  } catch (error) {
    return sendError(res, error, 'Unable to update category');
  }
};

const deleteCategory = async (req, res) => {
  try {
    const category = await Category.findByIdAndDelete(req.params.id);

    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    await Product.updateMany({ category: category._id }, { $unset: { category: 1 } });

    return res.status(200).json({ success: true, message: 'Category deleted' });
  } catch (error) {
    return sendError(res, error, 'Unable to delete category');
  }
};

const listOrders = async (req, res) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};

    if (req.query.status) filter.status = req.query.status;
    if (req.query.payment_status) filter.payment_status = req.query.payment_status;

    if (req.query.search) {
      const term = escapeRegex(req.query.search);

      if (mongoose.isValidObjectId(req.query.search)) {
        filter._id = req.query.search;
      } else {
        const users = await User.find({
          $or: [{ name: { $regex: term, $options: 'i' } }, { email: { $regex: term, $options: 'i' } }]
        }).select('_id');
        filter.user_id = { $in: users.map((user) => user._id) };
      }
    }

    const sorts = {
      newest: { created_at: -1 },
      oldest: { created_at: 1 },
      total_desc: { total_amount: -1 },
      total_asc: { total_amount: 1 }
    };

    const [items, total] = await Promise.all([
      Order.find(filter)
        .populate('user_id', 'name email')
        .populate({
          path: 'orderItems',
          populate: { path: 'productId', select: 'name price images' }
        })
        .sort(sorts[req.query.sort] || sorts.newest)
        .skip(skip)
        .limit(limit),
      Order.countDocuments(filter)
    ]);

    return res.status(200).json({
      success: true,
      items,
      total,
      page,
      limit,
      pages: Math.max(1, Math.ceil(total / limit))
    });
  } catch (error) {
    return sendError(res, error, 'Unable to load orders');
  }
};

const getOrder = async (req, res) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('user_id', 'name email phone')
      .populate({
        path: 'orderItems',
        populate: { path: 'productId', select: 'name price images' }
      });

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    return res.status(200).json({ success: true, order });
  } catch (error) {
    return sendError(res, error, 'Unable to load order');
  }
};

const createOrder = async (req, res) => {
  try {
    const { user_id, total_amount, orderItems, status, payment_status } = req.body;

    if (!user_id || total_amount === undefined || !Array.isArray(orderItems) || orderItems.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Customer, total and at least one order item are required'
      });
    }

    if (!validAmount(total_amount)) {
      return res.status(400).json({ success: false, message: 'Total must be a non-negative number' });
    }

    if (!(await User.exists({ _id: user_id }))) {
      return res.status(400).json({ success: false, message: 'Customer not found' });
    }

    const order = await Order.create({
      user_id,
      total_amount: Number(total_amount),
      orderItems,
      ...(status ? { status } : {}),
      ...(payment_status ? { payment_status } : {})
    });

    return res.status(201).json({ success: true, message: 'Order created', order });
  } catch (error) {
    return sendError(res, error, 'Unable to create order');
  }
};

const updateOrder = async (req, res) => {
  try {
    const allowed = ['user_id', 'total_amount', 'status', 'payment_status', 'orderItems', 'trackingStatus', 'cancellationReason', 'returnReason', 'refundStatus'];
    const update = {};

    allowed.forEach((key) => {
      if (req.body[key] !== undefined && req.body[key] !== '') update[key] = req.body[key];
    });

    if (update.total_amount !== undefined) {
      if (!validAmount(update.total_amount)) {
        return res.status(400).json({ success: false, message: 'Total must be a non-negative number' });
      }

      update.total_amount = Number(update.total_amount);
    }

    const order = await Order.findByIdAndUpdate(req.params.id, { $set: update }, {
      new: true,
      runValidators: true
    })
      .populate('user_id', 'name email')
      .populate({
        path: 'orderItems',
        populate: { path: 'productId', select: 'name price images' }
      });

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    if (update.status || update.trackingStatus) {
      await Notification.create({
        userId: order.user_id._id || order.user_id,
        type: 'order',
        title: 'Order status updated',
        message: `Order #${String(order._id).slice(-8)} is now ${update.trackingStatus || update.status}.`
      });
    }
    await AuditLog.create({
      actorId: req.user?.id,
      action: 'update',
      entity: 'order',
      entityId: String(order._id),
      details: update
    });

    return res.status(200).json({ success: true, message: 'Order updated', order });
  } catch (error) {
    return sendError(res, error, 'Unable to update order');
  }
};

const deleteOrder = async (req, res) => {
  try {
    const order = await Order.findByIdAndDelete(req.params.id);

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    await Payment.deleteMany({ order_id: order._id });

    return res.status(200).json({ success: true, message: 'Order deleted' });
  } catch (error) {
    return sendError(res, error, 'Unable to delete order');
  }
};

module.exports = {
  overview,
  listProducts,
  getProduct,
  createProduct,
  updateProduct,
  deleteProduct,
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  listOrders,
  getOrder,
  createOrder,
  updateOrder,
  deleteOrder
};
