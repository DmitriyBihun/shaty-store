import { useCart } from '../context/CartContext'
import { useProducts } from '../context/ProductsContext'
import { effectivePrice } from './utils'

// Сверяет корзину с актуальными товарами: цена, доступность, размер.
export function useCartLines() {
  const { items } = useCart()
  const { findProduct, loading } = useProducts()

  const lines = items.map((i) => {
    const product = findProduct(i.product_id)
    const available = !!product && product.is_active && product.sizes.includes(i.size)
    const price = product ? effectivePrice(product) : 0
    return { ...i, product, available, price, sum: price * i.qty }
  })
  const valid = lines.filter((l) => l.available)
  const total = valid.reduce((s, l) => s + l.sum, 0)
  return { lines, valid, total, loading, hasUnavailable: lines.length !== valid.length }
}
