import { useCart } from '../context/CartContext'
import { useProducts } from '../context/ProductsContext'
import { effectivePrice } from './utils'

// Сверяет корзину с актуальными товарами: цена, доступность, размер.
export function useCartLines() {
  const { items } = useCart()
  const { products, loading } = useProducts()

  const lines = items.map((i) => {
    const product = products.find((p) => p.id === i.product_id)
    const available = !!product && product.is_active && product.sizes.includes(i.size)
    const price = product ? effectivePrice(product) : 0
    return { ...i, product, available, price, sum: price * i.qty }
  })
  const valid = lines.filter((l) => l.available)
  const total = valid.reduce((s, l) => s + l.sum, 0)
  return { lines, valid, total, loading, hasUnavailable: lines.length !== valid.length }
}
