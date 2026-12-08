import { Link, useParams, useSearchParams } from 'react-router-dom'
import { resolveAssetUrl } from '../lib/assets'
import { useData } from '../lib/data'
import { formatPrice } from '../lib/currency'
import { useStore } from '../state/store'

export default function Catalog({
  index = false,
  shop = false,
}: {
  index?: boolean
  shop?: boolean
}) {
  const catalog = useData('shop-prints-catalog')
  const entries = useData('search-index').entries
  const { currency } = useStore()
  const { collection, category } = useParams()
  const [params, setParams] = useSearchParams()
  const slug = collection ?? params.get('collection')
  const current = catalog.collections.find((c) => c.slug === slug)
  const list = params.get('view') === 'list'
  const filters = (entry: (typeof entries)[number]) =>
    entry.group === 'shop' &&
    entry.href.startsWith(
      '/shop/' + (category ?? 'prints') + '/' + (slug ? slug + '/' : ''),
    )
  const rows =
    current || category
      ? entries.filter(filters).map((entry) => ({
          title: entry.title,
          href: entry.href,
          image: entry.thumb,
          note:
            entry.price !== null
              ? formatPrice(entry.price, currency)
              : entry.kind,
        }))
      : catalog.runs.covers.map((cover) => ({
          title: cover.title,
          href: cover.href,
          image: cover.image.src,
          note: cover.caption,
        }))
  return (
    <main className="catalog page">
      <header className="page-heading">
        <div>
          {current && (
            <Link className="text-cta" to="/shop/prints">
              ← All collections
            </Link>
          )}
          <h1>
            {current?.title ??
              (slug
                ? 'Collection not found'
                : index
                  ? 'Index'
                  : (category?.replaceAll('-', ' ') ??
                    (shop ? 'Shop' : 'Prints')))}
          </h1>
          {current && <p>{current.description}</p>}
        </div>
        {index && (
          <div className="view-switch static">
            <button aria-pressed={!list} onClick={() => setParams({})}>
              Grid
            </button>
            <button
              aria-pressed={list}
              onClick={() => setParams({ view: 'list' })}
            >
              List
            </button>
          </div>
        )}
      </header>
      {shop && (
        <nav className="category-links">
          <Link to="/shop/prints">Prints</Link>
          <Link to="/shop/jigsaw-puzzles">Jigsaw puzzles</Link>
          <Link to="/shop/shirts">T-shirts</Link>
          <Link to="/shop/cases">Phone cases</Link>
        </nav>
      )}
      {(!slug || current) && (
        <div className={'art-grid ' + (list ? 'list' : '')}>
          {rows.map((row) => (
            <Link key={row.href} to={row.href}>
              <img loading="lazy" src={resolveAssetUrl(row.image)} alt="" />
              <div>
                <h2>{row.title}</h2>
                <span className="meta">{row.note}</span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </main>
  )
}
