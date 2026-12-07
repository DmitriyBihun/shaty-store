import Img from './Img'
import Price from './Price'

export default function ProductCard({ product, onOpen }) {
  return (
    <button className="card" onClick={onOpen}>
      <div className="card__media">
        <Img src={product.main_image_url} alt={product.title} className="card__img" />
        {product.discount_price != null && <span className="badge">Знижка</span>}
      </div>
      <div className="card__body">
        <span className="card__title">{product.title}</span>
        <Price product={product} />
      </div>
    </button>
  )
}
