import { createRoot } from 'react-dom/client'
import { initializeAssets } from './lib/assets'
import { initializeCurrency } from './lib/currency'
import App from './App'
import './index.css'

const root = createRoot(document.getElementById('root')!)
Promise.all([initializeAssets(), initializeCurrency()])
  .then(() => root.render(<App />))
  .catch(() =>
    root.render(
      <main className="page" role="alert">
        The local gallery data could not be loaded.{' '}
        <button onClick={() => location.reload()}>Try again</button>
      </main>,
    ),
  )
