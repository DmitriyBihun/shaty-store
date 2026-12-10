import { STORE } from '../config'
import Logo from './Logo'

// Секция «Доставка, оплата и контакты» в виде типографского плаката: квадратная сетка,
// крупный текст на чёрных плашках лесенкой, мелкий — в ячейках цвета фона.
//
// Линии сетки рисуют сами ячейки: у каждой (и у пустой тоже) есть только правая и нижняя
// граница, поэтому линии не двоятся и не пропадают. Пустые ячейки добавляются
// автоматически — grid сам расставляет их по свободным местам.

// Размер сетки [ряды, колонки]; должен совпадать с --rows / --cols в index.css
const GRID = { desktop: [7, 12], mobile: [12, 6] }

// Место ячейки: [ряд, колонка, ширина в клетках]
const CELLS = {
  delivery: { desktop: [1, 1, 4], mobile: [1, 1, 3] },
  payment: { desktop: [2, 2, 4], mobile: [2, 2, 3] },
  post: { desktop: [3, 4, 5], mobile: [3, 3, 4] },
  postText: { desktop: [3, 9, 3], mobile: [4, 3, 4] },
  cod: { desktop: [2, 6, 3], mobile: [5, 1, 4] },
  cost: { desktop: [1, 9, 3], mobile: [6, 3, 4] },
  exchange: { desktop: [4, 9, 3], mobile: [7, 4, 3] },
  exchangeText: { desktop: [4, 6, 3], mobile: [7, 1, 3] },
  city: { desktop: [5, 1, 4], mobile: [8, 1, 3] },
  address: { desktop: [6, 2, 7], mobile: [9, 2, 5] },
  hours: { desktop: [5, 5, 3], mobile: [10, 2, 5] },
  instagram: { desktop: [7, 3, 3], mobile: [11, 1, 4] },
  phone: { desktop: [7, 6, 7], mobile: [12, 1, 6] },
  logo1: { desktop: [1, 6, 1], mobile: [1, 5, 1] },
  logo2: { desktop: [4, 2, 1], mobile: [6, 1, 1] },
  logo3: { desktop: [5, 11, 1], mobile: [8, 5, 1] },
}

// +1 к ряду: первый ряд сетки — верхняя полоса из половинок клеток (такая же есть снизу)
const area = ([row, col, span]) => `${row + 1} / ${col} / auto / span ${span}`
const at = (name) => ({ '--d': area(CELLS[name].desktop), '--m': area(CELLS[name].mobile) })

const emptyCount = (view) => {
  const [rows, cols] = GRID[view]
  return (rows + 2) * cols - Object.values(CELLS).reduce((sum, cell) => sum + cell[view][2], 0)
}
const EMPTY = { desktop: emptyCount('desktop'), mobile: emptyCount('mobile') }

function Word({ cell, children }) {
  return (
    <span className="poster__cell poster__word" style={at(cell)}>
      {children}
    </span>
  )
}

function Note({ cell, title, children }) {
  return (
    <div className="poster__cell poster__note" style={at(cell)}>
      {title && <h3>{title}</h3>}
      <p>{children}</p>
    </div>
  )
}

export default function InfoPoster() {
  const [post, cod, cost, exchange] = STORE.delivery
  return (
    <section className="poster" id="delivery" aria-labelledby="delivery-title">
      <div className="poster__grid">
        <h2 className="poster__group" id="delivery-title">
          <Word cell="delivery">Доставка</Word> <Word cell="payment">та оплата</Word>
        </h2>

        <h3 className="poster__group">
          <Word cell="post">{post.title}</Word>
        </h3>
        <Note cell="postText">{post.text}</Note>
        <Note cell="cod" title={cod.title}>{cod.text}</Note>
        <Note cell="cost" title={cost.title}>{cost.text}</Note>
        <h3 className="poster__group">
          <Word cell="exchange">{exchange.title}</Word>
        </h3>
        <Note cell="exchangeText">{exchange.text}</Note>

        <a
          className="poster__group"
          href={STORE.mapHref}
          target="_blank"
          rel="noreferrer"
          aria-label={`${STORE.city}, ${STORE.address} — відкрити на карті`}
        >
          <Word cell="city">{STORE.city}</Word>
          <Word cell="address">{STORE.address.replace(/^вул\.\s*/, '')}</Word>
        </a>
        <Note cell="hours" title="Офлайн-магазин">
          {STORE.hours.split(' · ').map((line) => (
            <span key={line}>{line}</span>
          ))}
        </Note>
        <a
          className="poster__cell poster__note"
          href={STORE.instagram}
          target="_blank"
          rel="noreferrer"
          style={at('instagram')}
        >
          <strong>Instagram</strong>
          <span>{STORE.instagramHandle}</span>
        </a>
        <a className="poster__group" href={STORE.phoneHref}>
          <Word cell="phone">{STORE.phone}</Word>
        </a>

        {['logo1', 'logo2', 'logo3'].map((name) => (
          <div key={name} className="poster__cell poster__logo" style={at(name)} aria-hidden="true">
            <Logo light />
          </div>
        ))}

        {Array.from({ length: Math.max(EMPTY.desktop, EMPTY.mobile) }, (_, i) => (
          <span
            key={i}
            className={`poster__cell ${i >= EMPTY.mobile ? 'poster__cell--desktop' : ''} ${i >= EMPTY.desktop ? 'poster__cell--mobile' : ''}`}
            aria-hidden="true"
          />
        ))}
      </div>
    </section>
  )
}
