import { createContext, useContext, useEffect, useMemo, useState } from 'react'

const KEY = 'shaty-cart-v1'
const CartContext = createContext(null)

// Позиция корзины = товар + размер: { product_id, size, qty }
function load() {
  try {
    const v = JSON.parse(localStorage.getItem(KEY))
    return Array.isArray(v) ? v : []
  } catch {
    return []
  }
}

export function CartProvider({ children }) {
  const [items, setItems] = useState(load)

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(items))
  }, [items])

  const api = useMemo(() => {
    const same = (a, id, size) => a.product_id === id && a.size === size
    return {
      items,
      count: items.reduce((s, i) => s + i.qty, 0),
      add: (product_id, size, qty = 1) =>
        setItems((prev) =>
          prev.some((i) => same(i, product_id, size))
            ? prev.map((i) => (same(i, product_id, size) ? { ...i, qty: i.qty + qty } : i))
            : [...prev, { product_id, size, qty }],
        ),
      setQty: (product_id, size, qty) =>
        setItems((prev) => prev.map((i) => (same(i, product_id, size) ? { ...i, qty: Math.max(1, qty) } : i))),
      remove: (product_id, size) => setItems((prev) => prev.filter((i) => !same(i, product_id, size))),
      clear: () => setItems([]),
    }
  }, [items])

  return <CartContext.Provider value={api}>{children}</CartContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useCart = () => useContext(CartContext)
