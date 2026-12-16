const express = require('express');
const crypto = require('crypto');
const Product = require('../models/Product');
const Order = require('../models/Order');
const Payment = require('../models/Payment');
const stripe = require('../utils/stripe');
const getRazorpay = require('../utils/razorpay');
const paypal = require('../utils/paypal');
const { protect } = require('../middleware/auth');
const { applyStatus, syncStripe } = require('../utils/paymentHelper');

const router = express.Router();

const isSet = (v) => !!v && !v.includes('xxxx');

const enabled = {
  stripe: () => isSet(process.env.STRIPE_SECRET_KEY) && isSet(process.env.STRIPE_PUBLISHABLE_KEY),
  razorpay: () => isSet(process.env.RAZORPAY_KEY_ID) && isSet(process.env.RAZORPAY_KEY_SECRET),
  paypal: () => isSet(process.env.PAYPAL_CLIENT_ID) && isSet(process.env.PAYPAL_CLIENT_SECRET),
  demo: () => true 
};

// GET /api/gateways -> kaun kaun se gateway configured hain
router.get('/gateways', (req, res) => {
  res.json({
    stripe: enabled.stripe(),
    razorpay: enabled.razorpay(),
    paypal: enabled.paypal(),
    demo: true
  });
});

// POST /api/checkout  -> cart se order banata hai
router.post('/checkout', protect, async (req, res) => {
  try {
    const { items } = req.body;
    if (!items || items.length === 0) {
      return res.status(400).json({ message: 'Cart is empty' });
    }

    let orderItems = [];
    let total = 0;
    for (const it of items) {
      const product = await Product.findById(it.productId);
      if (!product) return res.status(400).json({ message: 'Product not found' });
      const qty = Math.max(1, parseInt(it.qty) || 1);
      orderItems.push({
        productId: product._id,
        name: product.productName,
        price: product.price,
        qty
      });
      total += product.price * qty;
    }

    const order = await Order.create({
      userId: req.user._id,
      items: orderItems,
      totalAmount: total
    });

    res.json({ orderId: order._id, totalAmount: total });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// ---------- Gateway ke hisaab se payment banane wale functions ----------

async function createStripePayment(order) {
  const old = await Payment.findOne({ orderId: order._id, gateway: 'stripe' });
  let intent;
  if (old) {
    intent = await stripe.paymentIntents.retrieve(old.gatewayOrderId);
  } else {
    const currency = process.env.CURRENCY || 'inr';
    intent = await stripe.paymentIntents.create(
      {
        amount: order.totalAmount * 100, 
        currency,
        automatic_payment_methods: { enabled: true },
        metadata: { orderId: String(order._id) }
      },
      { idempotencyKey: 'order_' + order._id }
    );
    await Payment.create({
      orderId: order._id,
      gateway: 'stripe',
      gatewayOrderId: intent.id,
      amount: order.totalAmount,
      chargedAmount: order.totalAmount,
      currency
    });
  }
  return {
    gateway: 'stripe',
    clientSecret: intent.client_secret,
    publishableKey: process.env.STRIPE_PUBLISHABLE_KEY,
    amount: order.totalAmount
  };
}

async function createRazorpayPayment(order, user) {
  let payment = await Payment.findOne({ orderId: order._id, gateway: 'razorpay', status: 'Pending' });
  if (!payment) {
    const rzOrder = await getRazorpay().orders.create({
      amount: order.totalAmount * 100,  
      currency: 'INR',
      receipt: String(order._id)
    });
    payment = await Payment.create({
      orderId: order._id,
      gateway: 'razorpay',
      gatewayOrderId: rzOrder.id,
      amount: order.totalAmount,
      chargedAmount: order.totalAmount,
      currency: 'INR'
    });
  }
  return {
    gateway: 'razorpay',
    keyId: process.env.RAZORPAY_KEY_ID,
    razorpayOrderId: payment.gatewayOrderId,
    amount: order.totalAmount,
    name: user.name,
    email: user.email
  };
}

async function createPaypalPayment(order) {
  let payment = await Payment.findOne({ orderId: order._id, gateway: 'paypal', status: 'Pending' });
  if (!payment) {
    const rate = Number(process.env.USD_RATE) || 88;
    const usd = Math.max(0.01, order.totalAmount / rate).toFixed(2);
    const ppOrder = await paypal.createOrder(usd, String(order._id));
    payment = await Payment.create({
      orderId: order._id,
      gateway: 'paypal',
      gatewayOrderId: ppOrder.id,
      amount: order.totalAmount,
      chargedAmount: Number(usd),
      currency: 'USD'
    });
  }
  return {
    gateway: 'paypal',
    clientId: process.env.PAYPAL_CLIENT_ID,
    paypalOrderId: payment.gatewayOrderId,
    amount: order.totalAmount,
    chargedAmount: payment.chargedAmount,
    currency: 'USD'
  };
}

// Demo gateway:
async function createDemoPayment(order) {
  let payment = await Payment.findOne({ orderId: order._id, gateway: 'demo', status: 'Pending' });
  if (!payment) {
    payment = await Payment.create({
      orderId: order._id,
      gateway: 'demo',
      gatewayOrderId: 'demo_order_' + crypto.randomBytes(6).toString('hex'),
      amount: order.totalAmount,
      chargedAmount: order.totalAmount,
      currency: 'INR'
    });
  }
  return { gateway: 'demo', demoOrderId: payment.gatewayOrderId, amount: order.totalAmount };
}

// Demo "bank" 
const DECLINED_CARDS = {
  '4000000000000002': 'Card declined by bank',
  '4000000000009995': 'Insufficient funds'
};

// POST /api/create-payment  { orderId, gateway }
router.post('/create-payment', protect, async (req, res) => {
  try {
    const { orderId, gateway = 'stripe' } = req.body;
    if (!enabled[gateway]) return res.status(400).json({ message: 'Unknown gateway' });
    if (!enabled[gateway]()) {
      return res.status(400).json({ message: gateway + ' ki keys backend .env me set nahi hain' });
    }

    const order = await Order.findOne({ _id: orderId, userId: req.user._id });
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.paymentStatus === 'Success') {
      return res.status(400).json({ message: 'This order is already paid' });
    }

    let data;
    if (gateway === 'stripe') data = await createStripePayment(order);
    if (gateway === 'razorpay') data = await createRazorpayPayment(order, req.user);
    if (gateway === 'paypal') data = await createPaypalPayment(order);
    if (gateway === 'demo') data = await createDemoPayment(order);
    res.json(data);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/verify-payment
router.post('/verify-payment', protect, async (req, res) => {
  try {
    const { orderId, gateway } = req.body;
    const order = await Order.findOne({ _id: orderId, userId: req.user._id });
    if (!order) return res.status(404).json({ message: 'Order not found' });

    // ----- Razorpay: signature check -----
    if (gateway === 'razorpay') {
      const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;
      const payment = await Payment.findOne({
        orderId: order._id, gateway: 'razorpay', gatewayOrderId: razorpay_order_id
      });
      if (!payment) return res.status(404).json({ message: 'Payment not found' });

      const expected = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
        .update(razorpay_order_id + '|' + razorpay_payment_id)
        .digest('hex');

      if (expected !== razorpay_signature) {
        await applyStatus(payment, 'Failed');
        return res.status(400).json({ message: 'Payment signature did not match' });
      }

      let method = 'razorpay';
      try {
        const info = await getRazorpay().payments.fetch(razorpay_payment_id);
        method = info.method;  
      } catch (e) { }

      await applyStatus(payment, 'Success', { gatewayPaymentId: razorpay_payment_id, paymentMethod: method });
      return res.json({ status: 'Success', orderId: order._id });
    }

    // ----- Demo gateway -----
    if (gateway === 'demo') {
      const payment = await Payment.findOne({
        orderId: order._id, gateway: 'demo', gatewayOrderId: req.body.demoOrderId
      });
      if (!payment) return res.status(404).json({ message: 'Payment not found' });
      if (payment.status === 'Success') return res.json({ status: 'Success', orderId: order._id });

      const card = String(req.body.cardNumber || '').replace(/\s/g, '');
      if (!/^\d{16}$/.test(card)) {
        return res.status(400).json({ message: 'Enter a valid 16 digit card number' });
      }
      if (DECLINED_CARDS[card]) {
        await applyStatus(payment, 'Failed');
        return res.status(400).json({ message: DECLINED_CARDS[card] });
      }

      await applyStatus(payment, 'Success', {
        gatewayPaymentId: 'demo_pay_' + crypto.randomBytes(6).toString('hex'),
        paymentMethod: 'demo card'
      });
      return res.json({ status: 'Success', orderId: order._id });
    }

    // ----- PayPal: server par capture -----
    if (gateway === 'paypal') {
      const payment = await Payment.findOne({
        orderId: order._id, gateway: 'paypal', gatewayOrderId: req.body.paypalOrderId
      });
      if (!payment) return res.status(404).json({ message: 'Payment not found' });
      if (payment.status === 'Success') return res.json({ status: 'Success', orderId: order._id });

      const result = await paypal.captureOrder(payment.gatewayOrderId);
      const units = result.purchase_units || [];
      const capture = units[0] && units[0].payments && units[0].payments.captures[0];

      if (result.status === 'COMPLETED' && capture) {
        await applyStatus(payment, 'Success', { gatewayPaymentId: capture.id, paymentMethod: 'paypal' });
        return res.json({ status: 'Success', orderId: order._id });
      }
      await applyStatus(payment, 'Failed');
      return res.status(400).json({ message: 'PayPal payment was not completed' });
    }

    // ----- Stripe  -----
    const stripePayment = await Payment.findOne({ orderId: order._id, gateway: 'stripe' });
    if (stripePayment) await syncStripe(stripePayment.gatewayOrderId);

    const fresh = await Order.findById(order._id);
    res.json({ status: fresh.paymentStatus, orderId: order._id });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/payment-failed -> frontend jab bataye ki payment fail hui
router.post('/payment-failed', protect, async (req, res) => {
  try {
    const { orderId, gateway } = req.body;
    const order = await Order.findOne({ _id: orderId, userId: req.user._id });
    if (!order) return res.status(404).json({ message: 'Order not found' });

    const payment = await Payment.findOne({ orderId: order._id, gateway, status: 'Pending' });
    if (payment) await applyStatus(payment, 'Failed');
    res.json({ ok: true });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/payment-history
router.get('/payment-history', protect, async (req, res) => {
  try {
    const myOrders = await Order.find({ userId: req.user._id }).select('_id');
    const ids = myOrders.map(o => o._id);
    const payments = await Payment.find({ orderId: { $in: ids } }).sort({ createdAt: -1 });
    res.json(payments);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/orders -> order history
router.get('/orders', protect, async (req, res) => {
  try {
    const orders = await Order.find({ userId: req.user._id }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// GET /api/orders/:id -> invoice aur checkout summary ke liye
router.get('/orders/:id', protect, async (req, res) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, userId: req.user._id });
    if (!order) return res.status(404).json({ message: 'Order not found' });

    const payments = await Payment.find({ orderId: order._id }).sort({ createdAt: -1 });
    const payment = payments.find(p => ['Success', 'Refunded'].includes(p.status)) || payments[0] || null;
    res.json({ order, payment, user: req.user });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/orders/:id/refund-request
router.post('/orders/:id/refund-request', protect, async (req, res) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, userId: req.user._id });
    if (!order) return res.status(404).json({ message: 'Order not found' });
    if (order.paymentStatus !== 'Success') {
      return res.status(400).json({ message: 'Refund only possible for paid orders' });
    }
    order.refundRequested = true;
    await order.save();
    res.json({ message: 'Refund request sent to admin' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
