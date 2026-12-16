// Prévia local do portfólio, com lista explícita de arquivos públicos.
const http = require('node:http');
const fs = require('node:fs');
const path = require('node:path');
const types = {'.html':'text/html; charset=utf-8','.css':'text/css','.js':'text/javascript','.woff2':'font/woff2','.svg':'image/svg+xml','.pdf':'application/pdf'};
const files = new Set(['index.html','style.css','app.js','assets/gsap.min.js','assets/ScrollTrigger.min.js','assets/inter.woff2','assets/tools.svg','output/pdf/Pedro-Henrique-Curriculo.pdf']);
const server = http.createServer((req,res) => {
  const file = req.url.split('?')[0].slice(1) || 'index.html';
  if (req.headers.host !== '127.0.0.1:'+server.address().port || !files.has(file)) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200,{'Content-Type':types[path.extname(file)],'Cache-Control':'no-store'});
  fs.createReadStream(path.join(__dirname,file)).pipe(res);
});
server.listen(4317,'127.0.0.1',()=>console.log('http://127.0.0.1:'+server.address().port+'/'));
