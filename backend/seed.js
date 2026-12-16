require('dotenv').config();
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
const User = require('./models/User');
const Product = require('./models/Product');

async function run() {
  await mongoose.connect(process.env.MONGO_URI);

  await Product.deleteMany({});
  await Product.insertMany([
    { productName: 'Wireless Headphones', description: 'Over-ear Bluetooth headphones with deep bass and a 20 hour battery. Soft ear cushions make them comfortable for long use.', price: 1499, image: '/images/boatheadphone.jpeg', rating: 4.5, reviews: 1284 },
    { productName: 'Smart Watch', description: 'Tracks heart rate, steps and sleep. Bright display, water resistant and works with both Android and iPhone.', price: 2999, image: '/images/smartwatch.jpg', rating: 4.2, reviews: 856 },
    { productName: 'Backpack', description: 'Water resistant laptop backpack with padded straps, a 15.6 inch laptop sleeve and plenty of room for books.', price: 899, image: '/images/backpack.jpg', rating: 4.4, reviews: 642 },
    { productName: 'Running Shoes', description: 'Light weight shoes with a cushioned sole and breathable mesh. Good grip for daily running and the gym.', price: 1999, image: '/images/runningshoes.jpg', rating: 4.1, reviews: 531 },
    { productName: 'Water Bottle', description: 'One litre stainless steel bottle that keeps water cold for 24 hours. Leak proof lid, easy to carry.', price: 349, image: '/images/waterbottle.jpg', rating: 4.6, reviews: 978 },
    { productName: 'Desk Lamp', description: 'LED desk lamp with 3 brightness levels and a flexible neck. Gentle on the eyes for late night study.', price: 599, image: '/images/lamp.jpg', rating: 4.3, reviews: 410 },
    { productName: 'Mechanical Keyboard', description: 'Blue switch mechanical keyboard with RGB backlight. Satisfying clicks and a sturdy build for typing and gaming.', price: 2499, image: '/images/keyboard.jpg', rating: 4.7, reviews: 723 },
    { productName: 'Sunglasses', description: 'UV 400 protection lenses with a lightweight frame. Stylish and comfortable for sunny days and long drives.', price: 749, image: '/images/sunglasses.jpg', rating: 4.0, reviews: 297 }
  ]);

  const adminExists = await User.findOne({ email: 'admin@test.com' });
  if (!adminExists) {
    await User.create({
      name: 'Admin',
      email: 'admin@test.com',
      phone: '9999999999',
      password: await bcrypt.hash('admin123', 10),
      role: 'admin'
    });
  }

  console.log('Seed done. Admin login -> admin@test.com / admin123');
  process.exit(0);
}

run().catch(err => {
  console.log(err.message);
  process.exit(1);
});