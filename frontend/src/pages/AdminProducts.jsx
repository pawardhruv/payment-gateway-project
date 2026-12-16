import { useEffect, useState } from 'react';
import { api, imageSrc } from '../api';
import { useApp } from '../context/AppContext';

export default function AdminProducts() {
  const { user } = useApp();
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState({ productName: '', description: '', price: '' });
  const [imageData, setImageData] = useState('');
  const [fileKey, setFileKey] = useState(0);   // file input ko reset karne ke liye
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  function load() {
    api('/products').then(setProducts).catch(err => setError(err.message));
  }

  useEffect(load, []);

  if (user.role !== 'admin') {
    return <div className="alert alert-warning">Ye page sirf admin ke liye hai.</div>;
  }

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  function handleFile(e) {
    const file = e.target.files[0];
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      setError('Sirf JPG, PNG ya WEBP image chalegi');
      e.target.value = '';
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError('Image 2 MB se choti honi chahiye');
      e.target.value = '';
      return;
    }

    setError('');
    const reader = new FileReader();
    reader.onload = () => setImageData(reader.result);   // base64 data URL
    reader.readAsDataURL(file);
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setMsg('');
    setSaving(true);
    try {
      await api('/admin/products', 'POST', {
        productName: form.productName,
        description: form.description,
        price: Number(form.price),
        imageData
      });
      setMsg('Product add ho gaya');
      setForm({ productName: '', description: '', price: '' });
      setImageData('');
      setFileKey(fileKey + 1);
      load();
    } catch (err) {
      setError(err.message);
    }
    setSaving(false);
  }

  async function handleDelete(p) {
    if (!window.confirm(p.productName + ' delete karna hai?')) return;
    try {
      await api('/admin/products/' + p._id, 'DELETE');
      setMsg('Product delete ho gaya');
      load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <>
      <h3 className="mb-3">Admin - Products</h3>
      {msg && <div className="alert alert-success py-2">{msg}</div>}
      {error && <div className="alert alert-danger py-2">{error}</div>}

      <div className="row">
        <div className="col-md-4 mb-4">
          <div className="card p-3">
            <h5>Add new product</h5>
            <form onSubmit={handleSubmit}>
              <input className="form-control mb-2" name="productName" placeholder="Product name"
                value={form.productName} onChange={handleChange} required />
              <textarea className="form-control mb-2" name="description" placeholder="Description" rows="2"
                value={form.description} onChange={handleChange} />
              <input className="form-control mb-2" name="price" type="number" min="1" step="1" placeholder="Price (₹)"
                value={form.price} onChange={handleChange} required />

              <label className="form-label small text-muted mb-1">Image (JPG, PNG, WEBP, max 2 MB)</label>
              <input key={fileKey} className="form-control mb-2" type="file"
                accept="image/png, image/jpeg, image/webp" onChange={handleFile} />

              {imageData && (
                <div className="mb-2" style={{ width: 160 }}>
                  <img src={imageData} alt="preview" className="product-img" style={{ borderRadius: 6 }} />
                </div>
              )}

              <button className="btn btn-primary w-100" disabled={saving}>
                {saving ? 'Saving...' : 'Add product'}
              </button>
            </form>
          </div>
        </div>

        <div className="col-md-8">
          <div className="table-responsive">
            <table className="table bg-white align-middle">
              <thead>
                <tr><th>Image</th><th>Name</th><th>Price</th><th></th></tr>
              </thead>
              <tbody>
                {products.map(p => (
                  <tr key={p._id}>
                    <td>
                      {p.image
                        ? <img src={imageSrc(p.image)} alt={p.productName} className="cart-img" />
                        : <span className="text-muted small">No image</span>}
                    </td>
                    <td>{p.productName}</td>
                    <td>₹{p.price}</td>
                    <td><button className="btn btn-sm btn-danger" onClick={() => handleDelete(p)}>Delete</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </>
  );
}