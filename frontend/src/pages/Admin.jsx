import { useEffect, useState } from 'react';
import { api } from '../api';
import { useApp } from '../context/AppContext';

export default function Admin() {
  const { user } = useApp();
  const [payments, setPayments] = useState([]);
  const [msg, setMsg] = useState('');

  function load() {
    api('/admin/payments').then(setPayments).catch(err => setMsg(err.message));
  }

  useEffect(() => {
    if (user.role === 'admin') load();
  }, []);

  if (user.role !== 'admin') {
    return <div className="alert alert-warning">Ye page sirf admin ke liye hai.</div>;
  }

  async function refund(id) {
    if (!window.confirm('Is payment ka refund karna hai?')) return;
    try {
      await api('/admin/refund/' + id, 'POST');
      setMsg('Refund successful');
      load();
    } catch (err) {
      setMsg(err.message);
    }
  }

  // Simple report numbers
  const success = payments.filter(p => p.status === 'Success');
  const failed = payments.filter(p => p.status === 'Failed');
  const refunded = payments.filter(p => p.status === 'Refunded');
  const revenue = success.reduce((sum, p) => sum + p.amount, 0);

  // Gateway wise report
  const byGateway = ['stripe', 'razorpay', 'paypal', 'demo'].map(g => {
    const list = success.filter(p => p.gateway === g);
    return { name: g, count: list.length, total: list.reduce((sum, p) => sum + p.amount, 0) };
  });

  return (
    <>
      <h3 className="mb-3">Admin - Payments</h3>
      {msg && <div className="alert alert-info py-2">{msg}</div>}

      <div className="row mb-4 text-center">
        <div className="col-6 col-md-3 mb-2"><div className="card p-3"><b>₹{revenue}</b><small>Total revenue</small></div></div>
        <div className="col-6 col-md-3 mb-2"><div className="card p-3"><b>{success.length}</b><small>Successful</small></div></div>
        <div className="col-6 col-md-3 mb-2"><div className="card p-3"><b>{failed.length}</b><small>Failed</small></div></div>
        <div className="col-6 col-md-3 mb-2"><div className="card p-3"><b>{refunded.length}</b><small>Refunded</small></div></div>
      </div>

      <table className="table table-sm bg-white mb-4" style={{ maxWidth: 420 }}>
        <thead><tr><th>Gateway</th><th>Successful</th><th>Revenue</th></tr></thead>
        <tbody>
          {byGateway.map(g => (
            <tr key={g.name}><td>{g.name}</td><td>{g.count}</td><td>₹{g.total}</td></tr>
          ))}
        </tbody>
      </table>

      <div className="table-responsive">
        <table className="table bg-white align-middle">
          <thead>
            <tr><th>Date</th><th>Customer</th><th>Amount</th><th>Gateway</th><th>Method</th><th>Status</th><th>Action</th></tr>
          </thead>
          <tbody>
            {payments.map(p => (
              <tr key={p._id}>
                <td>{new Date(p.createdAt).toLocaleString()}</td>
                <td>{p.orderId && p.orderId.userId ? p.orderId.userId.email : '-'}</td>
                <td>₹{p.amount}</td>
                <td>{p.gateway}</td>
                <td>{p.paymentMethod || '-'}</td>
                <td><span className={'status status-' + p.status}>{p.status}</span></td>
                <td>
                  {p.status === 'Success' && (
                    <button className="btn btn-sm btn-danger" onClick={() => refund(p._id)}>
                      Refund {p.orderId && p.orderId.refundRequested ? '(requested)' : ''}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
