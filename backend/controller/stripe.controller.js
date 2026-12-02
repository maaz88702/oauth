const fs = require('fs');
const path = require('path');
const Stripe = require('stripe');

const products = JSON.parse(
  fs.readFileSync(path.join(__dirname, '..', 'data', 'products.json'), 'utf8')
);

const getStripe = () => {
  const secretKey = process.env.SECRET_KEY || process.env.STRIPE_SECRET_KEY;

  if (!secretKey) {
    throw new Error('STRIPE_SECRET_KEY is not defined. Add it to your .env file.');
  }

  return new Stripe(secretKey);
};

const findProduct = (id) => products.find((product) => product.id === id);

const buildLineItem = (item) => {
  const product = item.id ? findProduct(item.id) : null;
  const hasCustomPrice = item.name && item.price !== undefined;

  if (!product && !hasCustomPrice) {
    throw Object.assign(new Error(`Unknown product: ${item.id || 'unknown'}`), { status: 400 });
  }

  const unitAmount = product
    ? product.price
    : Math.round(Number(item.price) * 100);

  if (!Number.isInteger(unitAmount) || unitAmount <= 0) {
    throw Object.assign(new Error('Invalid product price'), { status: 400 });
  }

  const quantity = Math.min(99, Math.max(1, Number.parseInt(item.quantity, 10) || 1));

  return {
    quantity,
    price_data: {
      currency: (product?.currency || item.currency || 'usd').toLowerCase(),
      unit_amount: unitAmount,
      product_data: {
        name: product?.name || item.name,
        description: product?.description || item.description
      }
    }
  };
};

const getProducts = (req, res) =>
  res.status(200).json({ success: true, products });

const createCheckoutSession = async (req, res) => {
  try {
    const items = Array.isArray(req.body?.items) ? req.body.items : [];

    if (items.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Add at least one product before checking out.'
      });
    }

    const lineItems = items.map(buildLineItem);
    const clientUrl = process.env.CLIENT_URL || 'http://localhost:3000';

    const session = await getStripe().checkout.sessions.create({
      mode: 'payment',
      line_items: lineItems,
      customer_email: req.body?.email || undefined,
      payment_intent_data: {
        receipt_email: req.body?.email || undefined
      },
      success_url: `${clientUrl}/stripe/success?session_id={CHECKOUT_SESSION_ID}`,
      cancel_url: `${clientUrl}/stripe?canceled=true`
    });

    return res.status(200).json({ success: true, id: session.id, url: session.url });
  } catch (error) {
    console.error('Stripe checkout error:', error.message);

    return res.status(error.status || 500).json({
      success: false,
      message: error.message || 'Failed to create a checkout session.'
    });
  }
};

const getSession = async (req, res) => {
  try {
    const session = await getStripe().checkout.sessions.retrieve(req.params.id, {
      expand: ['line_items']
    });

    return res.status(200).json({
      success: true,
      session: {
        id: session.id,
        status: session.status,
        paymentStatus: session.payment_status,
        amountTotal: session.amount_total,
        currency: session.currency,
        customerEmail: session.customer_details?.email || null,
        items: (session.line_items?.data || []).map((item) => ({
          name: item.description,
          quantity: item.quantity,
          amount: item.amount_total
        }))
      }
    });
  } catch (error) {
    console.error('Stripe session error:', error.message);

    return res.status(500).json({
      success: false,
      message: error.message || 'Failed to load the checkout session.'
    });
  }
};

module.exports = { getProducts, createCheckoutSession, getSession };
