import { use } from 'react'
import type rotunda from '../../public/assets/data/home-rotunda.json'
import type catalog from '../../public/assets/data/shop-prints-catalog.json'
import type product from '../../public/assets/data/pdp-beforethedayidie.json'
import type info from '../../public/assets/data/info-page.json'
import type portfolio from '../../public/assets/data/portfolio-entries.json'
import type policies from '../../public/assets/data/policies-html.json'
import type fx from '../../public/assets/data/fx-rates.json'
import type manifest from '../../public/assets/data/asset-manifest.json'

export interface SearchEntry {
  id: string
  group: 'shop' | 'portfolio' | 'collections' | 'pages'
  title: string
  kind: string
  meta: string
  href: string
  terms: string
  tags?: { name: string; aliases: string[] }[]
  thumb: string | null
  price: number | null
  priced?: string
}
export type Collection = (typeof rotunda.collections)[number]
export type Print = Collection['prints'][number]
export type FxRates = typeof fx
interface DataFiles {
  'home-rotunda': typeof rotunda
  'shop-prints-catalog': typeof catalog
  'pdp-beforethedayidie': typeof product
  'info-page': typeof info
  'portfolio-entries': typeof portfolio
  'policies-html': typeof policies
  'search-index': { entries: SearchEntry[] }
  'fx-rates': FxRates
  'asset-manifest': typeof manifest
}
const requests = new Map<keyof DataFiles, Promise<unknown>>()

export function loadData<K extends keyof DataFiles>(
  key: K,
): Promise<DataFiles[K]> {
  if (!requests.has(key)) {
    requests.set(
      key,
      fetch('/assets/data/' + key + '.json')
        .then((response) => {
          if (!response.ok) throw new Error('Could not load ' + key)
          return response.json()
        })
        .catch((error) => {
          requests.delete(key)
          throw error
        }),
    )
  }
  return requests.get(key)! as Promise<DataFiles[K]>
}
export function useData<K extends keyof DataFiles>(key: K): DataFiles[K] {
  return use(loadData(key))
}
