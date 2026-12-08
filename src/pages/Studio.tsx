import { useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { resolveAssetUrl } from '../lib/assets'
import { useData } from '../lib/data'
import { useStore } from '../state/store'
import { EmptyLine } from '../components/chrome/BagDrawer'
import '../styles/studio-pages.css'

function HangingPegs() {
  return (
    <svg
      className="studio-pegs"
      viewBox="0 0 526 195"
      fill="none"
      aria-hidden="true"
    >
      <path d="M0 5h526" stroke="currentColor" />
      {[90, 263, 436].map((x, i) => (
        <g key={x} transform={`translate(${x} 5)`}>
          <g className="peg-frame" style={{ animationDelay: `-${i * 1.7}s` }}>
            <path d="M0 0v19" stroke="currentColor" />
            <rect
              x="-67"
              y="19"
              width="134"
              height="168"
              stroke="var(--line)"
              strokeDasharray="3 2"
            />
          </g>
          <circle r="3" fill="var(--bg)" stroke="currentColor" />
        </g>
      ))}
    </svg>
  )
}

export function Auctions() {
  return (
    <main className="studio-listing">
      <header>
        <h1>Auctions</h1>
      </header>
      <section className="studio-auction" aria-labelledby="auction-state">
        <HangingPegs />
        <span className="meta">Empty pegs</span>
        <h2 id="auction-state">Nothing is up just now</h2>
        <p>
          One-offs, proofs and originals from the studio go up here now and
          then. The next lot will be announced before it opens, so keep an eye
          on this page.
        </p>
        <Link className="studio-link" to="/shop/prints">
          Have a look round the shop →
        </Link>
      </section>
    </main>
  )
}

export function Wishlist() {
  const { wishlist, toggleWishlist } = useStore()
  return (
    <main className="studio-listing">
      <header>
        <h1>Saved</h1>
        <p aria-live="polite">{wishlist.length} things put aside</p>
      </header>
      {wishlist.length ? (
        <div className="studio-saved-grid">
          {wishlist.map((item) => (
            <article key={item.href}>
              <Link to={item.href}>
                <img src={resolveAssetUrl(item.image, item.href)} alt="" />
                <h2>{item.title}</h2>
              </Link>
              <button
                aria-label={`Remove ${item.title} from saved`}
                onClick={() => toggleWishlist(item)}
              >
                Remove
              </button>
            </article>
          ))}
        </div>
      ) : (
        <div className="studio-saved-empty">
          <EmptyLine />
          <Link className="studio-link" to="/shop/prints">
            Explore the shop →
          </Link>
        </div>
      )}
    </main>
  )
}

type AccountMode = 'sign-in' | 'create' | 'forgot' | 'reset'
const accountCopy = {
  'sign-in': [
    'Sign in',
    'For your saved work, your orders, and anything waiting in the studio.',
    'Sign in',
  ],
  create: [
    'Create an account',
    'Keep your saved work together in the studio.',
    'Create account',
  ],
  forgot: [
    'Forgotten your password?',
    'Enter your email to reset your local studio session.',
    'Continue',
  ],
  reset: [
    'Reset password',
    'Choose a new password for this local session.',
    'Reset password',
  ],
}

export function SignIn() {
  const { user, signIn, signOut, wishlist } = useStore()
  const [mode, setMode] = useState<AccountMode>('sign-in')
  const [email, setEmail] = useState('')
  const [heading, introduction, submitLabel] = accountCopy[mode]
  return (
    <main className="studio-auth">
      {user ? (
        <>
          <h1>Your account</h1>
          <p>{user}</p>
          <Link className="studio-link" to="/wishlist">
            Saved ({wishlist.length}) →
          </Link>
          <button
            className="primary"
            onClick={() => {
              signOut()
              setMode('sign-in')
            }}
          >
            Sign out
          </button>
        </>
      ) : (
        <>
          <h1>{heading}</h1>
          <p>{introduction}</p>
          <form
            key={mode}
            onSubmit={(event) => {
              event.preventDefault()
              if (mode === 'forgot') setMode('reset')
              else {
                signIn(email)
                setMode('sign-in')
              }
            }}
          >
            <label>
              Email
              <input
                type="email"
                autoComplete="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            {mode !== 'forgot' && (
              <label>
                {mode === 'reset' ? 'New password' : 'Password'}
                <input
                  type="password"
                  required
                  autoComplete={
                    mode === 'sign-in' ? 'current-password' : 'new-password'
                  }
                />
              </label>
            )}
            {mode === 'sign-in' && (
              <button
                type="button"
                className="auth-forgot"
                onClick={() => setMode('forgot')}
              >
                Forgotten your password?
              </button>
            )}
            <button className="primary" type="submit">
              {submitLabel}
            </button>
          </form>
          <div className="auth-switch">
            {mode === 'sign-in' ? (
              <>
                New here?{' '}
                <button onClick={() => setMode('create')}>
                  Create an account
                </button>
                .
              </>
            ) : (
              <button onClick={() => setMode('sign-in')}>
                Back to sign in
              </button>
            )}
          </div>
        </>
      )}
    </main>
  )
}

export function Policy({ page }: { page?: string }) {
  const { type } = useParams()
  const slug = page ?? type
  const docs = useData('policies-html')
  const html =
    slug === 'shipping' || slug === 'terms' || slug === 'privacy'
      ? docs[slug]
      : ''
  const markup = useMemo(() => ({ __html: html }), [html])
  const ref = useRef<HTMLElement>(null)
  useEffect(() => {
    const article = ref.current
    if (!article) return
    const sections = Array.from(
      article.querySelectorAll<HTMLElement>('section[id]'),
    )
    const links = Array.from(
      article.querySelectorAll<HTMLAnchorElement>('nav a[href^="#"]'),
    )
    let frame = 0
    function update() {
      frame = 0
      const line = Math.max(100, window.innerHeight * 0.2)
      let current = sections[0]
      for (const section of sections) {
        if (section.getBoundingClientRect().top > line) break
        current = section
      }
      for (const link of links) {
        if (link.hash.slice(1) === current?.id)
          link.setAttribute('aria-current', 'location')
        else link.removeAttribute('aria-current')
      }
    }
    function queue() {
      if (!frame) frame = requestAnimationFrame(update)
    }
    const target = document.getElementById(window.location.hash.slice(1))
    if (target && article.contains(target))
      target.scrollIntoView({ behavior: 'instant' })
    update()
    window.addEventListener('scroll', queue, { passive: true })
    window.addEventListener('resize', queue)
    return () => {
      window.removeEventListener('scroll', queue)
      window.removeEventListener('resize', queue)
      cancelAnimationFrame(frame)
    }
  }, [slug])
  if (slug !== 'shipping' && slug !== 'terms' && slug !== 'privacy')
    return <Missing />
  return (
    <main
      className="studio-policy"
      ref={ref}
      dangerouslySetInnerHTML={markup}
    />
  )
}

export function Missing() {
  return (
    <main className="studio-missing">
      <div className="missing-wire" aria-hidden="true">
        <span>404</span>
      </div>
      <p className="meta">Nothing hangs here</p>
      <h1>This page never went up</h1>
      <p>The wire is empty</p>
      <nav aria-label="Find your way back">
        <Link to="/">Index</Link>
        <Link to="/portfolio">Portfolio</Link>
        <Link to="/shop/prints">Shop</Link>
      </nav>
    </main>
  )
}
