import { readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'

const assets = fileURLToPath(new URL('./public/assets/', import.meta.url))
const files = readdirSync(assets, { recursive: true, encoding: 'utf8' }).filter(
  (path) => path.includes('.'),
)

export default defineConfig({
  plugins: [react(), tailwind()],
  define: { __LOCAL_ASSET_PATHS__: JSON.stringify(files) },
})
