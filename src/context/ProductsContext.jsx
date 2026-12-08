import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { fetchProducts } from '../data/products'

// «Trending Now» на главной — последние добавленные товары (каталог уже отсортирован
// по created_at desc). 5 — по числу колонок блока на десктопе.
const TRENDING_COUNT = 5

const ProductsContext = createContext({ products: [], trending: [], loading: true, error: null, findProduct: () => undefined })

export function ProductsProvider({ children }) {
  const [state, setState] = useState({ products: [], loading: true, error: null })

  useEffect(() => {
    fetchProducts()
      .then((products) => setState({ products, loading: false, error: null }))
      .catch((error) => setState({ products: [], loading: false, error }))
  }, [])

  const findProduct = useCallback((id) => state.products.find((p) => p.id === id), [state.products])
  const value = useMemo(
    () => ({ ...state, trending: state.products.slice(0, TRENDING_COUNT), findProduct }),
    [state, findProduct],
  )

  return <ProductsContext.Provider value={value}>{children}</ProductsContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useProducts = () => useContext(ProductsContext)
