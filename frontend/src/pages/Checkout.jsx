import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { api } from '../api';

// Razorpay / PayPal ki script runtime pe load karte hain
function loadScript(src) {
  return new Promise((resolve, reject) => {
    if (document.querySelector('script[src="' + src + '"]')) return resolve();
    const s = document.createElement('script');
    s.src = src;
    s.onload = resolve;
    s.onerror = () => reject(new Error('Script load nahi hui: ' + src));
    document.body.appendChild(s);
  });
}

// ---------------- Stripe ----------------
function StripeForm({ orderId, amount }) {
  const stripe = useStripe();
  const elements = useElements();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  async function handlePay(e) {
    e.preventDefault();
    if (!stripe || !elements) return;
    setLoading(true);
    setMessage('');

    const { error } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        // 3D secure jaise redirect ke baad user yahan wapas aayega
        return_url: window.location.origin + '/payment-success?orderId=' + orderId
      },
      redirect: 'if_required'
    });

    if (error) {
      setLoading(false);
      if (error.type === 'card_error') {
        navigate('/payment-failure?orderId=' + orderId + '&reason=' + encodeURIComponent(error.message));
      } else {
        setMessage(error.message);
      }
      return;
    }
    navigate('/payment-success?orderId=' + orderId);
  }

  return (
    <form onSubmit={handlePay}>
      <p className="text-muted small">Test card: 4242 4242 4242 4242, koi bhi future date, CVC 123</p>
      <PaymentElement />
      {message && <div className="alert alert-danger mt-3">{message}</div>}
      <button className="btn btn-success w-100 mt-3" disabled={!stripe || loading}>
        {loading ? 'Processing...' : 'Pay ₹' + amount + ' with Stripe'}
      </button>
    </form>
  );
}

function StripePay({ data, orderId }) {
  // Publishable key backend se aati hai
  const stripePromise = useMemo(() => loadStripe(data.publishableKey), [data.publishableKey]);
  return (
    <Elements stripe={stripePromise} options={{ clientSecret: data.clientSecret }}>
      <StripeForm orderId={orderId} amount={data.amount} />
    </Elements>
  );
}

// ---------------- Razorpay ----------------
function RazorpayPay({ data, orderId }) {
  const navigate = useNavigate();
  const [message, setMessage] = useState('');

  async function openCheckout() {
    setMessage('');
    try {
      await loadScript('https://checkout.razorpay.com/v1/checkout.js');

      const options = {
        key: data.keyId,
        amount: data.amount * 100,
        currency: 'INR',
        name: 'ShopEasy',
        description: 'Order #' + orderId.slice(-6),
        order_id: data.razorpayOrderId,
        prefill: { name: data.name, email: data.email },
        // Payment hone ke baad ye function chalta hai
        handler: async function (response) {
          try {
            await api('/verify-payment', 'POST', { orderId, gateway: 'razorpay', ...response });
            navigate('/payment-success?orderId=' + orderId);
          } catch (err) {
            navigate('/payment-failure?orderId=' + orderId + '&reason=' + encodeURIComponent(err.message));
          }
        }
      };

      const rzp = new window.Razorpay(options);
      rzp.on('payment.failed', function (resp) {
        api('/payment-failed', 'POST', { orderId, gateway: 'razorpay' }).catch(() => {});
        setMessage(resp.error.description);
      });
      rzp.open();
    } catch (err) {
      setMessage(err.message);
    }
  }

  return (
    <div>
      <p className="text-muted small">
        Test UPI: success@razorpay | Test card: 4386 2894 0766 0153, koi bhi future date aur CVV
      </p>
      {message && <div className="alert alert-danger">{message}</div>}
      <button className="btn btn-primary w-100" onClick={openCheckout}>
        Pay ₹{data.amount} with Razorpay
      </button>
    </div>
  );
}

// ---------------- PayPal ----------------
function PayPalPay({ data, orderId }) {
  const boxRef = useRef(null);
  const navigate = useNavigate();
  const [message, setMessage] = useState('');

  useEffect(() => {
    let buttons;
    loadScript('https://www.paypal.com/sdk/js?client-id=' + data.clientId + '&currency=USD')
      .then(() => {
        buttons = window.paypal.Buttons({
         
          createOrder: () => data.paypalOrderId,
          onApprove: async () => {
            try {
              await api('/verify-payment', 'POST', {
                orderId, gateway: 'paypal', paypalOrderId: data.paypalOrderId
              });
              navigate('/payment-success?orderId=' + orderId);
            } catch (err) {
              navigate('/payment-failure?orderId=' + orderId + '&reason=' + encodeURIComponent(err.message));
            }
          },
          onCancel: () => setMessage('Payment cancel kar diya gaya'),
          onError: () => {
            api('/payment-failed', 'POST', { orderId, gateway: 'paypal' }).catch(() => {});
            setMessage('PayPal me problem aayi, dubara try karo');
          }
        });
        buttons.render(boxRef.current);
      })
      .catch(err => setMessage(err.message));

    return () => { if (buttons) buttons.close(); };
  }, [data.paypalOrderId]);

  return (
    <div>
      <p className="text-muted small">
        PayPal India rupees support nahi karta, isliye ₹{data.amount} = ${data.chargedAmount} USD charge hoga.
        Sandbox buyer account se login karo.
      </p>
      {message && <div className="alert alert-warning">{message}</div>}
      <div ref={boxRef}></div>
    </div>
  );
}

// ---------------- Demo gateway ----------------
function DemoPay({ data, orderId }) {
  const navigate = useNavigate();
  const [card, setCard] = useState('');
  const [expiry, setExpiry] = useState('12/30');
  const [cvc, setCvc] = useState('123');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(false);

  async function handlePay(e) {
    e.preventDefault();
    const digits = card.replace(/\s/g, '');
    if (!/^\d{16}$/.test(digits)) return setMessage('16 digit ka card number daalo');
    setMessage('');
    setLoading(true);
    try {
      await api('/verify-payment', 'POST', {
        orderId, gateway: 'demo', demoOrderId: data.demoOrderId, cardNumber: digits
      });
      navigate('/payment-success?orderId=' + orderId);
    } catch (err) {
      navigate('/payment-failure?orderId=' + orderId + '&reason=' + encodeURIComponent(err.message));
    }
  }

  return (
    <form onSubmit={handlePay}>
      <div className="alert alert-secondary py-2 small">
        Ye practice gateway hai, asli paisa nahi katega.<br />
        Success: <b>4242 4242 4242 4242</b> | Declined: <b>4000 0000 0000 0002</b> | Low balance: <b>4000 0000 0000 9995</b>
      </div>
      <input className="form-control mb-2" placeholder="Card number" value={card}
        onChange={e => setCard(e.target.value)} maxLength={19} />
      <div className="row g-2 mb-2">
        <div className="col-6"><input className="form-control" placeholder="MM/YY" value={expiry} onChange={e => setExpiry(e.target.value)} /></div>
        <div className="col-6"><input className="form-control" placeholder="CVC" value={cvc} onChange={e => setCvc(e.target.value)} maxLength={4} /></div>
      </div>
      {message && <div className="alert alert-danger py-2">{message}</div>}
      <button className="btn btn-success w-100" disabled={loading}>
        {loading ? 'Processing...' : 'Pay ₹' + data.amount + ' (Demo)'}
      </button>
    </form>
  );
}

// ---------------- Checkout page ----------------
const GATEWAYS = [
  { id: 'stripe', name: 'Stripe', note: 'Cards and wallets' },
  { id: 'razorpay', name: 'Razorpay', note: 'UPI, cards, netbanking' },
  { id: 'paypal', name: 'PayPal', note: 'PayPal account (USD)' },
  { id: 'demo', name: 'Demo', note: 'No account needed' }
];

export default function Checkout() {
  const [params] = useSearchParams();
  const [orderId, setOrderId] = useState('');
  const [order, setOrder] = useState(null);
  const [enabled, setEnabled] = useState({});
  const [gateway, setGateway] = useState('');
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    async function start() {
      try {
        setEnabled(await api('/gateways'));

        let id = params.get('orderId');
        if (!id) {
          const saved = JSON.parse(localStorage.getItem('cart') || '[]');
          const items = saved.map(i => ({ productId: i._id, qty: i.qty }));
          const created = await api('/checkout', 'POST', { items });
          id = created.orderId;
        }
        setOrderId(id);
        const info = await api('/orders/' + id);
        setOrder(info.order);
      } catch (err) {
        setError(err.message);
      }
    }
    start();
  }, []);

  async function chooseGateway(g) {
    setGateway(g);
    setData(null);
    setError('');
    try {
      setData(await api('/create-payment', 'POST', { orderId, gateway: g }));
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="row">
      <div className="col-md-5 mb-3">
        <div className="card p-3">
          <h5>Order Summary</h5>
          {!order && !error && <p>Loading...</p>}
          {order && order.items.map((i, idx) => (
            <div key={idx} className="d-flex justify-content-between">
              <span>{i.name} x {i.qty}</span>
              <span>₹{i.price * i.qty}</span>
            </div>
          ))}
          {order && (
            <>
              <hr />
              <b>Total: ₹{order.totalAmount}</b>
            </>
          )}
        </div>
      </div>

      <div className="col-md-7">
        <div className="card p-3">
          <h5>Choose payment gateway</h5>
          <div className="row g-2 mb-3">
            {GATEWAYS.map(g => (
              <div className="col-6 col-md-3" key={g.id}>
                <button
                  className={'btn w-100 h-100 text-start ' + (gateway === g.id ? 'btn-dark' : 'btn-outline-dark')}
                  disabled={!orderId || !enabled[g.id]}
                  onClick={() => chooseGateway(g.id)}
                >
                  <b>{g.name}</b>
                  <div className="small">{enabled[g.id] ? g.note : 'Keys not set'}</div>
                </button>
              </div>
            ))}
          </div>

          {error && <div className="alert alert-danger">{error}</div>}
          {gateway && !data && !error && <p>Loading payment...</p>}

          {data && data.gateway === 'stripe' && <StripePay key={data.clientSecret} data={data} orderId={orderId} />}
          {data && data.gateway === 'razorpay' && <RazorpayPay key={data.razorpayOrderId} data={data} orderId={orderId} />}
          {data && data.gateway === 'demo' && <DemoPay key={data.demoOrderId} data={data} orderId={orderId} />}
          {data && data.gateway === 'paypal' && <PayPalPay key={data.paypalOrderId} data={data} orderId={orderId} />}
        </div>
      </div>
    </div>
  );
}
