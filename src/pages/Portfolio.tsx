import { Link, useLocation, useNavigate } from 'react-router-dom'
import { useData } from '../lib/data'
import { resolveAssetUrl } from '../lib/assets'
import { PieceFace, WorkShelf } from '../components/studio/WorkShelf'
import { CaseGallery } from './Projects'
import { Missing } from './Studio'

export function PortfolioPage() {
  const data = useData('portfolio-entries')
  const entries = useData('search-index').entries
  const cases = useData('info-page').selectedProjects.cases
  const path = useLocation().pathname.replace(/\/$/, '')
  const navigate = useNavigate()
  if (path === '/portfolio')
    return (
      <main className="portfolio-shelf selected-works">
        <h1>{data.title}</h1>
        <WorkShelf
          works={data.entries}
          onOpen={(i) => navigate(data.entries[i].href)}
          shelf
        />
      </main>
    )
  const category = data.entries.find(
    (c) => path === c.href || path.startsWith(c.href + '/'),
  )
  if (!category) return <Missing />
  const works = entries.filter(
    (row) =>
      row.group === 'portfolio' && row.href.startsWith(category.href + '/'),
  )
  const project = works.find((row) => row.href === path)
  if (!project && category.href !== path) return <Missing />
  function artwork(href: string, thumb: string | null) {
    if (href === '/portfolio/murals/uber')
      return resolveAssetUrl('projects/uber-mural-detail.webp')
    const selected = cases.find((c) => c.href === href)
    if (selected?.face.kind === 'image')
      return resolveAssetUrl(selected.face.localPath)
    if (href.endsWith('/the-dance-of-shadows'))
      return resolveAssetUrl(
        'projects/the-song-of-godhunters-trilogy-face.webp',
      )
    const url = resolveAssetUrl(thumb)
    return url.endsWith('unavailable.svg') ? null : url
  }
  const study = cases.find((c) => c.href === path)
  const image = project && artwork(project.href, project.thumb)
  return (
    <main className="portfolio-pages">
      <header>
        <Link className="meta" to={project ? category.href : '/portfolio'}>
          ← {project ? category.title : 'Portfolio'}
        </Link>
        <h1>{project?.title ?? category.title}</h1>
        <p>
          {project?.href === '/portfolio/murals/uber'
            ? 'Mauris fermentum dictum congue. Vivamus sed porta risus ut laoreet leo. Aliquam aliquam id diam at tincidunt.'
            : project
              ? project.meta
              : category.countLabel}
        </p>
      </header>
      {project ? (
        <div className="portfolio-detail">
          {study ? (
            <CaseGallery project={study} />
          ) : image ? (
            <img src={image} alt={project.title} />
          ) : (
            <figure>
              <PieceFace piece={category.piece} />
              <figcaption>{category.title} · Collection preview</figcaption>
            </figure>
          )}
          <Link
            className="text-cta"
            to={works[(works.indexOf(project) + 1) % works.length].href}
          >
            Next work →
          </Link>
        </div>
      ) : (
        <>
          <div className="portfolio-category-face">
            <PieceFace piece={category.piece} />
          </div>
          <div className="portfolio-index">
            {works.map((work, i) => {
              const thumb = artwork(work.href, work.thumb)
              return (
                <Link to={work.href} key={work.id}>
                  <span className="meta">{String(i + 1).padStart(2, '0')}</span>
                  <h2>{work.title}</h2>
                  {thumb && <img src={thumb} alt="" loading="lazy" />}
                  <span>→</span>
                </Link>
              )
            })}
          </div>
        </>
      )}
    </main>
  )
}
