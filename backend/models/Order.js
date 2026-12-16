const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  items: [{
    productId: mongoose.Schema.Types.ObjectId,
    name: String,
    price: Number,
    qty: Number
  }],
  totalAmount: { type: Number, required: true },
  paymentStatus: {
    type: String,
    enum: ['Pending', 'Processing', 'Success', 'Failed', 'Cancelled', 'Refunded'],
    default: 'Pending'
  },
  orderStatus: { type: String, enum: ['Created', 'Confirmed', 'Cancelled'], default: 'Created' },
  refundRequested: { type: Boolean, default: false },
  emailSent: { type: Boolean, default: false }
}, { timestamps: true });

module.exports = mongoose.model('Order', orderSchema);
