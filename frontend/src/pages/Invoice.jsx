import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../api';

export default function Invoice() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api('/orders/' + id).then(setData).catch(err => setError(err.message));
  }, [id]);

  if (error) return <div className="alert alert-danger">{error}</div>;
  if (!data) return <p>Loading invoice...</p>;

  const { order, payment, user } = data;

  return (
    <>
      <div className="text-center mb-3 no-print">
        <button className="btn btn-primary" onClick={() => window.print()}>Download / Print Invoice</button>
      </div>

      <div className="invoice-box">
        <div className="d-flex justify-content-between">
          <div>
            <h4>INVOICE</h4>
            <div className="text-muted">ShopEasy</div>
          </div>
          <div className="text-end">
            <div>Invoice #: {order._id.slice(-8)}</div>
            <div>Date: {new Date(order.createdAt).toLocaleDateString()}</div>
          </div>
        </div>
        <hr />
        <p className="mb-1"><b>Billed to:</b> {user.name}</p>
        <p className="mb-3">{user.email}</p>

        <table className="table">
          <thead><tr><th>Item</th><th>Price</th><th>Qty</th><th className="text-end">Amount</th></tr></thead>
          <tbody>
            {order.items.map((i, idx) => (
              <tr key={idx}>
                <td>{i.name}</td>
                <td>₹{i.price}</td>
                <td>{i.qty}</td>
                <td className="text-end">₹{i.price * i.qty}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <h5 className="text-end">Total: ₹{order.totalAmount}</h5>
        <hr />
        <div className="small text-muted">
          <div>Payment status: {order.paymentStatus}</div>
          {payment && <div>Gateway: {payment.gateway} ({payment.paymentMethod || '-'})</div>}
          {payment && payment.currency === 'USD' && <div>Charged: ${payment.chargedAmount} USD</div>}
          {payment && <div>Transaction ID: {payment.gatewayPaymentId || payment.gatewayOrderId}</div>}
        </div>
      </div>
    </>
  );
}
