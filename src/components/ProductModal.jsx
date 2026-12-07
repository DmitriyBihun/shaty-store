import { useEffect, useRef, useState } from 'react'
import { categoryLabel } from '../config'
import { useCart } from '../context/CartContext'
import Img from './Img'
import Price from './Price'

export default function ProductModal({ product, onClose }) {
  const { add } = useCart()
  const photos = product.gallery_urls?.length ? product.gallery_urls : [product.main_image_url]
  const [index, setIndex] = useState(0)
  const [size, setSize] = useState(product.sizes.length === 1 ? product.sizes[0] : null)
  const [sizeError, setSizeError] = useState(false)
  const [added, setAdded] = useState(false)
  const touchX = useRef(null)

  const go = (d) => setIndex((i) => (i + d + photos.length) % photos.length)

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }
    document.addEventListener('keydown', onKey)
    document.body.style.overflow = 'hidden'
    return () => {
      document.removeEventListener('keydown', onKey)
      document.body.style.overflow = ''
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const addToCart = () => {
    if (!size) {
      setSizeError(true)
      return
    }
    add(product.id, size, 1)
    setAdded(true)
    setTimeout(() => setAdded(false), 2000)
  }

  return (
    <div className="modal" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal__dialog" role="dialog" aria-modal="true" aria-label={product.title}>
        <button className="modal__close" onClick={onClose} aria-label="Закрити">
          ×
        </button>

        <div className="gallery">
          <div
            className="gallery__main"
            onTouchStart={(e) => (touchX.current = e.touches[0].clientX)}
            onTouchEnd={(e) => {
              if (touchX.current == null) return
              const dx = e.changedTouches[0].clientX - touchX.current
              if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1)
              touchX.current = null
            }}
          >
            <Img key={photos[index]} src={photos[index]} alt={`${product.title} — фото ${index + 1}`} className="gallery__img" />
            {photos.length > 1 && (
              <>
                <button className="gallery__arrow gallery__arrow--prev" onClick={() => go(-1)} aria-label="Попереднє фото">
                  ‹
                </button>
                <button className="gallery__arrow gallery__arrow--next" onClick={() => go(1)} aria-label="Наступне фото">
                  ›
                </button>
                <div className="gallery__dots">
                  {photos.map((_, i) => (
                    <span key={i} className={i === index ? 'active' : ''} />
                  ))}
                </div>
              </>
            )}
          </div>
          {photos.length > 1 && (
            <div className="gallery__thumbs">
              {photos.map((src, i) => (
                <button
                  key={src}
                  className={`thumb ${i === index ? 'thumb--active' : ''}`}
                  onClick={() => setIndex(i)}
                  aria-label={`Фото ${i + 1}`}
                >
                  <Img src={src} alt="" />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="modal__info">
          <span className="muted small">{categoryLabel(product.category)}</span>
          <h2 className="modal__title">{product.title}</h2>
          <Price product={product} large />
          <p className="modal__desc">{product.description}</p>

          <div className="sizes">
            <span className="sizes__label">Розмір</span>
            <div className="sizes__list">
              {product.sizes.map((s) => (
                <button
                  key={s}
                  className={`size ${size === s ? 'size--active' : ''}`}
                  onClick={() => {
                    setSize(s)
                    setSizeError(false)
                  }}
                >
                  {s}
                </button>
              ))}
            </div>
            {sizeError && <span className="error small">Оберіть розмір</span>}
          </div>

          <button className="btn btn--block" onClick={addToCart}>
            {added ? '✓ Додано до кошика' : 'До кошика'}
          </button>
        </div>
      </div>
    </div>
  )
}
