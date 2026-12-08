import { lazy, Suspense } from 'react'
import {
  GallerySwitch,
  useGalleryMode,
} from '../components/gallery/GallerySwitch'
import IndexListView from '../components/gallery/IndexListView'

const RotundaScene = lazy(() => import('../components/gallery/RotundaScene'))

export default function Gallery() {
  const [mode, changeMode] = useGalleryMode()
  return (
    <>
      <GallerySwitch mode={mode} onChange={changeMode} />
      {mode === 'list' ? (
        <IndexListView />
      ) : (
        <Suspense
          fallback={
            <main className="room-loading" aria-label="Loading gallery" />
          }
        >
          <RotundaScene />
        </Suspense>
      )}
    </>
  )
}
