export const navigation = [
  ['Gallery', '/'],
  ['Index', '/index'],
  ['Shop', '/shop'],
  ['Info', '/info'],
  ['Auctions', '/auctions'],
  ['Portfolio', '/portfolio'],
] as const
export const policyLinks = ['Privacy', 'Terms', 'Shipping'] as const
export function localRoute(href: string) {
  const collection = href.match(/^\/shop\/prints\?collection=([\w-]+)$/)
  if (collection) return '/shop/prints/' + collection[1]
  return /^\/(shipping|terms|privacy)$/.test(href) ? '/policies' + href : href
}
