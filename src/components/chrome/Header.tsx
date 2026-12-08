import { Suspense, useEffect, useRef } from 'react'
import {
  Bookmark,
  Equal,
  Moon,
  Search,
  ShoppingCart,
  Sun,
  UserRound,
} from 'lucide-react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { resolveAssetUrl } from '../../lib/assets'
import { useStore } from '../../state/store'
import { navigation } from './navigation'
import CurrencyMenu from './CurrencyMenu'
import SearchModal from './SearchModal'
import HelpPopover from './HelpPopover'
import MobileMenu from './MobileMenu'
import BagDrawer from './BagDrawer'

export default function Header({ dark }: { dark: boolean }) {
  const { overlay, setOverlay, count, wishlist, user, setTheme } = useStore()
  const { key, hash } = useLocation()
  const previous = useRef(key)
  useEffect(() => {
    if (previous.current !== key) {
      setOverlay(null)
      previous.current = key
      if (!hash) window.scrollTo(0, 0)
    }
  }, [key, hash, setOverlay])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault()
        setOverlay((old) => (old === 'search' ? null : 'search'))
      }
      if (e.key === 'Escape') setOverlay(null)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [setOverlay])
  useEffect(() => {
    if (!overlay) return
    const origin = document.activeElement
    const modal = overlay === 'bag' || overlay === 'mobile'
    const onOutside = (e: PointerEvent) => {
      if (
        !modal &&
        e.target instanceof Element &&
        !e.target.closest('[data-popover="' + overlay + '"]')
      )
        setOverlay(null)
    }
    const dialog = document.querySelector<HTMLElement>('[role=dialog]')
    function focusable() {
      return dialog?.querySelectorAll<HTMLElement>(
        'button:not(:disabled), a[href], input, select',
      )
    }
    const trap = (e: KeyboardEvent) => {
      const list = focusable()
      if (e.key !== 'Tab' || !list?.length) return
      const first = list[0],
        last = list[list.length - 1]
      if (!dialog?.contains(document.activeElement)) {
        e.preventDefault()
        const target = e.shiftKey ? last : first
        target.focus()
        return
      }
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault()
        last.focus()
      }
      if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    if (modal) {
      document.body.style.overflow = 'hidden'
      focusable()?.[0]?.focus()
      document.addEventListener('keydown', trap)
    }
    document.addEventListener('pointerdown', onOutside)
    return () => {
      document.body.style.overflow = ''
      document.removeEventListener('keydown', trap)
      document.removeEventListener('pointerdown', onOutside)
      if (origin instanceof HTMLElement && origin.isConnected)
        origin.focus({ preventScroll: true })
    }
  }, [overlay, setOverlay])
  return (
    <>
      <header className="site-header">
        <div className="nav-side">
          <Link to="/" aria-label="Shutabug — home">
            <img
              className="logo"
              src={resolveAssetUrl('brand/shutabug-logo.svg')}
              alt=""
            />
          </Link>
          <nav aria-label="Primary" className="desktop-nav">
            {navigation.map(([label, to]) => (
              <NavLink end={to === '/'} to={to} key={to}>
                {label}
              </NavLink>
            ))}
          </nav>
          <div className="help-anchor" data-popover="help">
            <button
              aria-expanded={overlay === 'help'}
              className="help-trigger"
              onClick={() => setOverlay(overlay === 'help' ? null : 'help')}
            >
              Help
            </button>
            {overlay === 'help' && <HelpPopover />}
          </div>
        </div>
        <div className="header-tools">
          <div className="search-wrap" data-popover="search">
            {overlay === 'search' ? (
              <Suspense fallback={<span>Search…</span>}>
                <SearchModal />
              </Suspense>
            ) : (
              <button
                className="search-trigger"
                aria-label="Search"
                onClick={() => setOverlay('search')}
              >
                <Search size={17} />
                <span>Search</span>
                <kbd>⌘K</kbd>
              </button>
            )}
          </div>
          <CurrencyMenu />
          <button
            className="icon"
            aria-label={'Switch to ' + (dark ? 'light' : 'dark') + ' mode'}
            onClick={() => setTheme(dark ? 'light' : 'dark')}
          >
            {dark ? <Moon /> : <Sun />}
          </button>
          <Link
            className="icon saved"
            aria-label={'Saved, ' + wishlist.length + ' items'}
            to="/wishlist"
          >
            <Bookmark fill={wishlist.length ? 'currentColor' : 'none'} />
            {wishlist.length > 0 && <small>({wishlist.length})</small>}
          </Link>
          <Link
            className="icon"
            to="/sign-in"
            aria-label={user ? 'Your account' : 'Sign in'}
          >
            <UserRound />
          </Link>
          <button
            className="icon bag-trigger"
            onClick={() => setOverlay('bag')}
            aria-label={'Bag, ' + count + ' items'}
          >
            <ShoppingCart />
            <small>({count})</small>
          </button>
          <button
            className="icon menu-trigger"
            aria-label="Open menu"
            onClick={() => setOverlay('mobile')}
          >
            <Equal />
          </button>
        </div>
      </header>
      {overlay === 'mobile' && <MobileMenu />}
      {overlay === 'bag' && <BagDrawer />}
    </>
  )
}
