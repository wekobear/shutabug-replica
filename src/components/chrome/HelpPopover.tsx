const topics = [
  ['Orders & delivery', 'Tracking, delivery, changing an order'],
  ['Returns & damage', 'Something arrived damaged, or not as expected'],
  ['Prints & products', 'Sizes, framing, paper, puzzles and cases'],
  ['Artist inquiries', 'Commissions, licensing, working together'],
]
export default function HelpPopover() {
  return (
    <section className="popover help" aria-label="Help">
      <div className="meta">Need help?</div>
      <a className="display help-email" href="mailto:support@shutabug.com">
        Support@shutabug.com
      </a>
      <p>Put your order number in the email if you have one.</p>
      {topics.map(([title, note], i) => (
        <a
          className="help-row"
          key={title}
          href={
            'mailto:' +
            (i === 3 ? 'bba' : 'support') +
            '@shutabug.com?subject=' +
            encodeURIComponent(title)
          }
        >
          <span>
            <strong className="display">{title}</strong>
            <small>{note}</small>
          </span>
          <span>→</span>
        </a>
      ))}
      <details>
        <summary>Gallery controls</summary>
        <p>
          Scroll, drag or press ← and → to walk round. Click a painting to look
          closer. Esc steps back or closes a panel. ⌘K or Ctrl K opens search.
        </p>
      </details>
    </section>
  )
}
