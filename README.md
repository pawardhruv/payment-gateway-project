# Payment Gateway Project - Stripe + Razorpay + PayPal

React + Node.js + Express + MongoDB. Ek hi shop me teen payment gateway, checkout par user khud choose karta hai.

## Features
- Register / Login (JWT)
- Products, Cart, Checkout
- **Gateway selector**: Stripe, Razorpay, PayPal (jiski keys .env me hongi wahi enable hoga)
- Success aur Failure page
- Invoice (Download / Print -> Save as PDF)
- Email confirmation (optional)
- Order history, Refund request
- Admin: payments dekho, refund karo (teeno gateways ka), gateway-wise report
- Comparison page (menu me "Compare")

```
backend/    -> Node + Express API
frontend/   -> React (Vite) app
```

## Setup

### 1. Software
- Node.js LTS **18 ya upar** (https://nodejs.org). Check: `node -v`
- MongoDB Community Server (https://www.mongodb.com/try/download/community), "Run as service" ke saath

### 2. Backend
```
cd backend
npm install
copy .env.example .env        (Mac/Linux: cp .env.example .env)
```
`.env` me jis gateway ko test karna hai uski keys daalo (neeche steps). **Teeno zaroori nahi**, sirf ek se bhi chalega.
```
npm run seed       (admin + products, sirf ek baar)
npm run dev        (http://localhost:5000)
```

### 3. Frontend (naya terminal)
```
cd frontend
npm install
copy .env.example .env
npm run dev        (http://localhost:5173)
```
Frontend me koi payment key nahi daalni, sab backend `.env` me hai.

## Demo Gateway (bina account ke)
Agar Stripe / Razorpay / PayPal ka signup na ho paye (India me Stripe invite-only hai, Razorpay website verification maangta hai), to checkout pe **Demo** chuno. Koi key nahi chahiye.
- Success card: `4242 4242 4242 4242`
- Declined: `4000 0000 0000 0002` | Low balance: `4000 0000 0000 9995`
- Order, payment status, invoice, order history aur admin refund sab real flow jaisa chalta hai
- Ye **simulation** hai, asli gateway nahi. Presentation me ye zaroor bolna.

## Gateway keys kaise milengi

### Stripe
1. dashboard.stripe.com pe account banao, **Test mode** ON
2. Developers -> API keys: `pk_test_...` aur `sk_test_...`
3. `.env`: `STRIPE_PUBLISHABLE_KEY`, `STRIPE_SECRET_KEY`
4. Test card: `4242 4242 4242 4242`, future date, CVC 123 | Decline: `4000 0000 0000 0002`

### Razorpay
1. razorpay.com pe account banao, dashboard me **Test Mode** ON
2. Settings -> API Keys -> Generate Test Key: `Key Id` aur `Key Secret`
3. `.env`: `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`
4. Test UPI: `success@razorpay` (fail ke liye `failure@razorpay`) | Test card: `4386 2894 0766 0153`, koi bhi future date, koi bhi CVV, OTP page pe Success dabao

### PayPal (Sandbox)
1. developer.paypal.com pe login (normal PayPal account se chalega)
2. Apps & Credentials -> **Sandbox** -> Create App: `Client ID` aur `Secret`
3. `.env`: `PAYPAL_CLIENT_ID`, `PAYPAL_CLIENT_SECRET`, `PAYPAL_MODE=sandbox`
4. Testing -> Sandbox accounts me ek **Personal (buyer)** account hota hai. Checkout pe PayPal popup me uski email/password se login karo
5. PayPal India me INR nahi leta, isliye amount USD me convert hota hai (`USD_RATE` fixed demo rate). Real project me live exchange-rate API lagti hai.

> `.env` badalne ke baad backend restart karo.

## Webhook (optional)
- **Stripe:** Stripe CLI: `stripe listen --forward-to localhost:5000/api/webhook`, jo `whsec_...` mile use `STRIPE_WEBHOOK_SECRET` me daalo.
- **Razorpay:** dashboard -> Webhooks -> URL `/api/webhook/razorpay` (public URL chahiye, local me ngrok), event `payment.captured`.
- **PayPal:** is project me webhook nahi, server khud order **capture** karta hai, to status wahi confirm ho jata hai.

Bina webhook ke bhi sab chalta hai, kyunki success hone par `/verify-payment` chalta hai.

## Payment flow (viva ke liye)
Common: Checkout -> `POST /checkout` (order, price DB se) -> user gateway chunta hai -> `POST /create-payment`.

| Step | Stripe | Razorpay | PayPal |
|---|---|---|---|
| Backend banata hai | PaymentIntent | Order (INR) | Order (USD) |
| Frontend dikhata hai | Stripe Elements form | Checkout.js popup | PayPal buttons |
| Confirm kaise | Webhook + PaymentIntent status | HMAC signature check | Server par capture |
| Refund | `refunds.create` | `payments.refund` | captures refund API |

Teeno ka status ek hi `applyStatus()` function se DB me update hota hai, isliye order/payment/email ka logic ek jagah hai.

## API list
| Method | URL | Kaam |
|---|---|---|
| POST | /api/register, /api/login | Auth |
| GET | /api/products | Products |
| GET | /api/gateways | Kaun se gateway configured hain |
| POST | /api/checkout | Order banao |
| POST | /api/create-payment | Gateway payment banao `{orderId, gateway}` |
| POST | /api/verify-payment | Payment verify / capture |
| POST | /api/payment-failed | Failure record |
| GET | /api/payment-history | User ke payments |
| GET | /api/orders, /api/orders/:id | Order history, invoice data |
| POST | /api/orders/:id/refund-request | Refund request |
| GET | /api/admin/payments | Admin: saare payments |
| POST | /api/admin/refund/:paymentId | Admin: refund |
| POST | /api/webhook, /api/webhook/razorpay | Webhooks |

## Database
- **User**: name, email, phone, password (hash), role
- **Product**: productName, description, price, icon
- **Order**: userId, items, totalAmount, paymentStatus, orderStatus, createdAt
- **Payment**: orderId, gateway, gatewayOrderId, gatewayPaymentId, amount, chargedAmount, currency, status, paymentMethod

Status: Pending, Processing, Success, Failed, Cancelled, Refunded

## Security
- Secret keys sirf backend `.env` me (`.env` git me push mat karna)
- Card details server pe kabhi nahi aati
- Amount backend DB se calculate hota hai
- JWT login, admin routes pe role check
- Stripe webhook signature, Razorpay HMAC signature, PayPal server-side capture
- Stripe me idempotency key, har gateway me duplicate payment se protection

## Viva questions
1. Payment gateway kya hai aur kyun chahiye?
2. Amount frontend se kyun nahi lete? (user badal sakta hai, isliye DB se)
3. Webhook kyun chahiye jab verify-payment hai? (user tab band kar de tab bhi status update ho)
4. Razorpay signature kaise verify hota hai? (HMAC SHA256 of `order_id|payment_id` with secret)
5. PayPal me USD kyun? (India account INR payment nahi leta)
6. Teeno me se India ke liye kaunsa? (Razorpay: UPI + open sign-up; Stripe invite-only; PayPal sirf international)

## Common problems
| Problem | Solution |
|---|---|
| `MongoDB connection failed` | MongoDB service start karo |
| Gateway button me "Keys not set" | Backend `.env` me keys daalo, backend restart |
| `fetch is not defined` | Node 18+ install karo |
| Stripe form load nahi hota | `STRIPE_PUBLISHABLE_KEY` check karo |
| Razorpay "Authentication failed" | Test Mode ke keys use karo, secret me space na ho |
| PayPal login fail | Sandbox keys aur `PAYPAL_MODE=sandbox` check karo |
| CORS error | `CLIENT_URL=http://localhost:5173` |
