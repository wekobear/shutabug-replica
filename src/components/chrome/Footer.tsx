import { Link } from 'react-router-dom'
import { resolveAssetUrl } from '../../lib/assets'

export default function Footer() {
  return (
    <footer className="site-footer">
      <span>© Shutabug, 2026</span>
      <div className="socials">
        {['X', 'Instagram', 'TikTok'].map((label) => (
          <img
            key={label}
            src={resolveAssetUrl(
              'brand/icon-social-' + label.toLowerCase() + '.svg',
            )}
            alt={label}
          />
        ))}
      </div>
      <nav aria-label="Policies">
        Policies: <Link to="/privacy">Privacy</Link>,{' '}
        <Link to="/terms">Terms</Link> and <Link to="/shipping">Shipping</Link>
      </nav>
    </footer>
  )
}
