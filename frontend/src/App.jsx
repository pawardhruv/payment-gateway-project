import { Routes, Route, Navigate } from 'react-router-dom';
import { useApp } from './context/AppContext';
import Navbar from './components/Navbar';
import Login from './pages/Login';
import Register from './pages/Register';
import Products from './pages/Products';
import Cart from './pages/Cart';
import Checkout from './pages/Checkout';
import PaymentSuccess from './pages/PaymentSuccess';
import PaymentFailure from './pages/PaymentFailure';
import Orders from './pages/Orders';
import Invoice from './pages/Invoice';
import Admin from './pages/Admin';
import AdminProducts from './pages/AdminProducts';
import Comparison from './pages/Comparison';

function Private({ children }) {
  const { user } = useApp();
  return user ? children : <Navigate to="/login" />;
}

export default function App() {
  return (
    <>
      <Navbar />
      <div className="container py-4">
        <Routes>
          <Route path="/" element={<Products />} />
          <Route path="/comparison" element={<Comparison />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route path="/cart" element={<Private><Cart /></Private>} />
          <Route path="/checkout" element={<Private><Checkout /></Private>} />
          <Route path="/payment-success" element={<Private><PaymentSuccess /></Private>} />
          <Route path="/payment-failure" element={<Private><PaymentFailure /></Private>} />
          <Route path="/orders" element={<Private><Orders /></Private>} />
          <Route path="/invoice/:id" element={<Private><Invoice /></Private>} />
          <Route path="/admin" element={<Private><Admin /></Private>} />
          <Route path="/admin/products" element={<Private><AdminProducts /></Private>} />
        </Routes>
      </div>
    </>
  );
}