import { useRef, useState } from 'react'
import Img from './Img'

// Полноэкранный слайдер главной (по мотивам oddritualgolf.com).
// Номера 01/02/03 переключают слайды, активный слайд «вырезается» снизу поверх предыдущего,
// автопрокрутки нет — слайды переключает только пользователь (цифры или свайп).
const pad = (n) => String(n + 1).padStart(2, '0')

export default function HeroSlider({ slides, onNavigate, onScrollDown }) {
  const [active, setActive] = useState(0)
  const [prev, setPrev] = useState(null)
  const swipe = useRef(null)

  const go = (i) => {
    const next = (i + slides.length) % slides.length
    if (next === active) return
    setPrev(active)
    setActive(next)
  }

  const onPointerDown = (e) => {
    if (e.pointerType === 'mouse') return
    swipe.current = { x: e.clientX, y: e.clientY }
  }
  const onPointerUp = (e) => {
    const s = swipe.current
    swipe.current = null
    if (!s) return
    const dx = e.clientX - s.x
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - s.y)) go(active + (dx < 0 ? 1 : -1))
  }

  return (
    <section
      className="hero-slider"
      aria-roledescription="карусель"
      aria-label="Головні банери"
      onPointerDown={onPointerDown}
      onPointerUp={onPointerUp}
      onPointerCancel={() => (swipe.current = null)}
    >
      <div className="hero-slider__slides">
        {slides.map((s, i) => (
          <div
            key={i}
            className={`hero-slide ${i === active ? 'is-active' : ''} ${i === prev ? 'is-prev' : ''}`}
            aria-hidden={i !== active}
            role="group"
            aria-roledescription="слайд"
            aria-label={`${i + 1} з ${slides.length}`}
          >
            <Img
              src={s.image}
              alt=""
              className="hero-slide__img"
              loading={i === 0 ? 'eager' : 'lazy'}
              style={s.position ? { objectPosition: s.position } : undefined}
            />
            <div className="hero-slide__shade" />
          </div>
        ))}
      </div>

      {/* Навигация по центру: 01 · 02 · 03 · Scroll */}
      <div className="hero-nav">
        {slides.map((s, i) => (
          <button
            key={i}
            type="button"
            className={`hero-nav__item hero-nav__item--${i} ${i === active ? 'is-active' : ''}`}
            onClick={() => go(i)}
            aria-label={`Слайд ${i + 1}: ${s.label}`}
            aria-current={i === active}
          >
            <span className="hero-nav__num">{pad(i)}</span>
            <span className="hero-nav__thumb" aria-hidden="true">
              <Img src={s.image} alt="" />
            </span>
          </button>
        ))}
        <button type="button" className="hero-nav__scroll" onClick={onScrollDown} lang="en" aria-label="Прокрутити вниз">
          Scroll
        </button>
      </div>

      {/* Подпись слайда внизу слева */}
      <div className="hero-copy">
        {slides.map((s, i) => (
          <div key={i} className={`hero-copy__item ${i === active ? 'is-active' : ''}`} aria-hidden={i !== active}>
            <a
              href={`#${s.target}`}
              className="hero-copy__link"
              tabIndex={i === active ? 0 : -1}
              onClick={(e) => {
                e.preventDefault()
                onNavigate(s.target)
              }}
            >
              <span className="hero-copy__line">
                <span>
                  <span className="hero-copy__roll" data-text={s.label} lang="en">
                    {s.label}
                  </span>
                </span>
              </span>
            </a>
            <p className="hero-copy__title">
              <span className="hero-copy__line">
                <span>{s.title}</span>
              </span>
            </p>
          </div>
        ))}
      </div>
    </section>
  )
}
