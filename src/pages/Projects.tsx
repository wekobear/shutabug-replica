import { Link } from 'react-router-dom'
import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import type infoData from '../../public/assets/data/info-page.json'
import { WorkShelf, PieceFace } from '../components/studio/WorkShelf'
import { resolveAssetUrl } from '../lib/assets'
import { useData } from '../lib/data'

type Project = (typeof infoData.selectedProjects.cases)[number]
interface Column {
  id: string
  blockType: string
  media?: { alt: string; url: string }
  body?: {
    root: { children: { children: { type: string; text?: string }[] }[] }
  }
}
export function CaseGallery({ project }: { project: Project }) {
  const collections = useData('home-rotunda').collections
  const isFootball = project.href.includes('collection=the-beautiful-game')
  const prints = isFootball
    ? (collections.find((c) => c.slug === 'the-beautiful-game')?.prints ?? [])
    : []
  const isAfricana = project.info.title === 'Africana'
  function columnContent(col: Column, row: number) {
    if (col.body)
      return (
        <div className="case-copy">
          {col.body.root.children.map((para, i) => (
            <p key={i}>
              {para.children.map((node, j) =>
                node.type === 'linebreak' ? <br key={j} /> : node.text,
              )}
            </p>
          ))}
        </div>
      )
    if (col.blockType === 'infoEmbed')
      return <PieceFace piece={project} controls />
    if (!col.media) return null
    let path = resolveAssetUrl(col.media.url)
    let alt = col.media.alt
    if (path.endsWith('unavailable.svg')) {
      if (isAfricana && row === 0)
        path = resolveAssetUrl('projects/africana-wordmark.webp')
      else if (
        (isAfricana && row === 1) ||
        (project.kind === 'book' && !isAfricana)
      ) {
        path = resolveAssetUrl(project.face.localPath)
        alt = project.title + ' cover'
      } else return null
    }
    return <img loading="lazy" src={path} alt={alt} />
  }
  return (
    <div className="case-gallery">
      {project.info.rows.map((row, index) => {
        const rendered = row.columns
          .map((col) => ({ id: col.id, node: columnContent(col, index) }))
          .filter((c) => c.node)
        return (
          rendered.length > 0 && (
            <div className="case-row" key={row.id}>
              {rendered.map((c) => (
                <Fragment key={c.id}>{c.node}</Fragment>
              ))}
            </div>
          )
        )
      })}
      {prints.length > 0 && (
        <div className="case-prints">
          {prints.map((print) => (
            <img
              key={print.href}
              src={resolveAssetUrl(print.localPath)}
              loading="lazy"
              alt={print.title}
            />
          ))}
        </div>
      )}
      <p className="meta case-format">
        {project.kind === 'book'
          ? 'Book cover'
          : project.kind === 'screen'
            ? 'Animation'
            : 'Print series'}
        {project.title !== project.info.title && ' · ' + project.title}
      </p>
      <a
        className="text-cta"
        href={project.info.link.href}
        target="_blank"
        rel="noreferrer"
      >
        {project.info.link.label} ↗
      </a>
    </div>
  )
}
function CaseDialog({
  project,
  dismiss,
}: {
  project: Project
  dismiss: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const dialog = ref.current!
    const focus = document.activeElement
    const restoreOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    dialog.showModal()
    return () => {
      dialog.close()
      document.body.style.overflow = restoreOverflow
      if (focus instanceof HTMLElement) focus.focus({ preventScroll: true })
    }
  }, [])
  return (
    <dialog
      ref={ref}
      className="case-dialog"
      aria-labelledby="case-title"
      onCancel={dismiss}
      onClick={(e) => {
        if (e.target === e.currentTarget) dismiss()
      }}
    >
      <button className="case-close" onClick={dismiss} autoFocus>
        Close
      </button>
      <article className="case-sheet">
        <h2 id="case-title">{project.info.title}</h2>
        <CaseGallery project={project} />
      </article>
    </dialog>
  )
}
export function SelectedProjects() {
  const data = useData('info-page').selectedProjects
  const works = useMemo(
    () => data.cases.map((piece) => ({ title: piece.title, piece })),
    [data],
  )
  const [selection, select] = useState<number | null>(null)
  return (
    <section className="selected-works" aria-labelledby="selected-projects">
      <h2 id="selected-projects">{data.heading}</h2>
      <WorkShelf works={works} onOpen={select} />
      <Link className="text-cta" to="/portfolio">
        See more ↗
      </Link>
      {selection !== null && (
        <CaseDialog
          project={data.cases[selection]}
          dismiss={() => select(null)}
        />
      )}
    </section>
  )
}
