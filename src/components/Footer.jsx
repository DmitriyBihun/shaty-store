import { STORE } from '../config'
import Logo from './Logo'

const YEAR = new Date().getFullYear()

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__inner">
        <Logo light />
        <div className="footer__links">
          <a href={STORE.phoneHref}>{STORE.phone}</a>
          <a href={STORE.instagram} target="_blank" rel="noreferrer">
            Instagram {STORE.instagramHandle}
          </a>
          <span>
            {STORE.city}, {STORE.address}
          </span>
        </div>
        <p className="footer__copy">© {YEAR} {STORE.name}. Усі права захищено.</p>
      </div>
    </footer>
  )
}
