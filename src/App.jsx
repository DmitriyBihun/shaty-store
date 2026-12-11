import { useEffect, useLayoutEffect, useRef } from 'react'
import { Routes, Route, useLocation, useNavigationType } from 'react-router'
import Header from './components/Header'
import Footer from './components/Footer'
import Home from './pages/Home'
import Cart from './pages/Cart'
import Checkout from './pages/Checkout'
import Product from './pages/Product'
import { recall, remember, restoreScroll } from './lib/pageMemory'
import { scrollToY } from './lib/smoothScroll'

// Новая страница открывается сверху, «Назад/Вперёд» — на том месте, где её оставили.
function useScrollMemory() {
  const { key, pathname } = useLocation()
  const navigationType = useNavigationType()
  const keyRef = useRef(key)
  const pathRef = useRef(null)

  useLayoutEffect(() => {
    const samePage = pathRef.current === pathname
    keyRef.current = key
    pathRef.current = pathname
    const y = navigationType === 'POP' ? recall(key)?.y : undefined
    if (y != null) return restoreScroll(y)
    if (!samePage) scrollToY(0)
  }, [key, pathname, navigationType])

  useEffect(() => {
    const save = () => remember(keyRef.current, { y: window.scrollY })
    // click и popstate — чтобы записать точную позицию прямо перед переходом:
    // событие scroll приходит с задержкой до кадра
    const events = ['scroll', 'click', 'popstate']
    events.forEach((e) => window.addEventListener(e, save, { capture: true, passive: true }))
    return () => events.forEach((e) => window.removeEventListener(e, save, { capture: true }))
  }, [])
}

export default function App() {
  useScrollMemory()

  return (
    <>
      <Header />
      <main>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/cart" element={<Cart />} />
          <Route path="/checkout" element={<Checkout />} />
          <Route path="/product/:id" element={<Product />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </main>
      <Footer />
    </>
  )
}
