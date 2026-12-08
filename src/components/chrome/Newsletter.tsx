import { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { ArrowRight, X } from 'lucide-react'

const storageKey = 'shuta-newsletter'
type Status = 'waiting' | 'open' | 'posted' | 'closed'

export default function Newsletter() {
  const { pathname } = useLocation()
  const [status, setStatus] = useState<Status>(() => {
    try {
      return localStorage.getItem(storageKey) ? 'closed' : 'waiting'
    } catch {
      return 'waiting'
    }
  })
  const excluded = /^\/(sign-?in|checkout|account)(\/|$)/.test(pathname)

  useEffect(() => {
    if (excluded || (status !== 'waiting' && status !== 'posted')) return
    const timer = window.setTimeout(
      () => {
        setStatus(status === 'waiting' ? 'open' : 'closed')
      },
      status === 'waiting' ? 6000 : 3200,
    )
    return () => window.clearTimeout(timer)
  }, [status, excluded])

  const [obscured, setObscured] = useState(true)
  useEffect(() => {
    if (excluded || status === 'waiting' || status === 'closed') return
    function check() {
      const targets = document.querySelectorAll('.info-film, .site-footer')
      setObscured(Array.from(targets).some((target) => {
        const rect = target.getBoundingClientRect()
        return rect.top < innerHeight + 16 && rect.bottom > 0
      }))
    }
    check()
    const resize = new ResizeObserver(check)
    resize.observe(document.body)
    window.addEventListener('scroll', check, { passive: true })
    window.addEventListener('resize', check)
    return () => {
      resize.disconnect()
      window.removeEventListener('scroll', check)
      window.removeEventListener('resize', check)
    }
  }, [excluded, pathname, status])

  function finish(next: 'posted' | 'closed') {
    try {
      localStorage.setItem(
        storageKey,
        next === 'posted' ? 'subscribed' : 'dismissed',
      )
    } catch {
      /* Keep the form usable without persistent storage. */
    }
    setStatus(next)
  }

  if (excluded || status === 'waiting' || status === 'closed') return null
  return (
    <aside className={'postcard ' + status} aria-label="Newsletter" inert={obscured} data-obscured={obscured}>
      <div className="postcard-leaf postcard-heading">
        <small className="meta">Newsletter</small>
        <button
          aria-label="Dismiss newsletter"
          onClick={() => finish('closed')}
        >
          <X size={16} />
        </button>
        <h2>
          {status === 'posted' ? 'You’re on the list' : 'Postcards from Lagos'}
        </h2>
      </div>
      <div className="postcard-leaf postcard-message" role="status">
        {status === 'posted'
          ? 'Thank you. The next postcard will find you.'
          : 'New drops, auctions and work in progress, a few times a year. Nothing else.'}
      </div>
      <div className="postcard-leaf postcard-address">
        {status === 'open' && (
          <form
            onSubmit={(event) => {
              event.preventDefault()
              finish('posted')
            }}
          >
            <input
              type="email"
              aria-label="Email address"
              placeholder="Email address"
              autoComplete="email"
              required
            />
            <button aria-label="Subscribe">
              <ArrowRight size={18} />
            </button>
          </form>
        )}
      </div>
    </aside>
  )
}
