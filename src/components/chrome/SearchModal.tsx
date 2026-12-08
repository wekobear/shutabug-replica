import { useEffect, useMemo, useRef, useState } from 'react'
import { Search, X } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { useData, type SearchEntry } from '../../lib/data'
import { resolveAssetUrl } from '../../lib/assets'
import { formatPrice } from '../../lib/currency'
import { useStore } from '../../state/store'
import { localRoute } from './navigation'

const groups = ['shop', 'portfolio', 'collections', 'pages'] as const
const normalize = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
function Highlight({ value, query }: { value: string; query: string }) {
  const at = normalize(value).indexOf(query)
  if (!query || at < 0) return <>{value}</>
  return (
    <>
      {value.slice(0, at)}
      <mark>{value.slice(at, at + query.length)}</mark>
      {value.slice(at + query.length)}
    </>
  )
}
export default function SearchModal() {
  const { entries } = useData('search-index')
  const { currency, setOverlay } = useStore()
  const [input, setInput] = useState('')
  const [selected, select] = useState(0)
  const [expanded, expand] = useState<string[]>([])
  const query = normalize(input.trim())
  const field = useRef<HTMLInputElement>(null)
  const navigate = useNavigate()
  const index = useMemo(
    () =>
      entries.map((entry) => {
        const tags = (entry.tags ?? []).map((tag) =>
          [tag.name, ...tag.aliases].join(' '),
        )
        return {
          entry,
          name: normalize(entry.title),
          text: normalize(
            [entry.title, entry.meta, entry.kind, entry.terms, ...tags].join(
              ' ',
            ),
          ),
        }
      }),
    [entries],
  )
  const results = useMemo(() => {
    const words = query.split(/\s+/)
    const scored = index
      .filter((row) => words.every((word) => row.text.includes(word)))
      .sort(
        (a, b) =>
          Number(b.name.includes(query)) - Number(a.name.includes(query)),
      )
    return groups.map((group) => {
      const all = scored.filter((row) => row.entry.group === group)
      const limit = expanded.includes(group)
        ? all.length
        : group === 'shop'
          ? 8
          : 4
      return {
        group,
        total: all.length,
        rows: all.slice(0, limit).map((row) => row.entry),
      }
    })
  }, [index, query, expanded])
  const visible = results.flatMap((group) => group.rows)
  useEffect(() => {
    field.current?.focus()
  }, [])
  useEffect(() => {
    document
      .getElementById('match-' + selected)
      ?.scrollIntoView({ block: 'nearest' })
  }, [selected])
  function meta(entry: SearchEntry) {
    const hit =
      query &&
      entry.tags?.find((tag) =>
        normalize([tag.name, ...tag.aliases].join(' ')).includes(query),
      )
    return hit ? entry.meta + ' · ' + hit.name : entry.meta
  }
  let position = 0
  return (
    <>
      <label className="search-input">
        <Search size={17} />
        <input
          ref={field}
          aria-label="Search the studio"
          placeholder="Search"
          value={input}
          onChange={(e) => {
            setInput(e.target.value)
            select(0)
            expand([])
          }}
          onKeyDown={(e) => {
            if (e.key === 'Escape' && input) {
              e.stopPropagation()
              setInput('')
              select(0)
              expand([])
            }
            if (!visible.length) return
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault()
              select(
                (i) =>
                  (i + (e.key === 'ArrowDown' ? 1 : -1) + visible.length) %
                  visible.length,
              )
            }
            if (e.key === 'Enter') {
              navigate(localRoute(visible[selected].href))
              setOverlay(null)
            }
          }}
        />
        <button aria-label="Close search" onClick={() => setOverlay(null)}>
          <X size={16} />
        </button>
      </label>
      <section className="popover search-results" aria-label="Search results">
        <div className="search-scroll">
          {results.map(
            ({ group, rows, total }) =>
              rows.length > 0 && (
                <section key={group}>
                  <header>
                    <span>{group}</span>
                    <button
                      title="Show all matches"
                      onClick={() => expand((old) => [...old, group])}
                    >
                      {rows.length} of {total}
                    </button>
                  </header>
                  {rows.map((entry) => {
                    const i = position++
                    return (
                      <Link
                        id={'match-' + i}
                        className={
                          'search-row ' + (i === selected ? 'selected' : '')
                        }
                        key={entry.id}
                        to={localRoute(entry.href)}
                        onClick={() => setOverlay(null)}
                      >
                        {(entry.thumb || entry.group === 'shop') && (
                          <img
                            src={resolveAssetUrl(entry.thumb, entry.href)}
                            alt=""
                          />
                        )}
                        <span className="search-copy">
                          <span>
                            <Highlight value={entry.title} query={query} />
                          </span>
                          <small>
                            <Highlight value={meta(entry)} query={query} />
                          </small>
                        </span>
                        {entry.price !== null && (
                          <small className="row-price">
                            {entry.priced === 'from' && 'from '}
                            {formatPrice(entry.price, currency)}
                          </small>
                        )}
                      </Link>
                    )
                  })}
                </section>
              ),
          )}
          {!visible.length && (
            <p className="empty-search">No matches for “{input}”.</p>
          )}
        </div>
        <div className="search-keys">
          <kbd>↑</kbd>
          <kbd>↓</kbd> to move <kbd>↵</kbd> to open <kbd>esc</kbd> to clear
        </div>
      </section>
    </>
  )
}
