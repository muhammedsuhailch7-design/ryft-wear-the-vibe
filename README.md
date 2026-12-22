# Ryft Wear The Vibe

Build a responsive, mobile-first e-commerce website for "RYFT", a local fashion accessories store in Thalassery, Kerala, India. Tagline: "Wear the Vibe". Products: belts, caps, wallets, chains (and similar accessories). Delivery is courier-based across India. Prices are in ₹ (INR).

DESIGN INSPIRATION

Follow the clean, minimal, editorial layout of the H&M India website: a thin announcement bar, a simple sticky header, large full-width hero banners, big product photography, lots of white space, small uppercase typography, and a sharp, uncluttered product grid. The look should feel modern, youthful and streetwear-leaning, not corporate.

BRAND COLOUR PALETTE (from the Ryft logo)

- Primary red: #B3232F (main buttons, sale tags, active states)

- Accent yellow: #F9B91F (highlights, badges, hover states, announcement bar text)

- Deep navy: #1E2A5E (headings, footer, secondary buttons, borders)

- Black: #0A0A0A (body text, hero overlays)

- White / off-white: #FFFFFF / #F7F7F5 (backgrounds)

Use red as the dominant action colour, yellow sparingly for emphasis, and navy for structure. Keep contrast accessible.

TYPOGRAPHY

Bold, slightly italic condensed sans-serif for headings (similar to the logo's sporty lettering, e.g. "Barlow Condensed" or "Oswald"), and a clean sans-serif (e.g. "Inter") for body text. Use uppercase for nav items and buttons.

GLOBAL LAYOUT

- Announcement bar (navy background, yellow text): "Free shipping across India on orders above ₹999 | Wear the Vibe"

- Sticky header: Ryft logo on the left, category links in the centre (New Arrivals, Belts, Caps, Wallets, Chains, Sale), and on the right a search icon, favorites (heart) icon, profile icon and cart icon with an item-count badge.

- Mobile: hamburger menu with a slide-in drawer, a search bar that expands, and a sticky bottom navigation bar (Home, Shop, Favorites, Cart, Profile).

- Footer (navy): About Ryft, store address in Thalassery, contact/WhatsApp, shipping & returns, FAQ, social icons, newsletter signup, payment method icons.

PAGES (customer side only)

1. HOME (landing)

- Full-width hero banner with bold headline "WEAR THE VIBE", a short subtext, and two buttons: "Shop New Arrivals" (red) and "Shop Belts" (outlined).

- Category tiles in a row/grid: Belts, Caps, Wallets, Chains, each with a large image and label.

- "New Arrivals" horizontal product carousel.

- "Best Sellers" product grid.

- A promotional split banner (e.g. "Flat 20% off on Caps") in red and yellow.

- Trust strip with icons: Free shipping above ₹999, Easy returns, Secure online payment, Order tracking.

- Instagram-style gallery section and newsletter signup.

2. SHOPPING (product listing)

- Breadcrumbs, page title, product count.

- Left filter sidebar on desktop (a bottom-sheet filter drawer on mobile): category, price range slider, colour swatches, material, size where relevant, "On sale" toggle.

- Sort dropdown: Newest, Price low to high, Price high to low, Popular.

- Responsive product grid (2 columns on mobile, 3 on tablet, 4 on desktop). Each card has a large image that swaps to a second image on hover, a heart icon top-right to add to favorites, a "NEW" or "SALE" badge, name, price (with a strikethrough for discounted items), colour dots, and a quick "Add to cart" button on hover.

- Pagination or "Load more" button.

- Also include a simple product detail page: image gallery with thumbnails and zoom, name, price, colour and size selectors, quantity selector, "Add to cart" (red) and "Add to favorites" buttons, product description, delivery and return info, and a "You may also like" carousel.

3. FAVORITES (wishlist)

- Grid of saved products with a remove (heart) button, "Move to cart" button on each card, and an empty state with an illustration and a "Continue shopping" button.

4. PROFILE

- Sidebar tabs (top tabs on mobile): My Profile, My Orders, Saved Addresses, Favorites, Logout.

- Profile: avatar, name, email, phone, edit button.

- My Orders: list of orders with order ID, date, status badge (Placed, Packed, Shipped, Out for delivery, Delivered), items, total, and a "Track order" button that shows a simple step-by-step tracking timeline.

- Saved Addresses: address cards with add, edit and delete.

- Also include simple Login / Sign up screens (email or phone with OTP, plus a Google button).

5. CART + CHECKOUT

- When the user clicks "Add to cart", open a slide-in mini cart drawer from the right with the items, quantity controls, subtotal, "View cart" and "Checkout" buttons.

- Checkout page in a clean, distraction-free layout (a simple header with just the logo):

  Left: a step flow of Contact info → Shipping address (name, phone, pincode, address, city, state, landmark) → Delivery method (Standard courier, Express) → Payment (UPI, Credit/Debit card, Net banking, Cash on Delivery).

  Right: sticky order summary with product thumbnails, quantities, coupon code field, subtotal, shipping, discount and total in ₹.

  A big red "Place Order" button, plus a secure payment note.

- Order confirmation page with an order number, a summary, an estimated delivery date and a "Track order" button.

COMPONENTS AND STYLE

- Rounded corners kept small (4–6px) for a crisp look, subtle shadows, smooth hover and transition effects, skeleton loaders, toast notifications for "Added to cart" and "Added to favorites".

- Use placeholder product images of belts, caps, wallets and chains with realistic Indian pricing (₹399–₹2,499) and at least 12 sample products.

- Make everything fully responsive and test mobile, tablet and desktop layouts.

- Use React, Tailwind CSS and shadcn/ui, with reusable components and clean routing. Keep cart, favorites and user state in a global store for now, with mock data.

- Do not build an admin panel yet.

Start by creating the design system (colours, fonts, buttons, cards), then the Home page, and then the remaining pages.

This project was built with [Lovable](https://lovable.dev).

**Live app**: https://ryft-wear-the-vibe.lovable.app

## Deploy (Cloudflare Workers)

The app builds with Vite, TanStack Start and Nitro (`cloudflare-module` preset, worker name `ryft`).
It no longer needs Lovable to build or host.

- Build: `bun run build` (or `npm run build`) using Node 22 or later. Output goes to `.output/`.
- Cloudflare: Workers & Pages, import the GitHub repo, set the build command above.
- Variables (set them in Cloudflare, never in the repo; names are in `.env.example`):
  `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_URL`,
  `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `RAZORPAY_KEY_ID`,
  `RAZORPAY_KEY_SECRET`, and the OTP/Resend variables if email OTP is used.
- Database: Supabase project `eehltzsujuctwufntjau`. Schema lives in `drizzle/migrations`.
- After the first deploy, add the site URL to Supabase (Authentication, URL Configuration) and
  the callback URL to the Google OAuth client, then point DNS at the new site.

## Build with Lovable

Continue developing this project in the [Lovable editor](https://lovable.dev/projects/4bcdafa9-5f29-44d6-b3b6-e4e133d4c7fa).

- **Ship faster**: describe what you want to build and Lovable handles the code.
- **Stay in sync**: every change made in Lovable is committed straight to this repository.
- **Full ownership**: this code is yours. Push to `main` on GitHub and your changes sync back into Lovable, ready for your next prompt.

## Development

Prefer working locally? You need Node.js and npm — [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating).

```sh
git clone <this-repository-url>
cd <repository-name>
npm i
npm run dev
```
