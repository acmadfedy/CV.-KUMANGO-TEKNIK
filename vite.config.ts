import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
// base './' agar situs bisa di-deploy di domain utama maupun subfolder
export default defineConfig({ base: './', plugins: [react()] })
