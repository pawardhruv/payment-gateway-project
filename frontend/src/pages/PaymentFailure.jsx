import { Link, useSearchParams } from 'react-router-dom';

export default function PaymentFailure() {
  const [params] = useSearchParams();
  const orderId = params.get('orderId');
  const reason = params.get('reason');

  return (
    <div className="text-center mt-5">
      <div className="result-icon">❌</div>
      <h3>Payment Failed</h3>
      {reason && <p className="text-danger">{reason}</p>}
      <p className="text-muted">Aapke account se paisa nahi kata. Dubara try kar sakte ho.</p>
      {orderId && (
        <Link to={'/checkout?orderId=' + orderId} className="btn btn-primary me-2">Try again</Link>
      )}
      <Link to="/cart" className="btn btn-outline-secondary">Back to cart</Link>
    </div>
  );
}
