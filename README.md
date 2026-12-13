# Scentboss

A Next.js perfume shop concept with a gold and black storefront, product detail links, WhatsApp order handoff, and a compact studio dashboard.

## Run locally

```bash
npm install
npm run dev
```

Open `http://localhost:3000` for the shop and `/admin` for the studio dashboard. Add the shop's WhatsApp number in **Settings** using international digits, without `+` or spaces.

## Admin sign-in

Copy `.env.example` to `.env.local`, replace all three values with private values, then restart the app. Use `ADMIN_USERNAME` and `ADMIN_PASSWORD` at `/admin/login`. Choose a long unique password and a separate random `ADMIN_SESSION_SECRET`; never commit `.env.local` or expose these values in client code. There is no default login. Sessions use an HTTP-only, same-site cookie and expire after eight hours. Sign out from the dashboard sidebar.

## Current prototype behavior

- Starter products are sample catalogue entries. The admin can add and remove products in this browser; catalogue edits and the WhatsApp number use `localStorage`. The sign-in protects the studio route; before production, also replace browser-only product storage with a server database and authorize every product write on the server.
- Product sharing opens the device share sheet (or copies a link). WhatsApp can fetch the product's Open Graph preview when the product URL is publicly reachable.
- WhatsApp orders open a prefilled customer chat containing product details and its link. The customer confirms and sends the message from WhatsApp.
- Starter product pages render product-specific Open Graph metadata. The local-browser prototype does not have a server database, so products created in the admin are not yet available to other browsers or to WhatsApp's preview crawler.

Before production, connect persistent product storage and admin authentication, store product images at public URLs, and set the deployed public domain so newly published products can return server-rendered Open Graph metadata.
