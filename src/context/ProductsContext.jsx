import { createContext, useContext, useEffect, useState } from 'react'
import { fetchProducts } from '../data/products'

const ProductsContext = createContext({ products: [], loading: true, error: null })

export function ProductsProvider({ children }) {
  const [state, setState] = useState({ products: [], loading: true, error: null })

  useEffect(() => {
    fetchProducts()
      .then((products) => setState({ products, loading: false, error: null }))
      .catch((error) => setState({ products: [], loading: false, error }))
  }, [])

  return <ProductsContext.Provider value={state}>{children}</ProductsContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export const useProducts = () => useContext(ProductsContext)
