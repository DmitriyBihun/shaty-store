// Логотип Svyta — слово «svyta» шрифтом Hugos (src/assets/fonts, подключён в index.css
// только для логотипа). Цвет — currentColor, размер задаёт font-size родителя/модификатора.
export default function Logo({ light = false, className = '' }) {
  return (
    <span className={`logo ${light ? 'logo--light' : ''} ${className}`} role="img" aria-label="Svyta">
      <span className="logo__word" aria-hidden="true">
        svyta
      </span>
    </span>
  )
}
