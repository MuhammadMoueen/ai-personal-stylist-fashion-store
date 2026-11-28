# AI Fashion Frontend

The AI Fashion storefront is a React application built with Vite, React Router,
and Tailwind CSS v4.

## Development

Run these commands from `frontend/`:

```sh
npm install
npm run dev
npm run build
npm run lint
```

## Project structure

```text
src/
  assets/       Imported images and media, grouped by page or purpose
  components/
    common/     Shared Header, Footer, and loading UI
    home/       Homepage sections and welcome popup
    layout/     Shared Header, Newsletter, and Footer layout
    shop/       Reusable product card
  context/      Shared cart and wishlist state
  data/         Static shop product catalog and filter options
  pages/
    about/      About page
    auth/       Login and signup pages
    cart/       Cart page
    wishlist/   Wishlist page
    product/    Reusable product details page
    shop/       All-products page
  index.css     Tailwind import, theme tokens, global browser defaults
  App.jsx       Route definitions
```

`SiteLayout` provides the shared Header, Newsletter section, and Footer to
normal website routes. Login and signup routes are outside that layout. Product
details use `/product/:slug`; each slug resolves to the centralized product
catalog. Search queries and supported category routes reuse the shop catalog
and product cards. Other routes use the existing “Coming Soon” page inside the
normal site layout.

Tailwind utilities are the default for component styling. Global theme tokens
and browser defaults live in `src/index.css`. The art-directed homepage hero
and welcome popup retain component-scoped CSS for their layered images and
responsive compositions.

Product catalog and About-page content are static frontend data. Cart and
wishlist state use the shared shop context and browser local storage. Newsletter
signup displays a not-connected status and does not submit data to a backend.
Checkout, AI recommendations, and written customer reviews are not connected
to backend services.
