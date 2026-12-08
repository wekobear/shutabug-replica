import { Bookmark, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useStore } from '../../state/store'
import CurrencyMenu from './CurrencyMenu'
import { navigation } from './navigation'
export default function MobileMenu() {
  const { setOverlay, wishlist } = useStore()
  return (
    <section
      className="mobile-sheet"
      role="dialog"
      aria-modal="true"
      aria-label="Main menu"
    >
      <div className="flex items-center justify-between">
        <Link to="/" aria-label="Gallery" onClick={() => setOverlay(null)}>
          <img
            className="logo"
            src="/assets/brand/shutabug-logo.svg"
            alt="Shutabug home"
          />
        </Link>
        <button aria-label="Close menu" onClick={() => setOverlay(null)}>
          <X />
        </button>
      </div>
      <nav>
        {navigation
          .filter(([, href]) => href !== '/' && href !== '/portfolio')
          .map(([title, href]) => (
            <Link to={href} key={href} onClick={() => setOverlay(null)}>
              {title}
            </Link>
          ))}
        <button onClick={() => setOverlay('help')}>Help</button>
      </nav>
      <CurrencyMenu mobile />
      <Link
        className="saved-line"
        to="/wishlist"
        onClick={() => setOverlay(null)}
      >
        <Bookmark size={18} fill={wishlist.length ? 'currentColor' : 'none'} />
        Saved <small>({wishlist.length})</small>
      </Link>
      <Link
        className="menu-portfolio"
        to="/portfolio"
        onClick={() => setOverlay(null)}
      >
        Portfolio →
      </Link>
    </section>
  )
}
