const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  productName: { type: String, required: true },
  description: String,
  price: { type: Number, required: true },   
  image: String,                              
  rating: { type: Number, default: 0 },      
  reviews: { type: Number, default: 0 } 
});

module.exports = mongoose.models.Product || mongoose.model('Product', productSchema);