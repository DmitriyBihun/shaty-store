import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { useCart } from '../context/CartContext'
import Logo from './Logo'

// На главной шапка прозрачная поверх hero, пока страница не прокручена.
function useOverHero() {
  const { pathname } = useLocation()
  const [atTop, setAtTop] = useState(() => window.scrollY < 40)
  useEffect(() => {
    const onScroll = () => setAtTop(window.scrollY < 40)
    onScroll()
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [pathname])
  return pathname === '/' && atTop
}

// Шапка: лого · декоративные линии · «Кошик»
export default function Header() {
  const { count } = useCart()
  const overHero = useOverHero()
  return (
    <header className={`header ${overHero ? 'header--over' : ''}`}>
      <div className="container header__inner">
        <Link to="/" className="header__logo" aria-label="Shaty.Store — на головну">
          <Logo light={overHero} />
        </Link>
        <span className="header__decor" aria-hidden="true" />
        <Link to="/cart" className="cart-link" aria-label={`Кошик, позицій: ${count}`}>
          Кошик
          {count > 0 && <sup className="cart-link__count">{count}</sup>}
        </Link>
      </div>
    </header>
  )
}
