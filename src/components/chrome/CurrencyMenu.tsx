import { Check, ChevronDown } from 'lucide-react'
import { currencies, symbols } from '../../lib/currency'
import { useStore } from '../../state/store'
export default function CurrencyMenu({ mobile = false }: { mobile?: boolean }) {
  const { currency, setCurrency, overlay, setOverlay } = useStore()
  if (mobile)
    return (
      <label className="mobile-currency">
        Currency{' '}
        <select
          aria-label="Currency"
          value={currency}
          onChange={(e) => {
            const next = currencies.find((code) => code === e.target.value)
            if (next) setCurrency(next)
          }}
        >
          {currencies.map((code) => (
            <option key={code}>{code}</option>
          ))}
        </select>
      </label>
    )
  return (
    <div className="currency-wrap" data-popover="currency">
      <button
        className="currency-pill"
        aria-label={'Currency, ' + currency}
        aria-expanded={overlay === 'currency'}
        onClick={() => setOverlay(overlay === 'currency' ? null : 'currency')}
      >
        {currency}
        <ChevronDown size={13} />
      </button>
      {overlay === 'currency' && (
        <div className="popover currency-panel" aria-label="Choose currency">
          {currencies.map((code) => (
            <button
              aria-pressed={code === currency}
              key={code}
              onClick={() => {
                setCurrency(code)
                setOverlay(null)
              }}
            >
              <span>
                {code} <small>{symbols[code]}</small>
              </span>
              {currency === code && <Check size={14} />}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
