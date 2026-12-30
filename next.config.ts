import path from 'node:path'
import type { NextConfig } from 'next'

const config: NextConfig = {
  // the parent folder has its own package.json (the Vite demo); pin the root to this app
  turbopack: { root: path.resolve(__dirname) },
}

export default config
