// Память о страницах в истории браузера: ключ — location.key записи истории.
// Хранит позицию прокрутки (y) и состояние каталога, чтобы «Назад» из товара
// возвращал туда же. Лежит в sessionStorage: переживает перезагрузку вкладки.
import { scrollToY } from './smoothScroll'

const STORAGE_KEY = 'shaty-page-memory-v1'

function load() {
  try {
    const pages = new Map(JSON.parse(sessionStorage.getItem(STORAGE_KEY)))
    // У первой записи истории ключ всегда 'default'. Если сайт открыли заново
    // (не перезагрузка и не возврат), старая позиция к нему не относится.
    if (performance.getEntriesByType('navigation')[0]?.type === 'navigate') pages.delete('default')
    return pages
  } catch {
    return new Map()
  }
}

const pages = load()

function persist() {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify([...pages]))
  } catch {
    // хранилище недоступно — память работает до перезагрузки
  }
}
window.addEventListener('pagehide', persist)
document.addEventListener('visibilitychange', () => document.hidden && persist())

// Прокрутку восстанавливаем сами: браузер не знает, когда загрузится каталог
window.history.scrollRestoration = 'manual'

export const recall = (key) => pages.get(key)
export const remember = (key, patch) => pages.set(key, { ...pages.get(key), ...patch })

// Прокручивает к y. Если страница ещё короткая (товары грузятся) — ждёт, пока вырастет,
// но не дольше 5 с и только пока пользователь сам не начал листать. Возвращает отмену.
export function restoreScroll(y) {
  const jump = () => {
    scrollToY(y)
    return Math.abs(window.scrollY - y) < 2
  }
  if (jump()) return undefined

  // Иначе браузер сам сдвинет прокрутку, когда над ней появятся товары
  const root = document.documentElement
  root.style.overflowAnchor = 'none'
  const userEvents = ['wheel', 'touchstart', 'keydown', 'pointerdown']
  const observer = new ResizeObserver(() => jump() && stop())
  const timer = setTimeout(stop, 5000)
  function stop() {
    observer.disconnect()
    root.style.overflowAnchor = ''
    clearTimeout(timer)
    userEvents.forEach((e) => window.removeEventListener(e, stop))
  }
  userEvents.forEach((e) => window.addEventListener(e, stop, { passive: true }))
  observer.observe(document.body)
  return stop
}
