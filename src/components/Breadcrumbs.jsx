import { Link } from 'react-router'

// items: [{ label, to? }] — последний пункт (текущая страница) без ссылки
export default function Breadcrumbs({ items }) {
  return (
    <nav className="crumbs" aria-label="Навігація">
      <ol className="crumbs__list">
        {items.map(({ label, to }) => (
          <li key={label} className="crumbs__item">
            {to ? <Link to={to}>{label}</Link> : <span aria-current="page">{label}</span>}
          </li>
        ))}
      </ol>
    </nav>
  )
}
