# ShopEasy - Payment Gateway Project

Ye ek online shop ka project hai jisme payment ke liye teen gateway (Stripe, Razorpay, PayPal) ka code lagaya hai. Ek practice "Demo" gateway bhi hai jo bina account ke chalta hai.

**Made by:** Pawar Dhruv Rakesh
**Course / Module:** [Industry based module - Payment Gateway]
**Date:** [Dec 2026]

## Technology
- Frontend: React, Bootstrap
- Backend: Node.js, Express
- Database: MongoDB
- Payment: Stripe, Razorpay, PayPal, Demo gateway

## Features
**User**
- Register aur Login
- Products dekhna (image, rating, price)
- Cart aur Checkout
- Payment gateway chunkar pay karna
- Payment Success / Failure page
- Order history aur Invoice (print / PDF)
- Refund request

**Admin**
- Saari payments dekhna aur refund karna
- Revenue report (gateway ke hisaab se)
- Naya product add karna (image ke saath) aur delete karna

## Folder structure
```
backend/    -> Node + Express API
frontend/   -> React app
docs/       -> Presentation (PPT)
```

## Project kaise chalayein

1. **Install karo:** Node.js (version 18 ya upar) aur MongoDB.

2. **Backend:**
```
cd backend
npm install
copy .env.example .env
npm run seed
npm run dev
```

3. **Frontend** (naye terminal me):
```
cd frontend
npm install
npm run dev
```

4. Browser me `http://localhost:5173` kholo.

Admin login: `admin@test.com` / `admin123`

## Payment gateways
- **Demo gateway:** koi key nahi chahiye. Success card `4242 4242 4242 4242`, declined card `4000 0000 0000 0002`. Ye ek **simulation** hai, asli payment nahi.
- **Stripe, Razorpay, PayPal:** inka poora code project me hai. Inki keys `backend/.env` me daalne se ye chalu ho jate hain. India me Stripe abhi invite-only hai aur Razorpay website verification maangta hai, isliye in teeno ko live test nahi kar paya.

Keys `.env` file me rakhi hain jo GitHub pe nahi hai. `.env.example` me dekh sakte ho kaunsi keys chahiye.

## Payment kaise kaam karta hai
1. User checkout karta hai, to backend order banata hai (price database se leta hai).
2. User gateway chunta hai, aur backend us gateway me payment banata hai.
3. Card ki details seedha gateway ko jati hain, hamare server pe nahi aati.
4. Payment ke baad backend verify karta hai (Stripe: webhook, Razorpay: signature check, PayPal: capture).
5. Verify hone par order Confirmed hota hai aur payment database me save hoti hai.

Payment ke status: Pending, Processing, Success, Failed, Cancelled, Refunded.

## Database
- **User:** name, email, phone, password (hash), role
- **Product:** productName, description, price, image, rating, reviews
- **Order:** userId, items, totalAmount, paymentStatus, orderStatus
- **Payment:** orderId, gateway, gatewayOrderId, gatewayPaymentId, amount, status, paymentMethod

## Dhyan dene wali baatein
- Products ki rating aur reviews **sample data** hain, asli review system nahi hai.
- PayPal India me INR nahi leta, isliye amount fixed rate se USD me convert hota hai.
- Live exchange rate ya asli review system aage ke improvement hain.

- Website demo:https://youtu.be/8x6t7ob6elc


