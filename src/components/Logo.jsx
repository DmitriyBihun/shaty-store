import logoUrl from '../assets/new_logo.svg'

// Логотип Shaty.Store (src/assets/new_logo.svg). Рисуется маской, чтобы цвет
// брался из currentColor и менялся вместе с темой хедера/футера.
export default function Logo({ light = false }) {
  return (
    <span className={`logo ${light ? 'logo--light' : ''}`}>
      <span
        className="logo__img"
        role="img"
        aria-label="Shaty.Store"
        style={{ maskImage: `url("${logoUrl}")`, WebkitMaskImage: `url("${logoUrl}")` }}
      />
    </span>
  )
}
