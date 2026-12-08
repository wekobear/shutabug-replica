import { useEffect, useRef, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { useData } from '../../lib/data'
import { resolveAssetUrl } from '../../lib/assets'
import '../../styles/catalog.css'

export interface CatalogueItem {
  title: string
  href: string
  image: string
  ratio: number
  caption?: string
  price?: string
}

/** One observer serves the full catalogue and releases each revealed image. */
export function EditorialList({ children }: { children: ReactNode }) {
  const container = useRef<HTMLElement>(null)
  useEffect(() => {
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed')
          observer.unobserve(entry.target)
        }
      }
    })
    container.current
      ?.querySelectorAll('.catalogue-image')
      .forEach((el) => observer.observe(el))
    return () => observer.disconnect()
  }, [children])
  return (
    <main ref={container} className="editorial-list">
      {children}
    </main>
  )
}

export function CatalogueRow({ item }: { item: CatalogueItem }) {
  return (
    <Link className="catalogue-row" to={item.href}>
      <img
        className="catalogue-image"
        src={item.image}
        style={{ aspectRatio: item.ratio }}
        loading="lazy"
        alt=""
      />
      <div className="catalogue-label">
        <span>{item.title}</span>
        {item.caption && <small>{item.caption}</small>}
      </div>
      {item.price && <span className="catalogue-price">{item.price}</span>}
      <span aria-hidden="true" className="catalogue-arrow">
        →
      </span>
    </Link>
  )
}

export default function IndexListView() {
  const { collections } = useData('home-rotunda')
  return (
    <EditorialList>
      {collections.map((collection) => (
        <section className="catalogue-section" key={collection.slug}>
          <header>
            <h2>{collection.title}</h2>
            <small>{collection.count} prints</small>
            <Link to={'/shop/prints/' + collection.slug}>
              All {collection.count} →
            </Link>
          </header>
          {collection.prints.map((print) => (
            <CatalogueRow
              key={print.href}
              item={{
                ...print,
                image: resolveAssetUrl(print.localPath ?? print.src),
                caption: collection.title,
              }}
            />
          ))}
        </section>
      ))}
    </EditorialList>
  )
}
