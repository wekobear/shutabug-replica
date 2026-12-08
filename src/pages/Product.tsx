import { useState } from 'react'
import { Bookmark } from 'lucide-react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { resolveAssetUrl } from '../lib/assets'
import { useData } from '../lib/data'
import { formatPrice } from '../lib/currency'
import { useStore } from '../state/store'

export default function Product() {
  const { pathname } = useLocation()
  const { slug } = useParams()
  const entries = useData('search-index').entries
  const pdp = useData('pdp-beforethedayidie')
  const { addItem, currency, wishlist, toggleWishlist } = useStore()
  const [variantId, select] = useState<number | null>(null)
  const item =
    entries.find((row) => row.href === pathname) ??
    (pathname.startsWith('/product/')
      ? entries.find(
          (row) => row.group === 'shop' && row.href.endsWith('/' + slug),
        )
      : undefined)
  if (!item)
    return (
      <main className="page">
        <h1>Work not found</h1>
        <Link to="/shop">Browse the shop →</Link>
      </main>
    )
  const full = item.href === pdp.href
  const variants = full
    ? [...pdp.variants].sort((a, b) => a.price - b.price)
    : []
  const variant = variants.find((v) => v.id === variantId) ?? variants[0]
  const labels = (ids: number[]) =>
    Object.fromEntries(
      pdp.variantTypes.map((type) => [
        type.name,
        type.options.find((o) => ids.includes(o.id))?.label,
      ]),
    )
  const selected = variant ? labels(variant.optionIds) : {}
  const saved = {
    href: item.href,
    title: item.title,
    image: resolveAssetUrl(full ? pdp.localArtPath : item.thumb),
  }
  const price = variant?.price ?? item.price
  const isSaved = wishlist.some((row) => row.href === item.href)
  return (
    <main className="product page">
      <div className="product-art">
        <img src={saved.image} alt={item.title} />
        <button aria-pressed={isSaved} onClick={() => toggleWishlist(saved)}>
          <Bookmark size={18} fill={isSaved ? 'currentColor' : 'none'} />
          {isSaved ? 'Saved' : 'Save'}
        </button>
      </div>
      <section>
        <Link className="text-cta" to="/shop">
          ← Shop
        </Link>
        <p className="meta">{item.meta}</p>
        <h1>{item.title}</h1>
        {full && <p>{pdp.paragraphs[0]}</p>}
        {price !== null && <h2>{formatPrice(price, currency, true)}</h2>}
        {full && (
          <label className="variant-select">
            Print edition
            <select
              value={variant.id}
              onChange={(e) => select(Number(e.target.value))}
            >
              {variants.map((v) => (
                <option key={v.id} value={v.id}>
                  {Object.values(labels(v.optionIds))
                    .filter(Boolean)
                    .join(' · ')}
                </option>
              ))}
            </select>
          </label>
        )}
        {price !== null && (
          <button
            className="primary"
            onClick={() =>
              addItem({
                ...saved,
                id: item.id + '/' + (variant?.id ?? 'base'),
                unitCents: price,
                quantity: 1,
                variant: [selected.material ?? item.kind, selected.signature]
                  .filter(Boolean)
                  .join(' — '),
                size: selected.size,
                frame: [selected.frame, selected.frameColour]
                  .filter(Boolean)
                  .join(' — '),
              })
            }
          >
            Add to bag
          </button>
        )}
      </section>
    </main>
  )
}
