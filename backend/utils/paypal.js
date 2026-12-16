
function baseUrl() {
  return process.env.PAYPAL_MODE === 'live'
    ? 'https://api-m.paypal.com'
    : 'https://api-m.sandbox.paypal.com';
}

async function getToken() {
  const auth = Buffer.from(
    process.env.PAYPAL_CLIENT_ID + ':' + process.env.PAYPAL_CLIENT_SECRET
  ).toString('base64');

  const res = await fetch(baseUrl() + '/v1/oauth2/token', {
    method: 'POST',
    headers: { Authorization: 'Basic ' + auth, 'Content-Type': 'application/x-www-form-urlencoded' },
    body: 'grant_type=client_credentials'
  });
  const data = await res.json();
  if (!res.ok) throw new Error('PayPal login failed: ' + (data.error_description || res.status));
  return data.access_token;
}

async function call(path, body) {
  const token = await getToken();
  const res = await fetch(baseUrl() + path, {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify(body || {})
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error('PayPal error: ' + (data.message || res.status));
  return data;
}

exports.createOrder = (usdAmount, reference) =>
  call('/v2/checkout/orders', {
    intent: 'CAPTURE',
    purchase_units: [{ reference_id: reference, amount: { currency_code: 'USD', value: usdAmount } }]
  });

exports.captureOrder = (paypalOrderId) => call('/v2/checkout/orders/' + paypalOrderId + '/capture');

exports.refundCapture = (captureId) => call('/v2/payments/captures/' + captureId + '/refund');
