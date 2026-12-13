import basicSsl from '@vitejs/plugin-basic-ssl'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// Le mode "telephone" passe en HTTPS, sinon la caméra est bloquée sur le téléphone.
export default defineConfig(({ mode }) => ({
  plugins: [react(), ...(mode === 'telephone' ? [basicSsl()] : [])],
}))
