import { defineConfig, loadEnv } from 'vite'
import { devtools } from '@tanstack/devtools-vite'

import { tanstackRouter } from '@tanstack/router-plugin/vite'

import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

const config = defineConfig(({ command, mode }) => {
  const { API_URL } = loadEnv(mode, process.cwd(), 'API_')
  // A build doesn't need it: the host forwards /api in production.
  if (command === 'serve' && !API_URL) {
    throw new Error('API_URL is missing. Copy client/.env.example to client/.env')
  }
  // Same origin in the browser, so the session cookie is first-party.
  const proxy = { '/api': API_URL }

  return {
    server: { proxy },
    preview: { proxy },
    resolve: { tsconfigPaths: true },
    plugins: [
      devtools(),
      tailwindcss(),
      tanstackRouter({ target: 'react', autoCodeSplitting: true }),
      viteReact(),
    ],
  }
})

export default config
