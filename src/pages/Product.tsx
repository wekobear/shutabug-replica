import { createElement, Fragment, lazy, useState, type ReactNode } from 'react'
import { Bookmark, Box, Puzzle, Star } from 'lucide-react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { resolveAssetUrl } from '../lib/assets'
import { useData } from '../lib/data'
import { formatPrice } from '../lib/currency'
import { useStore } from '../state/store'
import PrintOptions, { optionFor } from '../components/product/PrintOptions'
import PuzzleCanvas from '../components/product/PuzzleCanvas'
import RoomPanel from '../components/product/RoomPanel'
import '../styles/product.css'

const WallPreview = lazy(() => import('../components/product/WallPreview'))

// Render the local Payload rich-text tree with its paragraph and emphasis structure.
function richText(node: unknown, key = 0): ReactNode {
  if (typeof node === 'string') return node
  if (!Array.isArray(node)) return null
  if (node[0] === '$' && typeof node[1] === 'string') {
    const tag = node[1]
    const children = richText(node[3]?.children)
    if (tag === 'br') return <br key={key} />
    return createElement(
      ['div', 'p', 'strong', 'em', 'ul', 'li', 'ol'].includes(tag)
        ? tag
        : 'span',
      { key },
      children,
    )
  }
  return node.map((child, i) => (
    <Fragment key={i}>{richText(child, i)}</Fragment>
  ))
}

export default function Product() {
  const { pathname, search } = useLocation()
  const { slug } = useParams()
  const entries = useData('search-index').entries
  const model = useData('pdp-beforethedayidie')
  const catalog = useData('shop-prints-catalog')
  const { addItem, currency, wishlist, toggleWishlist } = useStore()
  const [variant, setVariant] = useState(() =>
    model.variants.reduce((a, b) => (a.price < b.price ? a : b)),
  )
  const [count, setCount] = useState(500)
  const [quantity, setQuantity] = useState(1)
  const [expanded, setExpanded] = useState(false)
  const [room, setRoom] = useState(false)
  const [broken, setBroken] = useState(false)
  const href = pathname.startsWith('/product/')
    ? (entries.find(
        (row) => row.group === 'shop' && row.href.endsWith('/' + slug),
      )?.href ?? pathname)
    : pathname.replace(/\/$/, '')
  const entry = entries.find((row) => row.href === href)
  const [, , category, collectionId] = href.split('/')
  const puzzle = category === 'jigsaw-puzzles'
  const printHref = href.replace('/shop/jigsaw-puzzles/', '/shop/prints/')
  const puzzleHref = printHref.replace('/shop/prints/', '/shop/jigsaw-puzzles/')
  const runs = Object.entries(catalog.runs.byCollection)
  const group =
    runs.find(([key]) => key.toLowerCase() === collectionId?.toLowerCase()) ??
    runs.find(([, rows]) => rows.some((row) => row.href === printHref))
  const products = group?.[1] ?? []
  const item = products.find((row) => row.href === printHref)
  if (!item && !entry)
    return (
      <main className="page">
        <h1>Work not found</h1>
        <Link to="/shop">Browse the shop →</Link>
      </main>
    )
  // Retain the legacy direct links for the two unopened merchandise categories.
  if (!puzzle && category !== 'prints' && entry) {
    const image = resolveAssetUrl(entry.thumb)
    const saved = wishlist.some((row) => row.href === href)
    return (
      <main className="page product">
        <div className="product-art">
          <img src={image} alt={entry.title} />
          <button
            aria-pressed={saved}
            onClick={() => toggleWishlist({ href, title: entry.title, image })}
          >
            <Bookmark size={18} fill={saved ? 'currentColor' : 'none'} />
            {saved ? 'Saved' : 'Save'}
          </button>
        </div>
        <section>
          <Link to="/shop/all">← Shop</Link>
          <h1>{entry.title}</h1>
          <p>{entry.kind}</p>
          {entry.price !== null && (
            <>
              <h2>{formatPrice(entry.price, currency, true)}</h2>
              <button
                className="primary"
                onClick={() =>
                  addItem({
                    id: entry.id + '/base',
                    href,
                    title: entry.title,
                    image,
                    unitCents: entry.price!,
                    quantity: 1,
                    variant: entry.kind,
                  })
                }
              >
                Add to bag
              </button>
            </>
          )}
        </section>
      </main>
    )
  }
  const collection = catalog.collections.find((c) => c.slug === group?.[0])
  const title = item?.title ?? entry!.title
  const image = resolveAssetUrl(
    printHref === model.href
      ? model.localArtPath
      : (item?.image.src ?? entry?.thumb),
  )
  const details = Object.fromEntries(
    model.variantTypes.map((g) => [g.name, optionFor(g, variant)]),
  )
  const selectedSize = details.size!.value
  const params = new URLSearchParams(search)
  if (params.get('room') === '1')
    return (
      <WallPreview
        title={title}
        image={image}
        href={printHref}
        size={params.get('size') || selectedSize}
      />
    )
  const roomHref = new URL(printHref, window.location.origin)
  roomHref.searchParams.set('room', '1')
  roomHref.searchParams.set('size', selectedSize)
  const saved = { href, title, image }
  const isSaved = wishlist.some((row) => row.href === href)
  const price = puzzle ? (count === 500 ? 7900 : 9900) : variant.price
  const story = collection?.description ?? ''
  const preview =
    printHref === model.href
      ? model.paragraphs[0]
      : story.length <= 250
        ? story
        : story.slice(0, 250).replace(/\s+\S*$/, '')
  const cut = model.puzzleCuts.find((c) => c.pieces === count)!
  const frame = details.frame!.value
  const related = products.filter((p) => p.href !== printHref).slice(0, 4)
  const buy = () =>
    addItem({
      ...saved,
      id: href + '/' + (puzzle ? count : variant.id),
      unitCents: price,
      quantity,
      variant: puzzle
        ? count + ' piece jigsaw puzzle'
        : model.variantTypes
            .map((g) => optionFor(g, variant)?.label)
            .filter(Boolean)
            .join(' — '),
    })
  return (
    <main className="pdp">
      <div className="pdp-columns">
        <div className="pdp-preview">
          {puzzle ? (
            <PuzzleCanvas
              count={count}
              broken={broken}
              image={image}
              title={title}
            />
          ) : (
            <div
              className={
                'pdp-picture ' +
                frame +
                ' ' +
                (details.frameColour?.value ?? '')
              }
            >
              <img
                src={image}
                alt={printHref === model.href ? model.imageAlt : title}
              />
            </div>
          )}
          <div className="pdp-tools">
            <span>{puzzle ? count + ' pieces' : '1/1'}</span>
            <button
              onClick={() => (puzzle ? setBroken(!broken) : setRoom(true))}
              aria-pressed={puzzle ? broken : undefined}
            >
              <i>{puzzle ? <Puzzle size={16} /> : <Box size={16} />}</i>
              {puzzle
                ? broken
                  ? 'Put It Back Together'
                  : 'Break It Up'
                : 'View In Room'}
            </button>
            <button
              aria-label={isSaved ? 'Remove from saved' : 'Save ' + title}
              aria-pressed={isSaved}
              onClick={() => toggleWishlist(saved)}
            >
              <Bookmark size={20} fill={isSaved ? 'currentColor' : 'none'} />
            </button>
          </div>
        </div>
        <section className="pdp-details">
          <Link
            className="pdp-back"
            to={puzzle ? '/shop/jigsaw-puzzles' : '/shop/prints'}
          >
            ← {puzzle ? 'Jigsaw Puzzles' : 'Prints'}
          </Link>
          <h1>{puzzle ? title : (collection?.title ?? title)}</h1>
          {!puzzle && <h2>{title}</h2>}
          {story && (
            <p className="pdp-story">
              {expanded || story.length <= preview.length
                ? story
                : preview + ' ......'}{' '}
              {story.length > preview.length && (
                <button
                  aria-expanded={expanded}
                  onClick={() => setExpanded(!expanded)}
                >
                  {expanded ? 'Collapse −' : 'Read more +'}
                </button>
              )}
            </p>
          )}
          <div className="pdp-price" aria-live="polite">
            {formatPrice(price, currency, true)}
          </div>
          <p className="pdp-edition">
            <i>
              <Star size={14} fill="currentColor" />
            </i>
            {puzzle
              ? 'Cut to order in the studio'
              : 'Limited Edition of ' + model.edition}
          </p>
          <p className="pdp-tax">
            Shop prices exclude tax. Applicable tax is calculated from your
            delivery address and added at checkout.
          </p>
          {puzzle ? (
            <fieldset className="pdp-options">
              <legend>
                <b>Piece count:</b> {cut.builtDims}
              </legend>
              <div>
                {[500, 1000].map((n) => (
                  <button
                    key={n}
                    className="pdp-chip"
                    aria-pressed={count === n}
                    onClick={() => {
                      setCount(n)
                      setBroken(false)
                    }}
                  >
                    {n} piece jigsaw puzzle
                  </button>
                ))}
              </div>
            </fieldset>
          ) : (
            <PrintOptions
              groups={model.variantTypes}
              variants={model.variants}
              selected={variant}
              onSelect={setVariant}
              image={image}
            />
          )}
          <div className="pdp-buy">
            <div>
              <button
                disabled={quantity <= 1}
                aria-label="Decrease quantity"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
              >
                −
              </button>
              <output>{quantity}</output>
              <button
                aria-label="Increase quantity"
                onClick={() => setQuantity((q) => q + 1)}
              >
                +
              </button>
            </div>
            <button className="pdp-solid" onClick={buy}>
              Add to bag
            </button>
          </div>
          {model.drawers.map((drawer, i) => (
            <details className="pdp-drawer" key={drawer.label}>
              <summary>
                {puzzle && i === 0 ? 'Box & Pieces' : drawer.label}
              </summary>
              {puzzle && i === 0 ? (
                <p>
                  {count} interlocking pieces. {cut.builtDims}. Cut to order in
                  the studio.
                </p>
              ) : (
                richText(drawer.body)
              )}
            </details>
          ))}
          {!puzzle && (
            <section className="pdp-format">
              <h2>Get the collection</h2>
              <Link to={puzzleHref}>
                <PuzzleCanvas image={image} title={title} count={54} />
                <span>Jigsaw Puzzles</span>
              </Link>
            </section>
          )}
        </section>
      </div>
      {related.length > 0 && (
        <section className="pdp-related">
          <h2>You may also like</h2>
          <div>
            {related.map((row) => (
              <Link key={row.key} to={row.href}>
                <img
                  src={resolveAssetUrl(row.image.src)}
                  alt=""
                  loading="lazy"
                />
                <span>{row.title}</span>
                <small>Prints</small>
              </Link>
            ))}
          </div>
        </section>
      )}
      {room && (
        <RoomPanel
          href={roomHref.href}
          copy={model.roomPanel}
          onClose={() => setRoom(false)}
        />
      )}
    </main>
  )
}
