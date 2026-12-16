import { createContext, useContext, useState, useEffect } from 'react';

const AppContext = createContext();
export const useApp = () => useContext(AppContext);

export function AppProvider({ children }) {
  const [user, setUser] = useState(JSON.parse(localStorage.getItem('user') || 'null'));
  const [cart, setCart] = useState(JSON.parse(localStorage.getItem('cart') || '[]'));

  useEffect(() => {
    localStorage.setItem('cart', JSON.stringify(cart));
  }, [cart]);

  function login(data) {
    localStorage.setItem('token', data.token);
    localStorage.setItem('user', JSON.stringify(data.user));
    setUser(data.user);
  }

  function logout() {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    setUser(null);
    setCart([]);
  }

  function addToCart(product) {
    const found = cart.find(i => i._id === product._id);
    if (found) {
      setCart(cart.map(i => (i._id === product._id ? { ...i, qty: i.qty + 1 } : i)));
    } else {
      setCart([...cart, { ...product, qty: 1 }]);
    }
  }

  function changeQty(id, qty) {
    if (qty < 1) return;
    setCart(cart.map(i => (i._id === id ? { ...i, qty } : i)));
  }

  function removeItem(id) {
    setCart(cart.filter(i => i._id !== id));
  }

  function clearCart() {
    setCart([]);
  }

  const cartTotal = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  const cartCount = cart.reduce((sum, i) => sum + i.qty, 0);

  return (
    <AppContext.Provider
      value={{ user, login, logout, cart, addToCart, changeQty, removeItem, clearCart, cartTotal, cartCount }}
    >
      {children}
    </AppContext.Provider>
  );
}
