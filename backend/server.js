require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');
const connectDB = require('./config/db');

const app = express();
connectDB();

app.use(cors({ origin: process.env.CLIENT_URL }));

// Webhook ko raw body chahiye (signature verify karne ke liye),
// isliye ye express.json() se pehle lagaya hai
app.use('/api/webhook', express.raw({ type: 'application/json' }), require('./routes/webhook'));

// Admin ki upload ki hui product images yahan save hoti hain
fs.mkdirSync(path.join(__dirname, 'uploads'), { recursive: true });
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

app.use(express.json({ limit: '6mb' }));   // image base64 me aati hai, isliye limit badhayi

app.use('/api', require('./routes/auth'));            // /register, /login
app.use('/api/products', require('./routes/products'));
app.use('/api', require('./routes/orders'));           // checkout, create-payment, verify-payment ...
app.use('/api/admin', require('./routes/admin'));

app.get('/', (req, res) => res.send('Payment API is running'));

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log('Server started on port ' + PORT));