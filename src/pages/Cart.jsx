import { Link, useNavigate } from 'react-router'
import { useCart } from '../context/CartContext'
import { useCartLines } from '../lib/useCartLines'
import { formatPrice } from '../lib/utils'
import Img from '../components/Img'

export default function Cart() {
  const { setQty, remove } = useCart()
  const { lines, valid, total, loading, hasUnavailable } = useCartLines()
  const navigate = useNavigate()

  if (!loading && lines.length === 0) {
    return (
      <section className="section container page-empty">
        <h1 className="section__title">Кошик порожній</h1>
        <p className="muted">Додайте щось стильне з нашого каталогу.</p>
        <Link to="/#catalog" className="btn">
          До каталогу
        </Link>
      </section>
    )
  }

  return (
    <section className="section container">
      <h1 className="section__title">Кошик</h1>
      <div className="cart-layout">
        <ul className="cart-list">
          {lines.map((l) => (
            <li key={`${l.product_id}-${l.size}`} className={`cart-item ${l.available ? '' : 'cart-item--off'}`}>
              <Img src={l.product?.main_image_url} alt={l.product?.title ?? 'Товар'} className="cart-item__img" />
              <div className="cart-item__info">
                {l.product ? (
                  <Link to={`/product/${l.product_id}`} className="cart-item__title">
                    {l.product.title}
                  </Link>
                ) : (
                  <span className="cart-item__title">Товар недоступний</span>
                )}
                <span className="muted small">Розмір: {l.size}</span>
                {!l.available && <span className="error small">Товар більше недоступний</span>}
                {l.available && <span className="muted small">{formatPrice(l.price)} / шт.</span>}
              </div>
              {l.available && (
                <div className="qty">
                  <button onClick={() => setQty(l.product_id, l.size, l.qty - 1)} disabled={l.qty <= 1} aria-label="Менше">
                    −
                  </button>
                  <span>{l.qty}</span>
                  <button onClick={() => setQty(l.product_id, l.size, l.qty + 1)} aria-label="Більше">
                    +
                  </button>
                </div>
              )}
              <strong className="cart-item__sum">{l.available ? formatPrice(l.sum) : '—'}</strong>
              <button className="cart-item__remove" onClick={() => remove(l.product_id, l.size)} aria-label="Видалити">
                ×
              </button>
            </li>
          ))}
        </ul>

        <aside className="summary">
          <div className="summary__row">
            <span>Разом</span>
            <strong>{formatPrice(total)}</strong>
          </div>
          {hasUnavailable && <p className="error small">Недоступні товари не потраплять у замовлення.</p>}
          <button className="btn btn--block" disabled={valid.length === 0} onClick={() => navigate('/checkout')}>
            Оформити замовлення
          </button>
          <Link to="/#catalog" className="link center">
            Продовжити покупки
          </Link>
        </aside>
      </div>
    </section>
  )
}
