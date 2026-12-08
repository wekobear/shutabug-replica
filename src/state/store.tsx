import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react'
import { isCurrency, type Currency } from '../lib/currency'

export interface SavedItem {
  href: string
  title: string
  image: string
}
export interface BagItem extends SavedItem {
  id: string
  unitCents: number
  quantity: number
  variant?: string
  size?: string
  frame?: string
  cut?: string
}
type Overlay = 'bag' | 'search' | 'help' | 'currency' | 'mobile' | null
interface Persisted {
  currency: Currency
  bag: BagItem[]
  wishlist: SavedItem[]
  user: string | null
  theme: 'light' | 'dark' | null
}
const initial: Persisted = {
  currency: 'USD',
  bag: [],
  wishlist: [],
  user: null,
  theme: null,
}
const key = 'shutabug.studio.v1'
function validItem(value: unknown): value is SavedItem {
  if (!value || typeof value !== 'object') return false
  const item = value as Partial<SavedItem>
  return (
    typeof item.href === 'string' &&
    /^\/(?!\/)/.test(item.href) &&
    typeof item.title === 'string' &&
    typeof item.image === 'string'
  )
}
function read(): Persisted {
  try {
    const data = JSON.parse(localStorage.getItem(key) || '{}')
    return {
      currency: isCurrency(data.currency) ? data.currency : 'USD',
      bag: Array.isArray(data.bag)
        ? data.bag.filter(
            (item: BagItem) =>
              validItem(item) &&
              typeof item.id === 'string' &&
              Number.isSafeInteger(item.quantity) &&
              item.quantity > 0 &&
              Number.isSafeInteger(item.unitCents) &&
              item.unitCents >= 0,
          )
        : [],
      wishlist: Array.isArray(data.wishlist)
        ? data.wishlist.filter(validItem)
        : [],
      user: typeof data.user === 'string' ? data.user : null,
      theme: ['light', 'dark'].includes(data.theme) ? data.theme : null,
    }
  } catch {
    return initial
  }
}
function useStoreValue() {
  const [state, setState] = useState(read)
  const [overlay, setOverlay] = useState<Overlay>(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(key + '.overlay') || 'null')
      const supported = ['bag', 'search', 'help', 'currency', 'mobile']
      if (saved?.path === location.pathname && supported.includes(saved.name)) {
        if (saved.name === 'mobile' && !matchMedia('(max-width:720px)').matches)
          return null
        return saved.name
      }
    } catch {
      /* Start with the page unobscured when storage is unavailable. */
    }
    return null
  })
  useEffect(() => {
    try {
      localStorage.setItem(
        key + '.overlay',
        JSON.stringify({ path: location.pathname, name: overlay }),
      )
    } catch {
      /* Storage is optional. */
    }
  }, [overlay])
  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(state))
    } catch {
      /* Browsing with storage disabled. */
    }
  }, [state])
  const patch = (change: Partial<Persisted>) =>
    setState((old) => ({ ...old, ...change }))
  return {
    ...state,
    overlay,
    setOverlay,
    setCurrency: (currency: Currency) => patch({ currency }),
    setTheme: (theme: 'light' | 'dark') => patch({ theme }),
    signIn: (email: string) => patch({ user: email.trim() }),
    signOut: () => patch({ user: null }),
    count: state.bag.reduce((sum, item) => sum + item.quantity, 0),
    addItem(item: BagItem) {
      if (!Number.isSafeInteger(item.quantity) || item.quantity < 1) return
      setState((old) => ({
        ...old,
        bag: old.bag.some((row) => row.id === item.id)
          ? old.bag.map((row) =>
              row.id === item.id
                ? { ...row, quantity: row.quantity + item.quantity }
                : row,
            )
          : [...old.bag, item],
      }))
      setOverlay('bag')
    },
    updateQuantity(id: string, quantity: number) {
      if (quantity < 1 || !Number.isSafeInteger(quantity)) return
      setState((old) => ({
        ...old,
        bag: old.bag.map((row) => (row.id === id ? { ...row, quantity } : row)),
      }))
    },
    removeItem: (id: string) =>
      setState((old) => ({
        ...old,
        bag: old.bag.filter((row) => row.id !== id),
      })),
    clearBag: () => patch({ bag: [] }),
    toggleWishlist(item: SavedItem) {
      setState((old) => ({
        ...old,
        wishlist: old.wishlist.some((row) => row.href === item.href)
          ? old.wishlist.filter((row) => row.href !== item.href)
          : [...old.wishlist, item],
      }))
    },
  }
}
const Store = createContext<ReturnType<typeof useStoreValue> | null>(null)
export function StoreProvider({ children }: { children: ReactNode }) {
  return <Store.Provider value={useStoreValue()}>{children}</Store.Provider>
}
export function useStore() {
  const state = useContext(Store)
  if (!state) throw new Error('StoreProvider required')
  return state
}
