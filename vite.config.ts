import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Bütün CSS və JS fayllarını tək müstəqil index.html faylına birləşdirir.
 * Nəticədə index.html həm birbaşa (file://) açıldıqda, həm də GitHub Pages-də
 * heç bir əlavə server və ya xarici asset olmadan tam işləyir.
 */
function singleFileHtmlPlugin(): Plugin {
  return {
    name: 'seatview-single-file-html',
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        if (req.url === '/' || req.url === '/index.html') {
          req.url = '/dev.html';
        }
        next();
      });
    },
    writeBundle(_options, bundle) {
      let css = '';
      let js = '';
      for (const item of Object.values(bundle)) {
        if (item.type === 'asset' && item.fileName.endsWith('.css')) {
          css += typeof item.source === 'string' ? item.source : item.source.toString();
        } else if (item.type === 'chunk' && item.isEntry) {
          js += item.code;
        }
      }

      if (!js) throw new Error('Entry JS chunk tapılmadı');

      // HTML daxilində </script> bağlanmasının pozulmaması üçün təhlükəsiz escape
      const safeJs = js.replace(/<\/script/gi, '<\\/script');
      const safeCss = css.replace(/<\/style/gi, '<\\/style');

      const standaloneHtml = `<!doctype html>
<html lang="az">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no" />
    <meta name="theme-color" content="#05070e" />
    <title>SeatView — 3D Stadion və Oturacaqdan Baxış</title>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
    <style>${safeCss}</style>
  </head>
  <body>
    <div id="root"></div>
    <script>${safeJs}</script>
  </body>
</html>
`;

      const rootIndex = path.resolve(__dirname, 'index.html');
      const distIndex = path.resolve(__dirname, 'dist', 'index.html');
      fs.writeFileSync(rootIndex, standaloneHtml, 'utf8');
      fs.writeFileSync(distIndex, standaloneHtml, 'utf8');
    },
  };
}

export default defineConfig({
  plugins: [react(), singleFileHtmlPlugin()],
  server: { host: true, port: 5173 },
  build: {
    chunkSizeWarningLimit: 3000,
    cssCodeSplit: false,
    assetsInlineLimit: 100_000_000,
    rollupOptions: {
      input: path.resolve(__dirname, 'dev.html'),
      output: {
        format: 'iife',
        inlineDynamicImports: true,
        entryFileNames: 'assets/bundle.js',
        assetFileNames: 'assets/[name][extname]',
      },
    },
  },
});
