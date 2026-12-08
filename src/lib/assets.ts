import { loadData } from './data'

declare const __LOCAL_ASSET_PATHS__: string[]
const available = new Set(__LOCAL_ASSET_PATHS__)
const exact = new Map<string, string>()
const media = new Map<string, string>()
const names = new Map<string, string>()
const collections = new Map<string, string[]>()
const fallback = 'brand/unavailable.svg'

function stem(path: string) {
  return (path.split('/').pop() ?? '')
    .replace(/\.[^.]+$/, '')
    .replace(/-\d+x\d+$/i, '')
    .normalize('NFKD')
    .replace(/[^a-z0-9]/gi, '')
    .toLowerCase()
}
function mediaId(path: string) {
  return path.match(/\/media\/(md_[^/]+)\//)?.[1]
}
function decoded(input: string) {
  try {
    return decodeURIComponent(input)
  } catch {
    return input
  }
}
for (const path of [...available].sort()) {
  if (path.startsWith('artworks/')) {
    const [collection, work] = path.slice('artworks/'.length).split('--')
    if (work) {
      const members = collections.get(collection) ?? []
      members.push(path)
      collections.set(collection, members)
    }
    names.set(stem(path), path)
    names.set(stem(path.split('--').at(-1)!), path)
  }
}
export async function initializeAssets() {
  const manifest = await loadData('asset-manifest')
  for (const { url, rel_path } of manifest) {
    if (!available.has(rel_path)) continue
    exact.set(url, rel_path)
    const id = mediaId(url)
    if (id && !media.has(id)) media.set(id, rel_path)
    if (rel_path.startsWith('artworks/'))
      names.set(stem(decoded(url)), rel_path)
  }
}
export function resolveAssetUrl(urlOrPath?: string | null, href = ''): string {
  const input = urlOrPath?.trim() ?? ''
  const path = decoded(input.split(/[?#]/)[0]).replace(
    /^(?:\.?\/?(?:research\/|public\/)?assets\/)/,
    '',
  )
  const exactPath = available.has(path)
    ? path
    : (exact.get(input) ?? media.get(mediaId(input) ?? ''))
  if (exactPath && exactPath !== fallback) return '/assets/' + exactPath

  const route = href
    .toLowerCase()
    .match(/^\/shop\/(?:prints|jigsaw-puzzles)\/([^/?#]+)(?:\/([^/?#]+))?/)
  if (route) {
    const collection = route[1] === 's' ? 'star-signs' : route[1]
    const members = collections.get(collection)
    if (members?.length) {
      const slug = route[2] ?? ''
      const sameWork = members.find((member) => {
        const name = stem(member.split('--')[1])
        return name === stem(path) || name === stem(slug)
      })
      let hash = 0
      for (const char of slug)
        hash = (Math.imul(hash, 31) + char.charCodeAt(0)) >>> 0
      return '/assets/' + (sameWork ?? members[hash % members.length])
    }
  }
  return '/assets/' + (names.get(stem(path)) ?? fallback)
}
