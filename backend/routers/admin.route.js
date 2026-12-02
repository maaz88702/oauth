const fs = require('fs');
const path = require('path');
const router = require('express').Router();
const multer = require('multer');
const { auth, requireAdmin } = require('../middleware/auth.middleware');
const admin = require('../controller/admin.controller');
const records = require('../controller/admin.records.controller');

const uploadsDir = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadsDir),
    filename: (req, file, cb) => {
      const safeName =
        path
          .basename(file.originalname || 'image')
          .replace(/[^a-zA-Z0-9._-]/g, '_')
          .replace(/^\.+/, '')
          .slice(-120) || 'image';

      cb(null, `${Date.now()}-${Math.round(Math.random() * 1E9)}-${safeName}`);
    }
  }),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!file.mimetype.startsWith('image/')) {
      const error = new Error('Only image files are allowed');
      error.status = 400;
      cb(error);
      return;
    }

    cb(null, true);
  }
});

router.use(auth, requireAdmin);

router.get('/overview', admin.overview);

router.get('/products', admin.listProducts);
router.get('/products/:id', admin.getProduct);
router.post('/products', upload.array('images', 10), admin.createProduct);
router.put('/products/:id', upload.array('images', 10), admin.updateProduct);
router.delete('/products/:id', admin.deleteProduct);

router.get('/categories', admin.listCategories);
router.post('/categories', admin.createCategory);
router.put('/categories/:id', admin.updateCategory);
router.delete('/categories/:id', admin.deleteCategory);

router.get('/orders', admin.listOrders);
router.get('/orders/:id', admin.getOrder);
router.post('/orders', admin.createOrder);
router.put('/orders/:id', admin.updateOrder);
router.delete('/orders/:id', admin.deleteOrder);

router.get('/users', records.listUsers);
router.get('/users/:id', records.getUser);
router.patch('/users/:id', records.updateUser);
router.delete('/users/:id', records.deleteUser);

router.get('/payments', records.listPayments);
router.post('/payments', records.createPayment);
router.patch('/payments/:id', records.updatePayment);
router.delete('/payments/:id', records.deletePayment);

router.get('/addresses', records.listAddresses);
router.post('/addresses', records.createAddress);
router.patch('/addresses/:id', records.updateAddress);
router.delete('/addresses/:id', records.deleteAddress);

router.get('/carts', records.listCarts);
router.post('/carts', records.createCart);
router.patch('/carts/:id', records.updateCart);
router.delete('/carts/:id', records.deleteCart);

router.get('/order-items', records.listOrderItems);
router.post('/order-items', records.createOrderItem);
router.patch('/order-items/:id', records.updateOrderItem);
router.delete('/order-items/:id', records.deleteOrderItem);

module.exports = router;
