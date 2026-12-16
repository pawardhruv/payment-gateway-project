const express = require('express');
const crypto = require('crypto');
const stripe = require('../utils/stripe');
const Payment = require('../models/Payment');
const { applyStatus, syncStripe } = require('../utils/paymentHelper');

const router = express.Router();

// POST /api/webhook  (Stripe khud yahan call karta hai)
router.post('/', async (req, res) => {
  let event;

  // Signature verify - ye confirm karta hai ki request sach me Stripe se aayi hai
  try {
    event = stripe.webhooks.constructEvent(
      req.body,
      req.headers['stripe-signature'],
      process.env.STRIPE_WEBHOOK_SECRET
    );
  } catch (err) {
    console.log('Stripe webhook signature failed:', err.message);
    return res.status(400).send('Webhook Error: ' + err.message);
  }

  const handled = [
    'payment_intent.succeeded',
    'payment_intent.payment_failed',
    'payment_intent.processing',
    'payment_intent.canceled'
  ];

  try {
    if (handled.includes(event.type)) {
      console.log('Stripe webhook:', event.type);
      await syncStripe(event.data.object.id);
    }
    res.json({ received: true });
  } catch (err) {
    console.log('Stripe webhook error:', err.message);
    res.status(500).json({ message: err.message });
  }
});

// POST /api/webhook/razorpay
router.post('/razorpay', async (req, res) => {
  try {
    const expected = crypto
      .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET || '')
      .update(req.body)
      .digest('hex');

    if (expected !== req.headers['x-razorpay-signature']) {
      return res.status(400).send('Invalid signature');
    }

    const event = JSON.parse(req.body.toString());
    if (event.event === 'payment.captured') {
      const entity = event.payload.payment.entity;
      const payment = await Payment.findOne({ gateway: 'razorpay', gatewayOrderId: entity.order_id });
      if (payment && payment.status !== 'Success') {
        await applyStatus(payment, 'Success', { gatewayPaymentId: entity.id, paymentMethod: entity.method });
      }
    }
    res.json({ received: true });
  } catch (err) {
    console.log('Razorpay webhook error:', err.message);
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;
