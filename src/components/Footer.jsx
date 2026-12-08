import { STORE } from '../config'
import Logo from './Logo'

const YEAR = new Date().getFullYear()

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container footer__inner">
        <Logo light />
        <p className="footer__copy">© {YEAR} {STORE.name}. Усі права захищено.</p>
      </div>
    </footer>
  )
}
