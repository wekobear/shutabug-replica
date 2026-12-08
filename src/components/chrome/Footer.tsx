import { Link } from 'react-router-dom'
import { policyLinks } from './navigation'
export default function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-brand">
        <Link to="/" aria-label="Gallery">
          <img className="logo" src="/assets/brand/shutabug-logo.svg" alt="" />
        </Link>
        <span>© Shutabug, 2026</span>
      </div>
      <div className="socials">
        {[
          ['x', 'X'],
          ['instagram', 'Instagram'],
          ['tiktok', 'TikTok'],
        ].map(([icon, label]) => (
          <img
            key={icon}
            src={'/assets/brand/icon-social-' + icon + '.svg'}
            alt={label}
          />
        ))}
      </div>
      <nav aria-label="Footer">
        <Link to="/">Index</Link>
        <Link to="/shop/all">All wares</Link>
        {policyLinks.map((title) => (
          <Link to={'/' + title.toLowerCase()} key={title}>
            {title}
          </Link>
        ))}
      </nav>
    </footer>
  )
}
