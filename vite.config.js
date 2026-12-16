import { defineConfig } from 'vite';
import { fileURLToPath, URL } from 'url';

const resolvePath = (relativePath) => fileURLToPath(new URL(relativePath, import.meta.url));

export default defineConfig(({ command }) => {
  return {
    base: command === 'build' ? './' : '/',
    server: {
      port: 5173,
      host: true
    },
    build: {
      rollupOptions: {
        input: {
          main: resolvePath('index.html'),
          about: resolvePath('about/index.html'),
          services: resolvePath('services/index.html'),
          clientWorks: resolvePath('client-works/index.html'),
          careers: resolvePath('careers/index.html'),
          contact: resolvePath('contact/index.html'),
          crownQuest: resolvePath('digiboost-crown-quest/index.html'),
          admin: resolvePath('admin/index.html')
        }
      }
    }
  };
});
