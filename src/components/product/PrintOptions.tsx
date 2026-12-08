import type data from '../../../public/assets/data/pdp-beforethedayidie.json'

export type Variant = (typeof data.variants)[number]
type Group = (typeof data.variantTypes)[number]
export function optionFor(group: Group, variant: Variant) {
  return group.options.find((option) => variant.optionIds.includes(option.id))
}

// Choose a real SKU while preserving as many of the other selections as possible.
// Price and the stable option ID order resolve ties (including the first frame colour).
function bestVariant(id: number, current: Variant, variants: Variant[]) {
  const shared = (v: Variant) =>
    v.optionIds.filter((n) => current.optionIds.includes(n)).length
  return variants
    .filter((v) => v.optionIds.includes(id))
    .sort(
      (a, b) => shared(b) - shared(a) || a.price - b.price || a.id - b.id,
    )[0]
}

export default function PrintOptions({
  groups,
  variants,
  selected,
  onSelect,
  image,
}: {
  groups: Group[]
  variants: Variant[]
  selected: Variant
  onSelect: (v: Variant) => void
  image: string
}) {
  return groups.map((group) => {
    const active = optionFor(group, selected)
    if (!active) return null
    return (
      <fieldset className="pdp-options" key={group.name}>
        <legend>
          <b>{group.name === 'frameColour' ? 'Frame color' : group.label}:</b>{' '}
          {active.label.replace(/ \(A\d\)$/, '')}
        </legend>
        <div>
          {group.options.map((option) => {
            const next = bestVariant(option.id, selected, variants)
            const switchesOtherOption = selected.optionIds.some(
              (id) => id !== active.id && !next.optionIds.includes(id),
            )
            return (
              <button
                type="button"
                className={
                  'pdp-chip' +
                  (switchesOtherOption ? ' dependent' : '') +
                  (group.name === 'frame' ? ' frame-chip' : '')
                }
                key={option.id}
                aria-pressed={option.id === active.id}
                onClick={() => onSelect(next)}
              >
                {group.name === 'frame' && (
                  <span className={'frame-sample ' + option.value}>
                    <i style={{ backgroundImage: 'url("' + image + '")' }} />
                  </span>
                )}
                {option.label}
              </button>
            )
          })}
        </div>
      </fieldset>
    )
  })
}
