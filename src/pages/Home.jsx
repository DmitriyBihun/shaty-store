import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useLocation, useNavigationType, useSearchParams } from 'react-router'
import { CATEGORIES, STORE } from '../config'
import { useProducts } from '../context/ProductsContext'
import Img from '../components/Img'
import HeroSlider from '../components/HeroSlider'
import logoUrl from '../assets/new_logo.svg'
import InfoPoster from '../components/InfoPoster'
import ProductCard from '../components/ProductCard'
import { recall, remember } from '../lib/pageMemory'
import { scrollToEl } from '../lib/smoothScroll'

// Сколько карточек показываем сразу и добавляем по кнопке «Показати ще»
const PAGE_SIZE = 20

const scrollToId = (id) => {
  scrollToEl(document.getElementById(id))
}

export default function Home() {
  const { products, trending, loading, error } = useProducts()
  const [params] = useSearchParams()
  const { hash, key } = useLocation()
  const navigationType = useNavigationType()
  // При возврате из товара каталог открывается с тем же фильтром, поиском и числом карточек
  const [saved] = useState(() => recall(key)?.catalog)
  const [category, setCategory] = useState(saved?.category ?? 'all')
  const [query, setQuery] = useState(saved?.query ?? '')
  const [visible, setVisible] = useState(saved?.visible ?? PAGE_SIZE)

  useEffect(() => {
    remember(key, { catalog: { category, query, visible } })
  }, [key, category, query, visible])

  useEffect(() => {
    // «Назад» на /#catalog: позицию уже восстановил App, к якорю не прокручиваем
    if (!hash || (navigationType === 'POP' && recall(key)?.y != null)) return
    const timer = setTimeout(() => scrollToId(hash.slice(1)), 50)
    return () => clearTimeout(timer)
  }, [hash, key, navigationType])

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return products.filter(
      (p) => (category === 'all' || p.category === category) && (!q || p.title.toLowerCase().includes(q)),
    )
  }, [products, category, query])

  // Старые ссылки вида /?product=<id> (из попапа) ведут на страницу товара.
  const legacyId = params.get('product')
  if (legacyId) return <Navigate to={`/product/${encodeURIComponent(legacyId)}`} replace />

  return (
    <>
      {/* HERO — слайдер 01/02/03 */}
      <HeroSlider
        slides={STORE.heroSlides}
        onNavigate={(id) => scrollToId(document.getElementById(id) ? id : 'catalog')}
        onScrollDown={() => scrollToId('about')}
      />

      {/* ABOUT */}
      <section className="about container" id="about" aria-label="Про магазин">
        <img src={logoUrl} alt="Shaty.Store" className="about__logo" width="130" height="35" />
        <div className="about__text">
          <p>
            Shaty.Store народився з любові до одягу та віри в те, що стиль великих брендів має бути доступним кожному.
            Ми відбираємо речі, які самі хочемо носити: якісні тканини, сучасні силуети й деталі, що роблять образ
            завершеним.
          </p>
          <p>
            Для нас одяг — це про самовираження, впевненість щодня і гарні моменти — на вулиці, на роботі й поза нею.
            Наш магазин — у Житомирі, а замовлення ми відправляємо по всій Україні.
          </p>
        </div>
      </section>

      {/* TRENDING NOW — последние товары из каталога; пока каталог пуст, блок скрыт */}
      {trending.length > 0 && (
        <section className="trend" id="collection" aria-labelledby="trend-title">
          <div className="container">
            <h2 className="section__title" id="trend-title">
              Trending Now
            </h2>
          </div>
          <ul className="trend__list">
            {trending.map((p) => (
              <li key={p.id} className="trend__item">
                <Img src={p.main_image_url} alt={p.title} className="trend__img" />
                <div className="trend__body">
                  <h3 className="trend__title">{p.title}</h3>
                  <Link className="trend__btn" to={`/product/${p.id}`}>
                    Купити
                  </Link>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* CATALOG */}
      <section className="section container" id="catalog">
        <div className="section__head">
          <h2 className="section__title">Каталог</h2>
          <label className="search">
            <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true">
              <circle cx="11" cy="11" r="7" fill="none" stroke="currentColor" strokeWidth="2" />
              <path d="m20 20-3.5-3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            </svg>
            <input
              type="search"
              placeholder="Пошук за назвою"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                setVisible(PAGE_SIZE)
              }}
            />
          </label>
        </div>

        <div className="chips" role="tablist">
          {[{ id: 'all', label: 'Усі' }, ...CATEGORIES].map((c) => (
            <button
              key={c.id}
              role="tab"
              aria-selected={category === c.id}
              className={`chip ${category === c.id ? 'chip--active' : ''}`}
              onClick={() => {
                setCategory(c.id)
                setVisible(PAGE_SIZE)
              }}
            >
              {c.label}
            </button>
          ))}
        </div>

        {loading && <p className="muted center">Завантаження…</p>}
        {error && <p className="error center">Не вдалося завантажити товари. Спробуйте оновити сторінку.</p>}
        {!loading && !error && filtered.length === 0 && <p className="empty">Нічого не знайдено</p>}

        <div className="grid">
          {filtered.slice(0, visible).map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>

        {filtered.length > visible && (
          <div className="more">
            <span className="muted small">
              Показано {visible} з {filtered.length}
            </span>
            <button className="btn btn--outline" onClick={() => setVisible((v) => v + PAGE_SIZE)}>
              Показати ще
            </button>
          </div>
        )}
      </section>

      {/* DELIVERY + CONTACTS — единый типографский блок */}
      <InfoPoster />
    </>
  )
}
