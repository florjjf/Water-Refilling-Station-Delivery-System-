import { createContext, useContext, useState, useEffect } from 'react';

const CartContext = createContext(null);
const CART_KEY = 'aguavita_cart_v1';

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      const saved = localStorage.getItem(CART_KEY);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(CART_KEY, JSON.stringify(items));
    } catch {
      // Ignore storage quota errors
    }
  }, [items]);

  const addToCart = (store, product, qty = 1) => {
    setItems((prev) => {
      const key = `${store.store_id}__${product.gallon_type}`;
      const existing = prev.find((i) => i.key === key);
      if (existing) {
        return prev.map((i) => (i.key === key ? { ...i, quantity: i.quantity + qty } : i));
      }
      return [
        ...prev,
        {
          key,
          store_id: store.store_id,
          store_name: store.name,
          gallon_id: product.gallon_id || null,
          gallon_type: product.gallon_type,
          unit_price: Number(product.price || 30),
          quantity: qty,
        },
      ];
    });
  };

  const updateQty = (key, quantity) => {
    const q = Number(quantity);
    if (q <= 0) {
      setItems((prev) => prev.filter((i) => i.key !== key));
      return;
    }
    setItems((prev) => prev.map((i) => (i.key === key ? { ...i, quantity: q } : i)));
  };

  const removeItem = (key) => setItems((prev) => prev.filter((i) => i.key !== key));
  const clearCart = () => setItems([]);

  const totalItems = items.reduce((s, i) => s + Number(i.quantity || 0), 0);
  const totalAmount = items.reduce((s, i) => s + Number(i.unit_price || 0) * Number(i.quantity || 0), 0);

  return (
    <CartContext.Provider value={{ items, addToCart, updateQty, removeItem, clearCart, totalItems, totalAmount }}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
