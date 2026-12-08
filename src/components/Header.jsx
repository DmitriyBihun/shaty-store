import { useEffect, useState } from 'react'
import { Link, useLocation } from 'react-router'
import { useCart } from '../context/CartContext'
import Logo from './Logo'
import cartIcon from '../assets/shopping-cart.svg'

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

export default function Header() {
  const { count } = useCart()
  const overHero = useOverHero()
  return (
    <header className={`header ${overHero ? 'header--over' : ''}`}>
      <div className="container header__inner">
        <Link to="/" className="header__logo" aria-label="Shaty.Store — на головну">
          <Logo light={overHero} />
        </Link>
        <nav className="header__nav" aria-label="Розділи">
          <Link to="/#catalog">Каталог</Link>
          <Link to="/#delivery">Доставка</Link>
        </nav>
        <Link to="/cart" className="cart-btn" aria-label={`Кошик, позицій: ${count}`}>
          <span
            className="cart-btn__icon"
            style={{ maskImage: `url("${cartIcon}")`, WebkitMaskImage: `url("${cartIcon}")` }}
            aria-hidden="true"
          />
          {count > 0 && <span className="cart-btn__badge">{count}</span>}
        </Link>
      </div>
    </header>
  )
}
