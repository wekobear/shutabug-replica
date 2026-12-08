import { useState } from 'react'
import { Link } from 'react-router-dom'
import { X } from 'lucide-react'
import { useStore } from '../../state/store'
import { resolveAssetUrl } from '../../lib/assets'
import { convertPrice, formatAmount } from '../../lib/currency'

export function EmptyLine() {
  return (
    <svg
      className="empty-line"
      viewBox="0 0 320 112"
      fill="none"
      aria-hidden="true"
    >
      <path d="M0 5 Q160 60 320 5" stroke="currentColor" />
      <path d="M160 34v16" stroke="currentColor" />
      <circle
        cx="160"
        cy="33"
        r="3"
        fill="var(--panel)"
        stroke="currentColor"
      />
      <path
        d="M119 111V50h85v61"
        stroke="currentColor"
        strokeDasharray="4 5"
        opacity=".48"
      />
    </svg>
  )
}
export default function BagDrawer() {
  const {
    bag,
    count,
    currency,
    removeItem,
    updateQuantity,
    clearBag,
    setOverlay,
  } = useStore()
  const [step, setStep] = useState<'bag' | 'checkout' | 'done'>('bag')
  const total = bag.reduce(
    (sum, item) => sum + convertPrice(item.unitCents, currency) * item.quantity,
    0,
  )
  const money = (amount: number) => formatAmount(amount, currency, true)
  return (
    <div className="scrim" onClick={() => setOverlay(null)}>
      <aside
        className="bag-panel"
        role="dialog"
        aria-label="Your bag"
        aria-modal="true"
        onClick={(e) => e.stopPropagation()}
      >
        <header className="bag-heading">
          <div>
            <h2>Your bag</h2>
            <span className="meta">
              {count === 0
                ? 'Nothing in it yet'
                : count === 1
                  ? 'One thing'
                  : count + ' things'}
            </span>
          </div>
          <button
            className="round"
            aria-label="Close bag"
            onClick={() => setOverlay(null)}
          >
            <X size={17} />
          </button>
        </header>
        {step === 'done' ? (
          <div className="bag-empty" role="status">
            <EmptyLine />
            <h2>Order confirmed</h2>
            <p>Your local demo checkout is complete.</p>
            <Link
              className="text-cta"
              to="/shop"
              onClick={() => setOverlay(null)}
            >
              Back to the shop →
            </Link>
          </div>
        ) : !count ? (
          <div className="bag-empty">
            <EmptyLine />
            <span className="meta">Nothing hangs here</span>
            <h2>Your bag is empty</h2>
            <Link to="/shop" onClick={() => setOverlay(null)}>
              The work is still on the line. Pick
              <br /> something up.
            </Link>
          </div>
        ) : (
          <>
            <div className="bag-items">
              {bag.map((item) => (
                <article className="bag-item" key={item.id}>
                  <Link to={item.href} onClick={() => setOverlay(null)}>
                    <img src={resolveAssetUrl(item.image, item.href)} alt={item.title} />
                  </Link>
                  <div>
                    <Link to={item.href} onClick={() => setOverlay(null)}>
                      {item.title}
                    </Link>
                    <p className="meta">
                      {[item.variant, item.size, item.frame, item.cut]
                        .filter(Boolean)
                        .join(' — ')}
                    </p>
                    {step === 'bag' ? (
                      <div className="qty">
                        <button
                          aria-label={'Decrease ' + item.title}
                          disabled={item.quantity <= 1}
                          onClick={() =>
                            updateQuantity(item.id, item.quantity - 1)
                          }
                        >
                          −
                        </button>
                        <span>{item.quantity}</span>
                        <button
                          aria-label={'Increase ' + item.title}
                          onClick={() =>
                            updateQuantity(item.id, item.quantity + 1)
                          }
                        >
                          +
                        </button>
                      </div>
                    ) : (
                      <small>Qty {item.quantity}</small>
                    )}
                  </div>
                  <div className="item-end">
                    <span>
                      {money(
                        convertPrice(item.unitCents, currency) * item.quantity,
                      )}
                    </span>
                    {step === 'bag' && (
                      <button
                        className="meta"
                        onClick={() => removeItem(item.id)}
                      >
                        Remove
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
            <div className="bag-summary">
              <div className="subtotal">
                <span className="meta">Subtotal</span>
                <span>{money(total)}</span>
              </div>
              <p>
                {step === 'checkout'
                  ? 'Demo checkout. Confirm to complete this local order.'
                  : 'Shipping and duties are worked out at the checkout.'}
              </p>
              <button
                className="primary"
                onClick={() => {
                  if (step === 'bag') setStep('checkout')
                  else {
                    clearBag()
                    setStep('done')
                  }
                }}
              >
                {step === 'bag' ? 'Go to checkout' : 'Confirm demo order'}
              </button>
              <button
                className="secondary"
                onClick={() =>
                  step === 'checkout' ? setStep('bag') : setOverlay(null)
                }
              >
                {step === 'checkout' ? 'Back to bag' : 'Keep looking'}
              </button>
              <small>
                Questions before you buy?{' '}
                <a href="mailto:support@shutabug.com">support@shutabug.com</a>
              </small>
            </div>
          </>
        )}
      </aside>
    </div>
  )
}
