import { useState } from 'react'
import { Link, useLocation, useParams } from 'react-router-dom'
import { resolveAssetUrl } from '../lib/assets'
import { useData } from '../lib/data'
import { useStore } from '../state/store'
import { EmptyLine } from '../components/chrome/BagDrawer'

export function Info() {
  const { hero, featureVideo } = useData('info-page')
  return (
    <main className="page info">
      <h1>
        {hero.nameLines.map((line) => (
          <span key={line}>{line}</span>
        ))}
      </h1>
      <div>
        <p>{hero.bioParagraphs[0]}</p>
        <video
          controls
          preload="none"
          playsInline
          poster={resolveAssetUrl(featureVideo.posterLocalPath)}
          src={resolveAssetUrl(featureVideo.previewMp4LocalPath)}
        />
      </div>
    </main>
  )
}
export function Portfolio() {
  const data = useData('portfolio-entries')
  const entries = useData('search-index').entries
  const { pathname } = useLocation()
  const project = entries.find(
    (e) => e.group === 'portfolio' && e.href === pathname,
  )
  const category = data.entries.find((e) => e.href === pathname)
  const works = category
    ? entries.filter((e) => e.href.startsWith(category.href + '/'))
    : []
  return (
    <main className="page">
      <h1>{project?.title ?? category?.title ?? 'Portfolio'}</h1>
      {project ? (
        <img
          className="portfolio-art"
          src={resolveAssetUrl(project.thumb)}
          alt={project.title}
        />
      ) : (
        <div className="art-grid">
          {category
            ? works.map((row) => (
                <Link to={row.href} key={row.id}>
                  <img src={resolveAssetUrl(row.thumb)} alt="" />
                  <h2>{row.title}</h2>
                </Link>
              ))
            : data.entries.map((row) => (
                <Link to={row.href} key={row.slug}>
                  {row.piece.face.kind === 'video' ? (
                    <video
                      muted
                      playsInline
                      preload="metadata"
                      src={resolveAssetUrl(row.piece.face.localPath)}
                    />
                  ) : (
                    <img
                      src={resolveAssetUrl(row.piece.face.localPath)}
                      alt=""
                    />
                  )}
                  <h2>{row.title}</h2>
                  <span className="meta">{row.countLabel}</span>
                </Link>
              ))}
        </div>
      )}
    </main>
  )
}
export function Auctions() {
  return (
    <main className="page centered">
      <span className="meta">Auctions</span>
      <EmptyLine />
      <h1>Empty pegs</h1>
      <p>There are no open auctions.</p>
      <Link className="text-cta" to="/shop">
        Explore the shop →
      </Link>
    </main>
  )
}
export function Wishlist() {
  const { wishlist, toggleWishlist } = useStore()
  return (
    <main className="page">
      <h1>Saved</h1>
      <p className="meta">
        {wishlist.length} {wishlist.length === 1 ? 'thing' : 'things'} put aside
      </p>
      {wishlist.length ? (
        <div className="art-grid">
          {wishlist.map((item) => (
            <article key={item.href}>
              <Link to={item.href}>
                <img src={resolveAssetUrl(item.image)} alt="" />
                <h2>{item.title}</h2>
              </Link>
              <button className="text-cta" onClick={() => toggleWishlist(item)}>
                Remove
              </button>
            </article>
          ))}
        </div>
      ) : (
        <Link className="text-cta" to="/shop">
          Explore the shop →
        </Link>
      )}
    </main>
  )
}
export function SignIn() {
  const { user, signIn, signOut } = useStore()
  const [email, setEmail] = useState('')
  return (
    <main className="page centered">
      <div className="account">
        <span className="meta">Studio account · local demo</span>
        <h1>{user ? 'Your account' : 'Sign in'}</h1>
        {user ? (
          <>
            <p>{user}</p>
            <button className="primary" onClick={signOut}>
              Sign out
            </button>
          </>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault()
              signIn(email)
            }}
          >
            <label>
              Email address
              <input
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            <button className="primary">Sign in</button>
          </form>
        )}
      </div>
    </main>
  )
}
export function Policy({ page }: { page?: string }) {
  const params = useParams()
  const type = page ?? params.type
  const docs = useData('policies-html')
  if (type !== 'shipping' && type !== 'terms' && type !== 'privacy')
    return <Missing />
  // These three HTML documents ship with the app. Keep their section anchors intact.
  return (
    <main
      className="page policy"
      dangerouslySetInnerHTML={{
        __html: docs[type].replace(
          /href="\/(shipping|terms|privacy)(?=["#])/g,
          'href="/policies/$1',
        ),
      }}
    />
  )
}
export function Missing() {
  return (
    <main className="page centered">
      <h1>Page not found</h1>
      <Link className="text-cta" to="/">
        Return to the gallery →
      </Link>
    </main>
  )
}
