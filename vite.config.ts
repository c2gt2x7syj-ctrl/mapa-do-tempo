import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

// build gera um único index.html (fácil de hospedar e de abrir offline)
export default defineConfig({ plugins: [react(), viteSingleFile()] })
