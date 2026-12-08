import { useRef, useState } from 'react'
import { Link, useParams } from 'react-router'
import { STORE, categoryLabel } from '../config'
import { useCart } from '../context/CartContext'
import { useProducts } from '../context/ProductsContext'
import Img from '../components/Img'
import Price from '../components/Price'

// Таблицы размеров (см). Общие ориентиры, пока заказчик не дал свои замеры.
const SIZE_GUIDES = {
  tops: {
    note: 'Заміри виробу в сантиметрах. Якщо вагаєтесь між двома розмірами — для вільної посадки беріть більший.',
    head: ['Розмір', 'Обхват грудей', 'Довжина', 'Довжина рукава'],
    rows: [
      ['XS', '84–88', '66', '58'],
      ['S', '88–92', '68', '60'],
      ['M', '92–98', '70', '62'],
      ['L', '98–104', '72', '64'],
      ['XL', '104–110', '74', '65'],
      ['XXL', '110–116', '76', '66'],
    ],
  },
  bottoms: {
    note: 'Заміри тіла в сантиметрах. Талію міряйте по найвужчому місцю, стегна — по найширшому.',
    head: ['Розмір', 'Талія', 'Стегна', 'Довжина по внутр. шву'],
    rows: [
      ['XS', '64–68', '88–92', '78'],
      ['S', '68–72', '92–96', '79'],
      ['M', '72–78', '96–100', '80'],
      ['L', '78–84', '100–106', '81'],
      ['XL', '84–90', '106–112', '82'],
      ['XXL', '90–96', '112–118', '83'],
    ],
  },
  hats: {
    note: 'Шапки універсального розміру — тягнуться і тримають форму.',
    head: ['Розмір', 'Обхват голови'],
    rows: [['One size', '54–60']],
  },
}

const guideFor = (category) =>
  category === 'hats' ? SIZE_GUIDES.hats : ['pants', 'shorts'].includes(category) ? SIZE_GUIDES.bottoms : SIZE_GUIDES.tops

function Accordion({ title, defaultOpen = false, children }) {
  return (
    <details className="acc" open={defaultOpen}>
      <summary className="acc__head">
        <span>{title}</span>
        <span className="acc__icon" aria-hidden="true" />
      </summary>
      <div className="acc__body">{children}</div>
    </details>
  )
}

export default function Product() {
  const { id } = useParams()
  const { loading, findProduct } = useProducts()
  const product = findProduct(id)

  if (!product) {
    return (
      <div className="container page-empty">
        {loading ? (
          <p className="muted">Завантаження…</p>
        ) : (
          <>
            <h1 className="pdp__title">Товар не знайдено</h1>
            <p className="muted">Можливо, його вже розпродали.</p>
            <Link to="/#catalog" className="btn">
              До каталогу
            </Link>
          </>
        )}
      </div>
    )
  }

  // key — чтобы при переходе между товарами сбрасывались фото/размер/количество
  return <ProductView key={product.id} product={product} />
}

function ProductView({ product }) {
  const { add } = useCart()
  const photos = product.gallery_urls?.length ? product.gallery_urls : [product.main_image_url]
  const [index, setIndex] = useState(0)
  const [size, setSize] = useState(product.sizes.length === 1 ? product.sizes[0] : null)
  const [qty, setQty] = useState(1)
  const [sizeError, setSizeError] = useState(false)
  const [added, setAdded] = useState(false)
  const touchX = useRef(null)
  const guide = guideFor(product.category)

  const go = (d) => setIndex((i) => (i + d + photos.length) % photos.length)

  const addToCart = () => {
    if (!size) {
      setSizeError(true)
      return
    }
    add(product.id, size, qty)
    setAdded(true)
    setTimeout(() => setAdded(false), 2000)
  }

  return (
    <article className="pdp container">
      <nav className="pdp__crumbs small">
        <Link to="/#catalog">Каталог</Link>
        <span aria-hidden="true">/</span>
        <span className="muted">{categoryLabel(product.category)}</span>
      </nav>

      <h1 className="pdp__title">{product.title}</h1>

      <div className="pdp__layout">
        <div className="pdp__gallery">
          <div
            className="pdp__main"
            onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
            onTouchEnd={(e) => {
              if (touchX.current == null) return
              const dx = e.changedTouches[0].clientX - touchX.current
              if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1)
              touchX.current = null
            }}
          >
            <Img key={photos[index]} src={photos[index]} alt={`${product.title} — фото ${index + 1}`} className="pdp__img" loading="eager" />
            {product.discount_price != null && <span className="badge">Знижка</span>}
            {photos.length > 1 && (
              <div className="pdp__dots">
                {photos.map((_, i) => (
                  <span key={i} className={i === index ? 'active' : ''} />
                ))}
              </div>
            )}
          </div>
          {photos.length > 1 && (
            <div className="pdp__thumbs">
              {photos.map((src, i) => (
                <button
                  key={i}
                  className={`pdp__thumb ${i === index ? 'pdp__thumb--active' : ''}`}
                  onClick={() => setIndex(i)}
                  aria-label={`Фото ${i + 1}`}
                >
                  <Img src={src} alt="" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="pdp__info">
          <div className="pdp__row pdp__price">
            <Price product={product} large />
          </div>

          <div className="pdp__row pdp__sizes">
            <span className="pdp__label">Розмір:</span>
            <div className="pdp__size-list" role="radiogroup" aria-label="Розмір">
              {product.sizes.map((s) => (
                <button
                  key={s}
                  role="radio"
                  aria-checked={size === s}
                  className={`pdp__size ${size === s ? 'pdp__size--active' : ''}`}
                  onClick={() => {
                    setSize(s)
                    setSizeError(false)
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
          {sizeError && <span className="error small pdp__error">Оберіть розмір</span>}

          <div className="pdp__buy">
            <div className="pdp__qty">
              <button onClick={() => setQty((q) => Math.max(1, q - 1))} disabled={qty <= 1} aria-label="Менше">
                −
              </button>
              <span aria-live="polite">{String(qty).padStart(2, '0')}</span>
              <button onClick={() => setQty((q) => Math.min(99, q + 1))} aria-label="Більше">
                +
              </button>
            </div>
            <button className="btn pdp__add" onClick={addToCart}>
              {added ? '✓ Додано до кошика' : 'До кошика'}
            </button>
          </div>

          <div className="pdp__accs">
            <Accordion title="Опис" defaultOpen>
              <p>{product.description}</p>
            </Accordion>
            <Accordion title="Доставка та повернення">
              <ul>
                {STORE.delivery.map((d) => (
                  <li key={d.title}>
                    <strong>{d.title}.</strong> {d.text}
                  </li>
                ))}
              </ul>
            </Accordion>
            <Accordion title="Таблиця розмірів">
              <p>{guide.note}</p>
              <div className="size-table__wrap">
                <table className="size-table">
                  <thead>
                    <tr>
                      {guide.head.map((h) => (
                        <th key={h}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {guide.rows.map((r) => (
                      <tr key={r[0]} className={product.sizes.includes(r[0]) ? '' : 'size-table__off'}>
                        {r.map((c, i) => (i === 0 ? <th key={i}>{c}</th> : <td key={i}>{c}</td>))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Accordion>
          </div>
        </div>
      </div>
    </article>
  )
}
