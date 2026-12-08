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
          ['x', 'X', 'https://x.com/shutabug'],
          ['instagram', 'Instagram', 'https://instagram.com/shuta.bug'],
          ['tiktok', 'TikTok', 'https://tiktok.com/@shutabug'],
        ].map(([icon, label, link]) => (
          <a
            href={link}
            key={icon}
            aria-label={label}
            target="_blank"
            rel="noreferrer"
          >
            <img src={'/assets/brand/icon-social-' + icon + '.svg'} alt="" />
          </a>
        ))}
      </div>
      <nav aria-label="Footer">
        <Link to="/index">Index</Link>
        <Link to="/shop">Shop</Link>
        {policyLinks.map((title) => (
          <Link to={'/policies/' + title.toLowerCase()} key={title}>
            {title}
          </Link>
        ))}
      </nav>
    </footer>
  )
}
