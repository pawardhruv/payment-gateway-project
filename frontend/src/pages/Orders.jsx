import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api';

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [msg, setMsg] = useState('');

  function load() {
    api('/orders').then(setOrders).catch(err => setMsg(err.message));
  }

  useEffect(load, []);

  async function requestRefund(id) {
    if (!window.confirm('Refund request bhejni hai?')) return;
    try {
      const data = await api('/orders/' + id + '/refund-request', 'POST');
      setMsg(data.message);
      load();
    } catch (err) {
      setMsg(err.message);
    }
  }

  return (
    <>
      <h3 className="mb-3">My Orders</h3>
      {msg && <div className="alert alert-info py-2">{msg}</div>}
      {orders.length === 0 && <p>Abhi koi order nahi hai.</p>}
      {orders.length > 0 && (
        <div className="table-responsive">
          <table className="table bg-white align-middle">
            <thead>
              <tr><th>Date</th><th>Items</th><th>Total</th><th>Payment</th><th>Actions</th></tr>
            </thead>
            <tbody>
              {orders.map(o => (
                <tr key={o._id}>
                  <td>{new Date(o.createdAt).toLocaleDateString()}</td>
                  <td>{o.items.map(i => i.name + ' x' + i.qty).join(', ')}</td>
                  <td>₹{o.totalAmount}</td>
                  <td><span className={'status status-' + o.paymentStatus}>{o.paymentStatus}</span></td>
                  <td>
                    {o.paymentStatus === 'Success' && (
                      <>
                        <Link to={'/invoice/' + o._id} className="btn btn-sm btn-outline-primary me-1">Invoice</Link>
                        {o.refundRequested ? (
                          <span className="text-muted small">Refund requested</span>
                        ) : (
                          <button className="btn btn-sm btn-outline-danger" onClick={() => requestRefund(o._id)}>Request refund</button>
                        )}
                      </>
                    )}
                    {(o.paymentStatus === 'Pending' || o.paymentStatus === 'Failed') && (
                      <Link to={'/checkout?orderId=' + o._id} className="btn btn-sm btn-warning">Pay now</Link>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
