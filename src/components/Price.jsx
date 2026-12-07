import { formatPrice } from '../lib/utils'

export default function Price({ product, large = false }) {
  const hasDiscount = product.discount_price != null
  return (
    <span className={`price ${large ? 'price--lg' : ''}`}>
      {hasDiscount ? (
        <>
          <span className="price__now price__now--sale">{formatPrice(product.discount_price)}</span>
          <s className="price__old">{formatPrice(product.price)}</s>
        </>
      ) : (
        <span className="price__now">{formatPrice(product.price)}</span>
      )}
    </span>
  )
}
