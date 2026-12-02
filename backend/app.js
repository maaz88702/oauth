const path = require('path');
require('dotenv').config({ path: path.join(__dirname, '.env') });

const fs = require('fs');
const express = require('express');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const session = require('express-session');
const { passport } = require('./config/passport');
const { getJwtSecret } = require('./config/jwt');
const connectDB = require('./config/conn');

const app = express();
const port = process.env.PORT || 8080;
const clientUrl = process.env.CLIENT_URL || 'http://localhost:3000';
const publicDir = path.join(__dirname, 'public');
const uploadsDir = path.join(__dirname, 'uploads');

fs.mkdirSync(uploadsDir, { recursive: true });

const signupRoute = require('./routers/signup.route');
const loginRoute = require('./routers/login.route');
const authRoutes = require('./routers/auth.route');
const usersRoute = require('./routers/users.route');
const productRoute = require('./routers/product.route');
const categoryRoute = require('./routers/category.route');
const orderRoute = require('./routers/order.route');
const paymentRoute = require('./routers/payment.route');
const addressRoute = require('./routers/address.route');
const orderItemRoute = require('./routers/orderItem.route');
const checkoutRoutes = require('./routers/checkout.routes');
const cartRoute = require('./routers/cart.route');
const stripeRoute = require('./routers/stripe.route');
const adminRoute = require('./routers/admin.route');
const featureRoute = require('./routers/feature.route');

app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());
app.use(
  cors({
    origin: [clientUrl, 'http://localhost:3000', 'http://127.0.0.1:3000'].filter(Boolean),
    credentials: true
  })
);
app.use(
  session({
    name: 'sid',
    secret: process.env.SESSION_SECRET || getJwtSecret(),
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: process.env.NODE_ENV === 'production'
    }
  })
);
app.use(passport.initialize());
app.use(passport.session());

app.use('/uploads', express.static(uploadsDir));
app.use(express.static(publicDir, { index: false }));

app.use('/api/signup', signupRoute);
app.use('/api/login', loginRoute);
app.use('/api/auth', loginRoute);
app.use('/auth', authRoutes);
app.use('/api/users', usersRoute);
app.use('/api/product', productRoute);
app.use('/api/category', categoryRoute);
app.use('/api/order', orderRoute);
app.use('/api/payment', paymentRoute);
app.use('/api/address', addressRoute);
app.use('/api/orderitem', orderItemRoute);
app.use('/api/cart', cartRoute);
app.use('/api/checkout', checkoutRoutes);
app.use('/api/stripe', stripeRoute);
app.use('/api/admin', adminRoute);
app.use('/api/features', featureRoute);

app.get('/', (req, res) => {
  const indexPath = path.join(publicDir, 'index.html');

  if (fs.existsSync(indexPath)) {
    return res.sendFile(indexPath);
  }

  return res.status(200).json({ success: true, message: 'E-commerce API is running' });
});

app.get('/asd', (req, res) => {
  res.status(200).json({ success: true, message: 'Hello World' });
});

app.use((req, res) => {
  res.status(404).json({ message: 'Route not found' });
});

app.use((error, req, res, next) => {
  console.error(error);
  res.status(error.status || 500).json({
    success: false,
    message: error.message || 'Internal server error'
  });
});

const startServer = async () => {
  try {
    await connectDB();

    const server = app.listen(port, () => {
      console.log(`Server is running on http://localhost:${port}`);
    });

    server.on('error', (error) => {
      if (error.code === 'EADDRINUSE') {
        console.error(`Port ${port} is already in use. Stop the running service or set a different PORT in your .env file.`);
      } else {
        console.error(error);
      }

      process.exit(1);
    });

    return server;
  } catch (error) {
    console.error('Unable to connect to MongoDB:', error.message);
    process.exit(1);
  }
};

if (require.main === module) {
  startServer();
}

module.exports = { app, startServer };
