const rows = [
  ['Best for', 'Global products, SaaS, subscriptions', 'Indian shops: UPI, cards, netbanking', 'Customers paying from other countries'],
  ['Fees in India', '2% Indian cards, 3% foreign cards', 'About 2% on most Indian methods, 3% international', '4.4% + fixed fee, plus about 4% currency markup'],
  ['Payment methods', 'Cards, wallets, local methods by country', 'UPI, cards, netbanking, wallets, EMI', 'PayPal balance, linked cards and banks'],
  ['Availability for Indian merchants', 'New accounts are invite-only', 'Open sign-up', 'International payments only'],
  ['Checkout in this project', 'Stripe Elements form on our page', 'Razorpay popup (Checkout.js)', 'PayPal smart buttons'],
  ['How we confirm payment', 'Webhook signature + PaymentIntent status', 'HMAC signature of order id and payment id', 'Server captures the order'],
  ['Refund call', 'refunds.create', 'payments.refund', 'captures/refund API'],
  ['Test setup', 'Test keys + test cards', 'Test keys + test UPI / cards', 'Sandbox business and buyer accounts']
];

export default function Comparison() {
  return (
    <>
      <h3 className="mb-3">Stripe vs Razorpay vs PayPal</h3>
      <div className="table-responsive">
        <table className="table table-bordered bg-white align-middle">
          <thead>
            <tr>
              <th></th>
              <th style={{ background: '#635bff', color: '#fff' }}>Stripe</th>
              <th style={{ background: '#1b6ef3', color: '#fff' }}>Razorpay</th>
              <th style={{ background: '#f2a900' }}>PayPal</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(r => (
              <tr key={r[0]}>
                <th>{r[0]}</th>
                <td>{r[1]}</td>
                <td>{r[2]}</td>
                <td>{r[3]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="text-muted small">
        Fees par 18% GST alag se lagta hai. Fees badalti rehti hain, isliye use karne se pehle
        official pricing page check karo.
      </p>
    </>
  );
}
