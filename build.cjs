const fs = require('node:fs');
const path = require('node:path');

// Publica somente os recursos utilizados pelo portfólio.
const files = [
  'index.html',
  'style.css',
  'app.js',
  'assets/gsap.min.js',
  'assets/ScrollTrigger.min.js',
  'assets/inter.woff2',
  'assets/inter-license.txt',
  'assets/tools.svg',
  'output/pdf/Pedro-Henrique-Curriculo.pdf',
];

for (const file of files) {
  const destination = path.join(__dirname, 'dist', file);
  fs.mkdirSync(path.dirname(destination), { recursive: true });
  fs.copyFileSync(path.join(__dirname, file), destination);
}
