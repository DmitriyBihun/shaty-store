// Плавная прокрутка колесом/тачпадом (Lenis). На тач-экранах остаётся родная прокрутка,
// при prefers-reduced-motion Lenis сам отключает сглаживание.
// Все программные прокрутки идут через scrollToY/scrollToEl: обычный window.scrollTo
// не остановит инерцию Lenis, и он «докрутит» страницу к старой цели.
import Lenis from 'lenis'
import 'lenis/dist/lenis.css'

export const lenis = new Lenis({
  autoRaf: true,
  lerp: 0.1,
  // Клик по ссылке гасит инерцию, чтобы новая страница не уехала вниз
  stopInertiaOnNavigate: true,
})

// Мгновенно, без анимации (восстановление позиции, открытие страницы сверху)
export function scrollToY(y) {
  lenis.scrollTo(y, { immediate: true, force: true })
}

// Плавно к элементу; scroll-margin-top элемента Lenis учитывает сам
export function scrollToEl(el) {
  if (el) lenis.scrollTo(el)
}
