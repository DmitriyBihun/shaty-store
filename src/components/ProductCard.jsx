import { Link } from 'react-router'
import Img from './Img'
import Price from './Price'

// state.fromCatalog — чтобы крошка «Каталог» на странице товара вернула на то же место
export default function ProductCard({ product }) {
  return (
    <Link className="card" to={`/product/${product.id}`} state={{ fromCatalog: true }}>
      <div className="card__media">
        <Img src={product.main_image_url} alt={product.title} className="card__img" />
        {product.discount_price != null && <span className="badge">Знижка</span>}
      </div>
      <div className="card__body">
        <span className="card__title">{product.title}</span>
        <div className="card__meta">
          <Price product={product} />
          {product.sizes?.length > 0 && (
            <span className="card__sizes" aria-label={`Розміри: ${product.sizes.join(', ')}`}>
              {product.sizes.map((s) => (
                <span key={s}>{s}</span>
              ))}
            </span>
          )}
        </div>
      </div>
    </Link>
  )
}
