# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Svyta (formerly Shaty.Store; repo, Netlify/Supabase project names and storage keys still say `shaty`) — a mobile-first clothing storefront SPA (React 19 + Vite, `react-router` v8, plain JS/JSX, no TypeScript). `SPEC.md` (in Russian) is the authoritative product spec: requirements, data model, order flow, Telegram bot FSM, security rules. Read the relevant section before implementing a feature.

Language conventions: all **user-facing text is Ukrainian**; code comments and SPEC.md are Russian. Keep it that way.

## Commands

```
npm run dev       # Vite dev server (.claude/launch.json config "shaty-dev" runs it on port 5173)
npm run build     # production build to dist/
npm run lint      # oxlint (config: .oxlintrc.json — react + oxc plugins)
npm run preview   # serve the built dist/
```

There is no test framework set up.

## Current state: frontend-only demo with stubs

The spec targets Netlify + Supabase (products table, `submit-order` and `telegram-bot` Edge Functions), but **none of the backend exists yet**. Two seams are where it will plug in:

- `src/data/products.js` — `fetchProducts()` queries Supabase `products` (`is_active = true`, `created_at desc`) via `src/lib/supabase.js` when `VITE_SUPABASE_URL`/`VITE_SUPABASE_ANON_KEY` are set (see `.env.example`); without them it falls back to hard-coded demo products (ids like `demo-01`). DB schema/RLS/storage bucket live in `supabase/migrations/`, demo rows in `supabase/seed.sql`.
- `src/pages/Checkout.jsx` — `submitOrder()` POSTs `{ customer, items: [{product_id, size, qty}], website }` to the `submit-order` Edge Function (`supabase/functions/submit-order/index.ts`), sending the publishable key only in the `apikey` header (it is not a JWT; the function is deployed with `verify_jwt = false`). The function re-validates, recomputes prices from `products`, returns 409 `unavailable` for inactive products/sizes, inserts into `orders`, then notifies Telegram (secrets `TELEGRAM_BOT_TOKEN`, `ORDER_NOTIFY_CHAT_ID`; failure doesn't fail the order). Its `normalizePhone` must stay in sync with `lib/utils.js`. Without env vars Checkout falls back to a fake order id. No Supabase CLI link yet — functions were deployed by pasting code into the dashboard editor.
- `supabase/functions/telegram-bot/index.ts` — the product-adding bot (SPEC.md §5), a **separate bot** from the order-notification one (`ADMIN_BOT_TOKEN` vs `TELEGRAM_BOT_TOKEN`). Webhook-driven FSM persisted in `bot_sessions`; checks `X-Telegram-Bot-Api-Secret-Token` and the `ADMIN_CHAT_IDS` whitelist. The webhook must be set with `max_connections=1` so album photos are processed serially (the draft is read-modify-write). Photos go to Storage `product-images/products/<uuid>.jpg`; `/cancel` and photo re-edit delete them.

`src/config.js` holds store contact info, delivery text, hero slides (`heroSlides`: image, English label, Ukrainian subtitle, target section id) and the category list — all marked `TODO` placeholders awaiting customer data (SPEC.md §13). Category ids (`pants, shorts, jackets, tshirts, hats, longsleeves`) must match DB values.

Frontend env vars, when added, are limited to `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`; bot tokens/service-role keys belong only in Supabase secrets.

## Architecture

- `main.jsx`: `BrowserRouter` → `ProductsProvider` → `CartProvider` → `App`. Routes: `/`, `/product/:id`, `/cart`, `/checkout` (unknown paths render Home).
- `ProductsContext` loads the catalog once and exposes `{ products, trending, loading, error, findProduct }`. `trending` (Home's "Trending Now" block) is simply the 5 newest products; the block is hidden while the catalog is empty.
- `CartContext` stores cart lines `{ product_id, size, qty }` in `localStorage` (key `shaty-cart-v1`). A cart line is product **+ size** — the same product in two sizes is two lines.
- `lib/pageMemory.js` remembers, per history entry (`location.key`, in `sessionStorage`), scroll position and Home's catalog state (category, search, number of visible cards). `App.jsx` restores scroll on back/forward and opens new pages at the top; `Home.jsx` restores the catalog. `ProductCard` links pass `state.fromCatalog`, which makes the product page's «Каталог» breadcrumb act as «back».
- Smooth wheel scrolling is Lenis (`lib/smoothScroll.js`, imported via pageMemory/App/Home; touch keeps native scroll, reduced-motion respected). Do programmatic scrolling only through its `scrollToY`/`scrollToEl`, never `window.scrollTo`/`scrollIntoView` — Lenis inertia would override them; no CSS `scroll-behavior: smooth`.
- `lib/useCartLines.js` joins cart items with current products to compute price, availability (product still active and size still offered), line sums and total. Cart and Checkout use this — unavailable lines are shown but excluded from totals/orders. Use `effectivePrice()` (discount if set) rather than reading `price` directly.
- Home hero is `components/HeroSlider.jsx`: full-screen slides switched by 01/02/03 (clip-path reveal), no autoplay — only the user switches slides (numbers or swipe on touch); hover-in effects use `transition-delay` so a quick cursor pass doesn't trigger them. Header = logo · decorative double line · «Кошик» word. The logo (`components/Logo.jsx`, used in header, footer, About and poster) is the word «svyta» set in Hugos (`src/assets/fonts/HugosDEMO-Regular.ttf`, `@font-face` in index.css) — that font is for the logo only; it's a DEMO font licensed for personal use, a commercial license is needed for the live store. Logo color is `currentColor`, size is `font-size`.
- Home ends with `components/InfoPoster.jsx` (`id="delivery"`): delivery terms + contacts as one typographic poster grid (12 cols desktop / 6 cols ≤860px, square cells, positions in the `CELLS` map, sizes in `cqw`; grid lines are only the right/bottom border of each cell, empty cells are auto-generated). It destructures `STORE.delivery` by position, so keep its four items in order. Design rule: no rounded corners anywhere. `#root` is a min-100dvh flex column so the footer sticks to the bottom. `components/Breadcrumbs.jsx` is shared by Product and Checkout.
- Product page `pages/Product.jsx` at `/product/:id`: big centered title, then gallery (vertical thumbs left of the main photo; dots + swipe ≤860px) and info column: price + `−N%` badge, description clamped to 5 lines with «більше», size boxes, quantity, «До кошика» + «Оформити» (adds the line without doubling an existing one and goes to `/checkout`), accordions (delivery from `STORE.delivery`, a size guide whose tables are hard-coded in that file per category). Legacy `/?product=<id>` links redirect there from `Home.jsx`. On Home, category filter and search are local state, filtered client-side.
- `lib/utils.js`: `normalizePhone()` implements the spec's Ukrainian phone rule (accepts `+380…`, `380…`, `0…`, stores `+380XXXXXXXXX`); the future Edge Function must apply the same validation.
- Styling: single global stylesheet `src/index.css` with CSS variables in `:root` (palette/fonts are placeholders until the customer's brand book). Fonts (Inter for body and headings, Instrument Serif italic for the hero slider numbers) load from Google Fonts in `index.html`. `src/assets/App.css` is not imported anywhere (template leftover).

## Deployment

Netlify: `netlify.toml` builds with `npm run build` and publishes `dist/`; `public/_redirects` (`/* /index.html 200`) provides SPA fallback routing.
