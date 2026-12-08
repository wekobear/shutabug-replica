import { lazy, Suspense, useLayoutEffect } from 'react'
import {
  BrowserRouter,
  Navigate,
  Routes,
  Route,
  useLocation,
} from 'react-router-dom'
import { StoreProvider, useStore } from './state/store'
import Header from './components/chrome/Header'
import Newsletter from './components/chrome/Newsletter'
import Footer from './components/chrome/Footer'
import Gallery from './pages/Gallery'
import Catalog from './pages/Catalog'
import { Auctions, Wishlist, SignIn, Policy, Missing } from './pages/Studio'

const Info = lazy(() =>
  import('./pages/Info').then((m) => ({ default: m.InfoPage })),
)
const Portfolio = lazy(() =>
  import('./pages/Portfolio').then((m) => ({ default: m.PortfolioPage })),
)
const Product = lazy(() => import('./pages/Product'))

function Shell() {
  const { pathname } = useLocation()
  const { theme } = useStore()
  const dark = theme === 'dark'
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
            <Route
              path="/index"
              element={<Navigate replace to="/?view=list" />}
            />
            <Route
              path="/shop"
              element={<Navigate replace to="/shop/prints" />}
            />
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
            <Route path="/portfolio/:category" element={<Portfolio />} />
            <Route path="/portfolio/:category/:slug" element={<Portfolio />} />
            <Route path="/wishlist" element={<Wishlist />} />
            <Route path="/sign-in" element={<SignIn />} />
            {['shipping', 'terms', 'privacy'].map((type) => (
              <Route
                key={type}
                path={'/' + type}
                element={<Policy page={type} />}
              />
            ))}
            <Route path="/signin" element={<SignIn />} />
            <Route path="/policies/:type" element={<Policy />} />
            <Route path="*" element={<Missing />} />
          </Routes>
        </Suspense>
      </div>
      <Footer />
      <Newsletter />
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
