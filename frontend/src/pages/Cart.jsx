import { Link, useNavigate } from 'react-router-dom';
import { useApp } from '../context/AppContext';
import { imageSrc } from '../api';

export default function Cart() {
  const { cart, changeQty, removeItem, cartTotal } = useApp();
  const navigate = useNavigate();

  if (cart.length === 0) {
    return (
      <div className="text-center mt-5">
        <h5>Aapka cart khali hai</h5>
        <Link to="/" className="btn btn-primary mt-2">Products dekho</Link>
      </div>
    );
  }

  return (
    <>
      <h3 className="mb-3">Your Cart</h3>
      <table className="table bg-white">
        <thead>
          <tr><th>Product</th><th>Price</th><th>Qty</th><th>Subtotal</th><th></th></tr>
        </thead>
        <tbody>
          {cart.map(item => (
            <tr key={item._id}>
              <td>
                {item.image && <img src={imageSrc(item.image)} alt={item.productName} className="cart-img" />}
                {item.productName}
              </td>
              <td>₹{item.price}</td>
              <td>
                <button className="btn btn-sm btn-outline-secondary" onClick={() => changeQty(item._id, item.qty - 1)}>-</button>
                <span className="mx-2">{item.qty}</span>
                <button className="btn btn-sm btn-outline-secondary" onClick={() => changeQty(item._id, item.qty + 1)}>+</button>
              </td>
              <td>₹{item.price * item.qty}</td>
              <td><button className="btn btn-sm btn-danger" onClick={() => removeItem(item._id)}>Remove</button></td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="d-flex justify-content-between align-items-center">
        <h5>Total: ₹{cartTotal}</h5>
        <button className="btn btn-success" onClick={() => navigate('/checkout')}>Proceed to checkout</button>
      </div>
    </>
  );
}