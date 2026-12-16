const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order', required: true },
  gateway: { type: String, enum: ['stripe', 'razorpay', 'paypal', 'demo'], required: true },
  gatewayOrderId: { type: String, required: true, unique: true },  
  gatewayPaymentId: String,                                         
  amount: Number, 
  chargedAmount: Number,
  currency: String,
  status: {
    type: String,
    enum: ['Pending', 'Processing', 'Success', 'Failed', 'Cancelled', 'Refunded'],
    default: 'Pending'
  },
  paymentMethod: String,
  refundId: String
}, { timestamps: true });

module.exports = mongoose.model('Payment', paymentSchema);
