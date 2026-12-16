import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { api } from '../api';
import { useApp } from '../context/AppContext';

export default function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const { login } = useApp();
  const navigate = useNavigate();

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      const data = await api('/login', 'POST', { email, password });
      login(data);
      navigate('/');
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <div className="row justify-content-center">
      <div className="col-md-5">
        <div className="card p-4">
          <h4 className="mb-3">Login</h4>
          {error && <div className="alert alert-danger">{error}</div>}
          <form onSubmit={handleSubmit}>
            <input className="form-control mb-3" type="email" placeholder="Email"
              value={email} onChange={e => setEmail(e.target.value)} required />
            <input className="form-control mb-3" type="password" placeholder="Password"
              value={password} onChange={e => setPassword(e.target.value)} required />
            <button className="btn btn-primary w-100">Login</button>
          </form>
          <p className="mt-3 mb-0">Account nahi hai? <Link to="/register">Register karo</Link></p>
        </div>
      </div>
    </div>
  );
}
