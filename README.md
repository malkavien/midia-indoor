# IndoorCast — PWA de Mídia Indoor & Rádio Corporativa

Plataforma **PWA Offline-First** desenvolvida com **React + Vite + TypeScript + Tailwind CSS** para gerenciar telas de Mídia Indoor (TVs / Totens) e Rádio Ambiente com inserção automática de vinhetas comerciais.

## Principais Recursos

- **Painel Admin (`/admin`)**:
  - **Telas & Pontos**: códigos de pareamento rápidos (ex.: `LOJA01`, `RADIO1`), suporte a **TV + Rádio**, **Somente TV** ou **Somente Rádio Ambiente**, orientação Horizontal (16:9) ou Vertical (9:16).
  - **Biblioteca de Mídias**: envio direto de imagens, vídeos MP4, músicas MP3 e vinhetas/anúncios com detecção automática de duração.
  - **Playlists Visuais**: tempo individual por slide, transições suaves (`fade` / `slide`), relógio digital e barra inferior de avisos (ticker).
  - **Rádio & Vinhetas**: intercalação automática de anúncios/vinhetas **a cada X músicas** ou **a cada X minutos**, modo aleatório (shuffle), volumes separados para música vs. anúncio e **Auto-Ducking** (reduz a rádio automaticamente quando entra um vídeo com som na TV).
- **Player PWA (`/player/:codigo`)**:
  - **100% Offline-First**: baixa todas as imagens, vídeos e áudios para o `Cache Storage` + `IndexedDB` do navegador; continua rodando sem travar caso a internet da loja caia.
  - **Wake Lock API**: impede que a Smart TV, TV Box ou tablet apague a tela.
  - **Instalável**: manifesto PWA `fullscreen` pronto para instalar na tela inicial.

## Como Rodar Localmente

```bash
npm install
npm run dev
```

O sistema já abre funcionando imediatamente com slides e faixas de demonstração gerados localmente!

## Publicação Rápida e 100% Gratuita (Supabase + Vercel)

1. Crie um projeto gratuito no **[Supabase](https://supabase.com)** e execute o conteúdo de `supabase/schema.sql` no **SQL Editor** (ou copie direto na aba *Nuvem & Deploy Grátis* do Painel Admin).
2. Suba este projeto no GitHub e importe na **[Vercel](https://vercel.com)** (ou Cloudflare Pages / Netlify).
3. Nas variáveis de ambiente da Vercel, adicione:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
4. Pronto! Acesse `/admin` de qualquer lugar para trocar ofertas/músicas e abra `/player/LOJA01` nas Smart TVs ou computadores de som.
