const stripe = require('./stripe');
const Payment = require('../models/Payment');
const Order = require('../models/Order');
const User = require('../models/User');
const sendOrderEmail = require('./email');

// Teeno gateways ke liye common function:
// payment aur order ka status update karta hai, success par email bhejta hai
async function applyStatus(payment, status, extra = {}) {
  if (payment.status === 'Refunded') return payment; 

  payment.status = status;
  Object.assign(payment, extra);
  await payment.save();

  const order = await Order.findById(payment.orderId);

  // Agar order kisi aur gateway se pehle hi paid ho chuka hai to
  const orderAlreadyDone = ['Success', 'Refunded'].includes(order.paymentStatus);
  if (!orderAlreadyDone || status === 'Success' || status === 'Refunded') {
    order.paymentStatus = status;
    if (status === 'Success') order.orderStatus = 'Confirmed';
    if (status === 'Cancelled' || status === 'Refunded') order.orderStatus = 'Cancelled';
    if (status === 'Refunded') order.refundRequested = false;
    await order.save();
  }

  // Email sirf ek baar jaye
  if (status === 'Success') {
    const first = await Order.findOneAndUpdate(
      { _id: order._id, emailSent: false },
      { emailSent: true }
    );
    if (first) {
      const user = await User.findById(order.userId);
      sendOrderEmail(user, order);
    }
  }
  return payment;
}

// Stripe se latest status laake DB update karta hai
async function syncStripe(paymentIntentId) {
  const intent = await stripe.paymentIntents.retrieve(paymentIntentId, {
    expand: ['latest_charge']
  });

  const payment = await Payment.findOne({ gatewayOrderId: paymentIntentId });
  if (!payment) return null;

  let status = 'Pending';
  if (intent.status === 'succeeded') status = 'Success';
  else if (intent.status === 'processing') status = 'Processing';
  else if (intent.status === 'canceled') status = 'Cancelled';
  else if (intent.last_payment_error) status = 'Failed';

  const extra = {};
  if (intent.latest_charge && intent.latest_charge.payment_method_details) {
    extra.paymentMethod = intent.latest_charge.payment_method_details.type;
    extra.gatewayPaymentId = intent.latest_charge.id;
  }
  return applyStatus(payment, status, extra);
}

module.exports = { applyStatus, syncStripe };
