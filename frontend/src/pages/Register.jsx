import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { api } from '../api';
import { useApp } from '../context/AppContext';

export default function Register() {
  const [form, setForm] = useState({ name: '', email: '', phone: '', password: '' });
  const [error, setError] = useState('');
  const { login } = useApp();
  const navigate = useNavigate();

  function handleChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function handleSubmit(e) {
    e.preventDefault();
    try {
      const data = await api('/register', 'POST', form);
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
          <h4 className="mb-3">Register</h4>
          {error && <div className="alert alert-danger">{error}</div>}
          <form onSubmit={handleSubmit}>
            <input className="form-control mb-3" name="name" placeholder="Full name"
              value={form.name} onChange={handleChange} required />
            <input className="form-control mb-3" name="email" type="email" placeholder="Email"
              value={form.email} onChange={handleChange} required />
            <input className="form-control mb-3" name="phone" placeholder="Phone"
              value={form.phone} onChange={handleChange} />
            <input className="form-control mb-3" name="password" type="password" placeholder="Password"
              value={form.password} onChange={handleChange} required />
            <button className="btn btn-primary w-100">Create account</button>
          </form>
          <p className="mt-3 mb-0">Already account hai? <Link to="/login">Login</Link></p>
        </div>
      </div>
    </div>
  );
}
