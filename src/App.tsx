import { Suspense, useLayoutEffect } from 'react'
import { BrowserRouter, Routes, Route, useLocation } from 'react-router-dom'
import { StoreProvider, useStore } from './state/store'
import Header from './components/chrome/Header'
import Footer from './components/chrome/Footer'
import Gallery from './pages/Gallery'
import Catalog from './pages/Catalog'
import Product from './pages/Product'
import {
  Info,
  Portfolio,
  Auctions,
  Wishlist,
  SignIn,
  Policy,
  Missing,
} from './pages/Studio'

function Shell() {
  const { pathname } = useLocation()
  const { theme } = useStore()
  const dark = theme
    ? theme === 'dark'
    : /^\/(index|info|shop\/jigsaw-puzzles)(\/|$)/.test(pathname)
  useLayoutEffect(() => {
    document.documentElement.dataset.theme = dark ? 'dark' : 'light'
  }, [dark])
  return (
    <>
      <Header dark={dark} />
      <div className="content">
        <Suspense
          fallback={
            <main className="page" role="status">
              Loading…
            </main>
          }
        >
          <Routes>
            <Route path="/" element={<Gallery />} />
            <Route path="/index" element={<Catalog index />} />
            <Route path="/shop" element={<Catalog shop />} />
            <Route path="/shop/prints" element={<Catalog />} />
            <Route path="/shop/prints/:collection" element={<Catalog />} />
            <Route path="/shop/:category" element={<Catalog />} />
            {[
              '/shop/:category/:collection/:slug',
              '/shop/:category/:slug',
              '/product/:slug',
            ].map((path) => (
              <Route
                key={path}
                path={path}
                element={<Product key={pathname} />}
              />
            ))}
            <Route path="/info" element={<Info />} />
            <Route path="/auctions" element={<Auctions />} />
            <Route path="/portfolio" element={<Portfolio />} />
            <Route path="/portfolio/:slug" element={<Portfolio />} />
            <Route path="/portfolio/:category/:slug" element={<Portfolio />} />
            <Route path="/wishlist" element={<Wishlist />} />
            <Route path="/signin" element={<SignIn />} />
            <Route path="/policies/:type" element={<Policy />} />
            <Route path="*" element={<Missing />} />
          </Routes>
        </Suspense>
      </div>
      <Footer />
    </>
  )
}
export default function App() {
  return (
    <BrowserRouter>
      <StoreProvider>
        <Shell />
      </StoreProvider>
    </BrowserRouter>
  )
}
