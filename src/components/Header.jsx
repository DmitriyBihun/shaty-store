import { Link } from 'react-router'
import { useCart } from '../context/CartContext'
import Logo from './Logo'

export default function Header() {
  const { count } = useCart()
  return (
    <header className="header">
      <div className="container header__inner">
        <Link to="/" aria-label="Shaty.Store — на головну">
          <Logo />
        </Link>
        <nav className="header__nav">
          <Link to="/#catalog">Каталог</Link>
          <Link to="/#delivery">Доставка</Link>
        </nav>
        <Link to="/cart" className="cart-btn" aria-label={`Кошик, позицій: ${count}`}>
          <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
            <path
              d="M6 7h12l-1 13H7L6 7Zm3 0V6a3 3 0 0 1 6 0v1"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
          </svg>
          {count > 0 && <span className="cart-btn__badge">{count}</span>}
        </Link>
      </div>
    </header>
  )
}
