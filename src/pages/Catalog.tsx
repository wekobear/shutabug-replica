import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom'
import { resolveAssetUrl } from '../lib/assets'
import { useData } from '../lib/data'
import { formatPrice } from '../lib/currency'
import { useStore } from '../state/store'
import {
  CatalogueRow,
  EditorialList,
  type CatalogueItem,
} from '../components/gallery/IndexListView'
import {
  GallerySwitch,
  useGalleryMode,
} from '../components/gallery/GallerySwitch'
import ClotheslineScene from '../components/shop/ClotheslineScene'
import { Missing } from './Studio'

function PuzzleCatalogue() {
  const entries = useData('search-index').entries
  const { currency } = useStore()
  const puzzles = entries.filter(
    (entry) =>
      entry.href.startsWith('/shop/jigsaw-puzzles/') && entry.group === 'shop',
  )
  return (
    <main className="category-page">
      <Link className="text-cta" to="/shop/all">
        ← All wares
      </Link>
      <h1>Jigsaw Puzzles</h1>
      <div className="puzzle-catalogue">
        {puzzles.map((entry) => (
          <Link to={entry.href} key={entry.id}>
            <img loading="lazy" src={resolveAssetUrl(entry.thumb, entry.href)} alt="" />
            <h2>{entry.title}</h2>
            <small>{formatPrice(entry.price ?? 7900, currency)}</small>
          </Link>
        ))}
      </div>
    </main>
  )
}

function ShopCategories() {
  return (
    <main className="category-page">
      <h1>All wares</h1>
      <div className="wares-list">
        <Link to="/shop/prints">
          <h2>Prints</h2>
          <span>On paper, signed</span>
          <b>→</b>
        </Link>
        <Link to="/shop/jigsaw-puzzles">
          <h2>Jigsaw Puzzles</h2>
          <span>The same work, cut into card</span>
          <b>→</b>
        </Link>
        <div>
          <h2>Phone cases</h2>
          <small>Not open yet</small>
        </div>
        <div>
          <h2>Shirts</h2>
          <small>Not open yet</small>
        </div>
      </div>
    </main>
  )
}

function PrintCatalogue() {
  const catalog = useData('shop-prints-catalog')
  const { currency } = useStore()
  const { collection } = useParams()
  const [query] = useSearchParams()
  const slug = collection ?? query.get('collection')
  const [mode, setMode] = useGalleryMode()
  const current = catalog.collections.find(
    (item) => item.slug.toLowerCase() === slug?.toLowerCase(),
  )
  if (slug && !current) return <Missing />
  const runs: Record<string, typeof catalog.runs.byCollection.flow> =
    catalog.runs.byCollection
  const items: CatalogueItem[] = current
    ? runs[current.slug].map((item) => ({
        title: item.title,
        href: item.href,
        image: resolveAssetUrl(item.image.src, item.href),
        ratio: item.image.ratio,
        price: formatPrice(item.price, currency),
      }))
    : catalog.runs.covers.map((item) => ({
        title: item.title,
        href: item.href,
        image: resolveAssetUrl(item.image.src, item.href),
        ratio: item.image.ratio,
        caption: item.caption,
      }))
  return (
    <>
      <GallerySwitch mode={mode} onChange={setMode} />
      {mode === 'gallery' ? (
        <ClotheslineScene
          key={current?.slug ?? 'covers'}
          items={items}
          collection={current}
        />
      ) : (
        <EditorialList>
          <header className="shop-list-head">
            {current && <Link to="/shop/prints">← All collections</Link>}
            <h1>{current?.title ?? 'Prints'}</h1>
            {current && <p>{current.description}</p>}
          </header>
          {items.map((item) => (
            <CatalogueRow item={item} key={item.href} />
          ))}
        </EditorialList>
      )}
    </>
  )
}

export default function Catalog() {
  const category = useLocation().pathname.split('/')[2]
  if (category === 'all') return <ShopCategories />
  if (category === 'jigsaw-puzzles') return <PuzzleCatalogue />
  return category === 'prints' ? <PrintCatalogue /> : <Missing />
}
