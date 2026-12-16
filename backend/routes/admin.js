const express = require('express');
const crypto = require('crypto');
const fs = require('fs');
const path = require('path');
const Payment = require('../models/Payment');
const Product = require('../models/Product');
const stripe = require('../utils/stripe');
const getRazorpay = require('../utils/razorpay');
const paypal = require('../utils/paypal');
const { protect, adminOnly } = require('../middleware/auth');
const { applyStatus } = require('../utils/paymentHelper');

const router = express.Router();

// GET /api/admin/payments -> saare payments 
router.get('/payments', protect, adminOnly, async (req, res) => {
  try {
    const payments = await Payment.find()
      .sort({ createdAt: -1 })
      .populate({ path: 'orderId', populate: { path: 'userId', select: 'name email' } });
    res.json(payments);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/admin/refund/:paymentId
router.post('/refund/:paymentId', protect, adminOnly, async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.paymentId);
    if (!payment) return res.status(404).json({ message: 'Payment not found' });
    if (payment.status !== 'Success') {
      return res.status(400).json({ message: 'Only successful payments can be refunded' });
    }

    // Har gateway ka refund ka apna tareeka hai
    let refundId;
    if (payment.gateway === 'stripe') {
      const r = await stripe.refunds.create({ payment_intent: payment.gatewayOrderId });
      refundId = r.id;
    } else if (payment.gateway === 'razorpay') {
      const r = await getRazorpay().payments.refund(payment.gatewayPaymentId, {
        amount: payment.chargedAmount * 100
      });
      refundId = r.id;
    } else if (payment.gateway === 'paypal') {
      const r = await paypal.refundCapture(payment.gatewayPaymentId);
      refundId = r.id;
    } else if (payment.gateway === 'demo') {
      refundId = 'demo_refund_' + crypto.randomBytes(6).toString('hex');
    }

    await applyStatus(payment, 'Refunded', { refundId });
    res.json({ message: 'Refund done', refundId });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// POST /api/admin/products -> new product
router.post('/products', protect, adminOnly, async (req, res) => {
  try {
    const { productName, description, price, imageData } = req.body;
    const priceNum = Number(price);

    if (!productName || !productName.trim()) {
      return res.status(400).json({ message: 'Product name is required' });
    }
    if (!Number.isInteger(priceNum) || priceNum < 1) {
      return res.status(400).json({ message: 'Price must be a whole number (rupees), 1 or more' });
    }

    // Image data URL se file banake uploads folder me save karte hain
    let imagePath = '';
    if (imageData) {
      const match = /^data:image\/(png|jpeg|webp);base64,(.+)$/.exec(imageData);
      if (!match) return res.status(400).json({ message: 'Only JPG, PNG or WEBP image is allowed' });

      const buffer = Buffer.from(match[2], 'base64');
      if (buffer.length > 2 * 1024 * 1024) {
        return res.status(400).json({ message: 'Image must be smaller than 2 MB' });
      }

      const ext = match[1] === 'jpeg' ? 'jpg' : match[1];
      const fileName = Date.now() + '-' + crypto.randomBytes(4).toString('hex') + '.' + ext;
      fs.writeFileSync(path.join(__dirname, '..', 'uploads', fileName), buffer);
      imagePath = '/uploads/' + fileName;
    }

    const product = await Product.create({
      productName: productName.trim(),
      description: (description || '').trim(),
      price: priceNum,
      image: imagePath
    });
    res.status(201).json(product);
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

// DELETE /api/admin/products/:id
router.delete('/products/:id', protect, adminOnly, async (req, res) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) return res.status(404).json({ message: 'Product not found' });

    // Admin ne upload ki thi to file bhi hata do
    if (product.image && product.image.startsWith('/uploads/')) {
      const file = path.join(__dirname, '..', 'uploads', path.basename(product.image));
      fs.unlink(file, () => {});
    }
    res.json({ message: 'Product deleted' });
  } catch (err) {
    res.status(500).json({ message: err.message });
  }
});

module.exports = router;