import { useEffect, useState } from 'react';
import { useNavigate, Navigate } from 'react-router-dom';
import { api, imageSrc } from '../api';
import { useApp } from '../context/AppContext';

const NO_IMAGE = "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='400' height='300'><rect width='100%' height='100%' fill='%23e4e7ec'/><text x='50%' y='50%' fill='%23888' font-size='22' text-anchor='middle' dominant-baseline='middle'>No image</text></svg>";

function Stars({ rating }) {
  const pct = Math.max(0, Math.min(5, rating)) / 5 * 100;
  return <span className="stars" style={{ '--pct': pct + '%' }}>★★★★★</span>;
}

export default function Products() {
  const [products, setProducts] = useState([]);
  const [error, setError] = useState('');
  const [added, setAdded] = useState('');
  const { user, addToCart } = useApp();
  const navigate = useNavigate();

  useEffect(() => {
    api('/products').then(setProducts).catch(err => setError(err.message));
  }, []);

  function handleAdd(p) {
    if (!user) return navigate('/login');
    addToCart(p);
    setAdded(p.productName + ' cart me add ho gaya');
    setTimeout(() => setAdded(''), 1500);
  }

  if (user && user.role === 'admin') return <Navigate to="/admin" />;

  return (
    <>
      <h3 className="mb-3">Products</h3>
      {error && <div className="alert alert-danger">{error}</div>}
      {added && <div className="alert alert-success py-2">{added}</div>}
      <div className="row">
        {products.map(p => (
          <div className="col-12 col-sm-6 col-lg-4 mb-4" key={p._id}>
            <div className="card product-card h-100">
              <img
                src={imageSrc(p.image) || NO_IMAGE}
                alt={p.productName}
                className="product-img"
                onError={e => { e.target.onerror = null; e.target.src = NO_IMAGE; }}
              />
              <div className="card-body d-flex flex-column">
                <h5 className="mb-1">{p.productName}</h5>

                <div className="mb-2 d-flex align-items-center">
                  <Stars rating={p.rating || 0} />
                  {p.reviews > 0 ? (
                    <span className="ms-2 small text-muted">{p.rating.toFixed(1)} ({p.reviews} reviews)</span>
                  ) : (
                    <span className="ms-2 small text-muted">No reviews yet</span>
                  )}
                </div>

                <p className="text-muted small flex-grow-1">{p.description}</p>

                <div className="d-flex justify-content-between align-items-center mt-2">
                  <span className="fs-4 fw-bold">₹{p.price}</span>
                  <button className="btn btn-primary" onClick={() => handleAdd(p)}>Add to cart</button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>
    </>
  );
}