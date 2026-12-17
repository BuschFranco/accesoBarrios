# Accesos — Landing (Portal)

Landing page del producto **Accesos** (sistema de autorización de ingresos para barrios privados y countries), construida con [Astro](https://astro.build).

## Stack y decisiones

- **Astro 6** — las páginas son **HTML estático** (rápidas + SEO). Solo el endpoint del chat (`/api/chat`) corre on-demand como función serverless.
- **Adapter Vercel** (`@astrojs/vercel`) para el deploy con la función serverless del chat.
- **CSS scopeado por componente** + un sistema de tokens en `src/styles/global.css` (tema claro, acentos azul/negro).
- **Animaciones suaves** con `IntersectionObserver` (reveal en scroll), smooth-scroll con inercia y transiciones CSS. Respetan `prefers-reduced-motion`.
- **Demo de IA en vivo**: el chat del hero llama a **Google Gemini** (`@google/genai`) a través del endpoint server, con la API key escondida.
- **SEO**: meta tags, Open Graph, Twitter Card, JSON-LD (`SoftwareApplication`), canonical, `sitemap` automático y `robots.txt`.
- **Performance**: CSS inlineado automático, HTML comprimido, prefetch en viewport, fuente con `display=swap`.

## Comandos

```bash
npm install      # instalar dependencias
npm run dev      # servidor de desarrollo (localhost:4321)
npm run build    # build de producción
npm run preview  # previsualizar el build
```

## Demo del bot con IA (Gemini)

El chat interactivo del hero usa Google Gemini. Para que funcione:

1. Conseguí una API key gratis en **Google AI Studio**: https://aistudio.google.com/apikey
2. Copiá `.env.example` a `.env` y completá la clave:

   ```bash
   GEMINI_API_KEY=tu_api_key_real
   # opcional: GEMINI_MODEL=gemini-2.5-flash
   ```

3. `npm run dev` y probá el chat en el hero.

Notas:
- La key **nunca** se expone al navegador: el front habla con `/api/chat` y este llama a Gemini desde el servidor.
- El endpoint tiene límites básicos anti-abuso (rate limit por IP, tope de mensajes y de tokens). Para producción con tráfico real, conviene reforzarlo (rate limit persistente, captcha o auth).
- Si no hay `GEMINI_API_KEY`, el chat responde con un mensaje amable invitando a escribir por WhatsApp (no rompe nada).

## Deploy en Vercel

1. Importá el repo en Vercel (detecta Astro automáticamente).
2. En **Settings → Environment Variables**, agregá `GEMINI_API_KEY` (y opcionalmente `GEMINI_MODEL`).
3. Deploy. Las páginas se sirven estáticas y `/api/chat` queda como función serverless.

## Personalización

Editá **`src/config.ts`** para los datos de marca y contacto:

- `CONTACT.whatsapp` — número de WhatsApp (formato internacional, solo dígitos). **Actualmente es un placeholder.**
- `CONTACT.email` — email de contacto (placeholder).
- En `astro.config.mjs` y `public/robots.txt`, cambiá la URL `https://accesos.app` por el dominio definitivo.

El contenido de cada sección vive en su componente dentro de `src/components/`.

## Estructura

```
Portal/
├── astro.config.mjs         # config + adapter Vercel
├── .env.example             # GEMINI_API_KEY (copiar a .env)
├── src/
│   ├── config.ts            # marca + contacto (editar acá)
│   ├── layouts/Layout.astro # <head>, SEO, JSON-LD, scripts (animaciones + smooth scroll)
│   ├── pages/
│   │   ├── index.astro      # ensambla las secciones
│   │   └── api/chat.ts      # endpoint serverless del bot (Gemini)
│   ├── styles/global.css    # tokens de diseño + utilidades
│   └── components/          # Header, Hero (chat IA), Solution, HowItWorks, Features, Roles, Pricing, FinalCTA, Footer
└── public/                  # favicon, og-image, robots.txt
```
