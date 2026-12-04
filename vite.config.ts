import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  // caminhos relativos: funciona em qualquer subpasta (ex.: usuario.github.io/trilha-atendimentos/)
  base: './',
  // host: true deixa o app acessível por outros aparelhos da mesma rede (ex.: celular no Wi-Fi)
  server: { port: 5173, host: true },
});
