import { useEffect, useRef, useState } from 'react'
import { Bust } from '../components/info/Bust'
import { InkTrail } from '../components/info/InkTrail'
import { useData } from '../lib/data'
import { resolveAssetUrl } from '../lib/assets'
import { SelectedProjects } from './Projects'
import '../styles/info.css'

function ClientReel() {
  const {
    commissionedBy: { marks, bracketLocalPath, heading },
  } = useData('info-page')
  const [paused, setPaused] = useState(
    () => matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  const bracket = resolveAssetUrl(bracketLocalPath)
  return (
    <section className="client-reel" data-paused={paused}>
      <h2>{heading}</h2>
      <div className="client-window">
        <img className="client-bracket" src={bracket} alt="" />
        <div className="client-crop">
          {[0, 1].map((row) => {
            const logos = marks.filter((_, i) => i % 2 === row)
            return (
              <div className="client-track" key={row}>
                {[0, 1].map((copy) => (
                  <div
                    className="client-group"
                    key={copy}
                    aria-hidden={copy === 1 || undefined}
                  >
                    {logos.map((logo) => (
                      <span
                        role="img"
                        aria-label={logo.name}
                        key={logo.name}
                        style={{
                          maskImage:
                            'url(' + resolveAssetUrl(logo.localPath) + ')',
                          width: Math.min(101, (36 * logo.w) / logo.h),
                        }}
                      />
                    ))}
                  </div>
                ))}
              </div>
            )
          })}
        </div>
        <img className="client-bracket" src={bracket} alt="" />
      </div>
      <button
        onClick={() => setPaused(!paused)}
        aria-label={paused ? 'Resume the client reel' : 'Pause the client reel'}
      >
        {paused ? '▷' : 'Ⅱ'}
      </button>
    </section>
  )
}

function FeatureFilm() {
  const { featureVideo } = useData('info-page')
  const host = useRef<HTMLElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)
  useEffect(() => {
    function update() {
      const top = host.current!.getBoundingClientRect().top
      const amount = Math.max(
        0,
        Math.min(1, (top - innerHeight * 0.17) / (innerHeight * 0.8)),
      )
      host.current!.style.clipPath =
        'inset(0 ' + amount * 10 + '% round ' + amount * 64 + 'px)'
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])
  useEffect(() => {
    const film = video.current!
    if (playing || matchMedia('(prefers-reduced-motion: reduce)').matches)
      return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) void film.play().catch(() => {})
      else film.pause()
    })
    observer.observe(film)
    return () => observer.disconnect()
  }, [playing])
  function play() {
    const film = video.current!
    film.currentTime = 0
    film.muted = false
    setPlaying(true)
    void film.play().catch(() => setPlaying(false))
  }
  return (
    <section
      ref={host}
      className="info-film"
      aria-label={featureVideo.ariaLabel}
    >
      <video
        ref={video}
        src={resolveAssetUrl(featureVideo.previewMp4LocalPath)}
        poster={resolveAssetUrl(featureVideo.posterLocalPath)}
        aria-label={featureVideo.ariaLabel}
        playsInline
        loop={!playing}
        muted={!playing}
        controls={playing}
        preload="metadata"
        onEnded={() => setPlaying(false)}
      />
      {!playing && (
        <button onClick={play} aria-label={featureVideo.idleLabel}>
          Press
          <br />
          Play <span>▷</span>
        </button>
      )}
    </section>
  )
}

export function InfoPage() {
  const { hero, selectedInterviews, pressCta } = useData('info-page')
  const stage = useRef<HTMLElement>(null)
  useEffect(() => {
    function update() {
      const offset = Math.max(
        0,
        -stage.current!.getBoundingClientRect().top + 67,
      )
      const focus = Math.min(1, offset / (innerHeight * 0.43))
      stage.current!.style.setProperty('--focus', String(focus))
      stage.current!.style.setProperty('--offset', offset + 'px')
    }
    update()
    window.addEventListener('scroll', update, { passive: true })
    window.addEventListener('resize', update)
    return () => {
      window.removeEventListener('scroll', update)
      window.removeEventListener('resize', update)
    }
  }, [])
  return (
    <main className="info-page">
      <section className="info-stage" ref={stage}>
        <div className="info-sticky">
          <h1 className="info-name">
            {hero.nameLines.map((line) => (
              <span key={line}>{line}</span>
            ))}
          </h1>
          <Bust model={hero.headModelLocalPath} />
        </div>
        <div className="info-story">
          <div className="info-bio">
            {hero.bioParagraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
          <section className="info-interviews">
            <h2>{selectedInterviews.heading}</h2>
            {selectedInterviews.items.map((item) => (
              <a
                href={item.href}
                key={item.href}
                lang={item.lang}
                target={item.newTab ? '_blank' : undefined}
                rel={item.newTab ? 'noreferrer' : undefined}
              >
                {item.title}
              </a>
            ))}
          </section>
          <ClientReel />
        </div>
      </section>
      <section className="info-press">
        <h2>{pressCta.heading}</h2>
        <a href={pressCta.href}>{pressCta.email}</a>
      </section>
      <SelectedProjects />
      <FeatureFilm />
      <InkTrail />
    </main>
  )
}
