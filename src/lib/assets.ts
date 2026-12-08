import { loadData } from './data'

declare const __LOCAL_ASSET_PATHS__: string[]
const available = new Set(__LOCAL_ASSET_PATHS__)
const exact = new Map<string, string>()
const media = new Map<string, string>()
const names = new Map<string, string>()
const fallback =
  'artworks/its-2008-and-youre-watching-mtv--beforethedayidie.webp'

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
for (const path of available) {
  if (path.startsWith('artworks/')) {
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
export function resolveAssetUrl(urlOrPath?: string | null): string {
  const input = urlOrPath?.trim() ?? ''
  const path = decoded(input.split(/[?#]/)[0]).replace(
    /^(?:\.?\/?(?:research\/|public\/)?assets\/)/,
    '',
  )
  const result = available.has(path)
    ? path
    : (exact.get(input) ??
      media.get(mediaId(input) ?? '') ??
      names.get(stem(path)) ??
      fallback)
  return '/assets/' + result
}
