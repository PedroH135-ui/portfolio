# Pedro Henrique · Portfólio

[Acessar o portfólio](https://pedrohe135.vercel.app)

Minha experiência com sustentação de aplicações web, desenvolvimento full stack e projetos pessoais. Apresento as decisões técnicas por trás do Java Finance, ComunIA, Grifa e Ofício.

## Tecnologias

HTML, CSS e JavaScript. As animações usam GSAP e ScrollTrigger e respeitam a preferência por movimento reduzido. A fonte Inter e os scripts são servidos localmente.

## Executar localmente

Com Node.js instalado, execute `node preview.cjs` e acesse [a prévia local](http://127.0.0.1:4317/). Não há dependências para instalar.

## Publicação

A publicação é manual. Com a CLI da Vercel autenticada e o projeto `pedrohe135` vinculado, confira o destino com `vercel project inspect` e execute `vercel deploy --prod` na raiz do projeto.

A Vercel executa `node build.cjs` e publica a pasta `dist`. Ao adicionar recursos, atualize as listas de arquivos em `.gitignore`, `.vercelignore`, `preview.cjs` e `build.cjs`.
