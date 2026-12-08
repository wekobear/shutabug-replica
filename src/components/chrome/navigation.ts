export const navigation = [
  ['Index', '/'],
  ['Shop', '/shop'],
  ['Info', '/info'],
  ['Auctions', '/auctions'],
] as const
export const policyLinks = ['Privacy', 'Terms', 'Shipping'] as const
export function localRoute(href: string) {
  const collection = href.match(/^\/shop\/prints\?collection=([\w-]+)$/)
  if (collection) return '/shop/prints/' + collection[1]
  return href
}
