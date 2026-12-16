import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api } from '../api';
import { useApp } from '../context/AppContext';

export default function PaymentSuccess() {
  const [params] = useSearchParams();
  const orderId = params.get('orderId');
  const [status, setStatus] = useState('checking');
  const { clearCart } = useApp();
  const navigate = useNavigate();

  useEffect(() => {
    // Backend se confirm karte hain ki payment sach me hui ya nahi
    api('/verify-payment', 'POST', { orderId })
      .then(data => {
        if (data.status === 'Success' || data.status === 'Processing') {
          setStatus(data.status);
          clearCart();
        } else {
          navigate('/payment-failure?orderId=' + orderId);
        }
      })
      .catch(() => navigate('/payment-failure?orderId=' + orderId));
  }, []);

  if (status === 'checking') return <p className="text-center mt-5">Payment verify ho raha hai...</p>;

  return (
    <div className="text-center mt-5">
      <div className="result-icon">✅</div>
      <h3>{status === 'Success' ? 'Payment Successful' : 'Payment Processing'}</h3>
      <p className="text-muted">Order ID: {orderId}</p>
      <p>
        {status === 'Success'
          ? 'Aapka order confirm ho gaya hai. Confirmation email bhej diya gaya hai.'
          : 'Bank se confirmation aane me thoda time lag sakta hai.'}
      </p>
      <Link to={'/invoice/' + orderId} className="btn btn-primary me-2">View Invoice</Link>
      <Link to="/orders" className="btn btn-outline-secondary">My Orders</Link>
    </div>
  );
}
