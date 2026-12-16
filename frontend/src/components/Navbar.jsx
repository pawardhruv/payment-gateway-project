import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';

export default function Navbar() {
  const { user, logout, cartCount } = useApp();
  const navigate = useNavigate();
  const isAdmin = user && user.role === 'admin';

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <nav
      className={'navbar navbar-expand navbar-dark no-print ' + (isAdmin ? '' : 'bg-dark')}
      style={isAdmin ? { background: '#4c1d95' } : {}}
    >
      <div className="container">
        <Link className="navbar-brand" to={isAdmin ? '/admin' : '/'}>
          {isAdmin ? 'ShopEasy Admin' : 'ShopEasy'}
        </Link>
        <div className="navbar-nav ms-auto align-items-center">
          {isAdmin ? (
            <>
              <Link className="nav-link" to="/admin">Payments</Link>
              <Link className="nav-link" to="/admin/products">Products</Link>
            </>
          ) : (
            <>
              <Link className="nav-link" to="/">Products</Link>
              <Link className="nav-link" to="/comparison">Compare</Link>
              {user && <Link className="nav-link" to="/cart">Cart ({cartCount})</Link>}
              {user && <Link className="nav-link" to="/orders">My Orders</Link>}
            </>
          )}
          {user ? (
            <>
              <span className="text-white-50 mx-2">Hi, {user.name}{isAdmin ? ' (Admin)' : ''}</span>
              <button className="btn btn-sm btn-outline-light" onClick={handleLogout}>Logout</button>
            </>
          ) : (
            <>
              <Link className="nav-link" to="/login">Login</Link>
              <Link className="nav-link" to="/register">Register</Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}