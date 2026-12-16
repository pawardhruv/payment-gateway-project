const nodemailer = require('nodemailer');

async function sendOrderEmail(user, order) {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    console.log('Email settings nahi hain, email skip kiya');
    return;
  }
  try {
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
    });

    const list = order.items
      .map(i => `<li>${i.name} x ${i.qty} = Rs. ${i.price * i.qty}</li>`)
      .join('');

    await transporter.sendMail({
      from: process.env.EMAIL_USER,
      to: user.email,
      subject: 'Order Confirmed - #' + order._id,
      html: `<h3>Hi ${user.name}, aapka payment successful raha!</h3>
             <p>Order ID: ${order._id}</p>
             <ul>${list}</ul>
             <p><b>Total: Rs. ${order.totalAmount}</b></p>
             <p>Thank you for shopping with us.</p>`
    });
    console.log('Confirmation email sent to', user.email);
  } catch (err) {
    console.log('Email error:', err.message);
  }
}

module.exports = sendOrderEmail;
