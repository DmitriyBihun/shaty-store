import { Link } from 'react-router'

// items: [{ label, to?, onClick? }] — последний пункт (текущая страница) без ссылки
export default function Breadcrumbs({ items }) {
  return (
    <nav className="crumbs" aria-label="Навігація">
      <ol className="crumbs__list">
        {items.map(({ label, to, onClick }) => (
          <li key={label} className="crumbs__item">
            {to ? <Link to={to} onClick={onClick}>{label}</Link> : <span aria-current="page">{label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  )
}
