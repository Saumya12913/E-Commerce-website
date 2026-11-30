# ShopSphere 2.0 — Commercial E-Commerce Platform & Admin Analytics

**ShopSphere 2.0** is a commercial-grade frontend e-commerce web application built strictly using **HTML5, CSS3, Tailwind CSS, Vanilla JavaScript (ES6+), and Browser LocalStorage**—with zero frameworks or backend servers.

It delivers a complete customer shopping journey and store-operations suite: a dedicated **Website Showcase & Login/Register Intro Gate (`#intro`)**, **8-Language Whole-Page Multilingual interface (`EN / HI / TA / ML / TE / UR / ES / FR`)**, **All-Question AI Customer Assistant Chatbot**, **Universal Virtual Try-On & Item Visualizer**, **Sliding Cart Drawer**, **350 products with 1,050 studio images** (50 products per category, 3 angles per SKU), interactive galleries with hover zoom and lightbox, product comparison, smart wishlist with price-drop alerts, loyalty rewards, digital gift cards, 3-step checkout with printable invoices, 5-step shipment tracking, and a **9-section Admin 2.0 Analytics & Operations Dashboard**.

---
LIVE URL: https://saumya12913.github.io/E-Commerce-website/
## Key Features

### Storefront, Intro Gate, Multilingual & AI Assistant
- **Welcome / Auth Landing Page (`#intro`)**: Root visit presents a centered commercial welcome experience where visitors can **Sign In**, **Register** a new account, use **1-click Demo Credentials**, or **Browse as Guest** directly into `#home` or `#shop`.
- **Whole-Page 8-Language Multilingual Support (`js/i18n.js`)**: Instant switching across **English (`EN`)**, **Hindi (`HI`)**, **Tamil (`TA`)**, **Malayalam (`ML`)**, **Telugu (`TE`)**, **Urdu (`UR` RTL)**, **Spanish (`ES`)**, and **French (`FR`)** from the top bar or Admin Settings—persisted in LocalStorage across navigation, hero copy, categories, product cards, filters, modals, drawers, and chatbot.
- **AI Virtual Try-On Studio (`js/visualizer.js`)**: Category-aware virtual fitting studio for clothing (*dresses, shirts, T-shirts, jackets, trousers, skirts, traditional wear*), footwear, sunglasses, headphones, watches, and accessories:
  - **Two Input Modes**: File upload (`JPG / JPEG / PNG / WEBP` with client-side brightness/sharpness checks, crop/zoom/reposition, resize >1024px in memory) & Live Camera (`navigator.mediaDevices.getUserMedia`, explicit permission, capture/retake, full track cleanup on close).
  - **Authentic AI Model / Proxy Architecture**: Configurable non-secret serverless proxy (`rest_json` for IDM-VTON / FASHN / Replicate proxies or `gradio_vton`), foreground garment mask preparation, lazy MediaPipe `PoseLandmarker` posture extraction, 5-stage progress loader with `AbortController` cancel/retry, and transparent fallback displaying *"AI try-on service not configured"* + an explicitly labeled **Basic Manual Preview (Non-AI)**.
  - **3-Panel Comparison Studio**: Interactive **Before / After** drag slider, `1x / 1.5x / 2x` zoom, fullscreen mode, PNG download, variant-change staleness invalidation, direct Add to Cart / Buy Now, and memory-only photo privacy controls.
- **All-Question AI Shopping Assistant (`js/chatbot.js`)**: Floating support widget answering general, policy, math/budget, live cart, order tracking, coupon, loyalty, try-on, comparison, stock, review, and specification queries from LocalStorage, with true **Clear Conversation** state reset.
- **Commercial Redesign (`#home`, `#shop`)**: Full-width responsive layout (`w-full`) with Clean White, Dark Navy (`#0F172A`), Indigo (`#312E81`), and Blue Accent (`#2563EB`) design system, `17px` base typography, sticky header, **Category Mega Menu**, smart search autocomplete, and multi-filter catalog (`#shop`).
- **1,050 Product-Specific Local Studio Images**: All **350 products** across 7 categories (**50 items per category**) include 3 local `800×800` JPEG views (front, angle, detail/usage) stored in `assets/images/products/`.

### Advanced Product Details, Comparison & Sliding Cart Drawer
- **Gallery & Inspection (`#product`)**: 3-angle thumbnail switcher, **hover zoom** lens pan, and **full-screen lightbox** modal.
- **Product Variants & Dynamic Pricing**: Colors (swatches), sizes, capacities, switches, or editions with live price calculation preserved across Cart, Checkout, and Orders.
- **Sliding Cart Drawer & Full Cart (`#cart`)**: Slide-over cart preview accessible from the header badge or product actions, plus full `#cart` page with free-delivery progress (`₹999+`), coupons (`WELCOME10`, `SAVE200`, `FREESHIP`), **Gift Cards**, and **Loyalty Points**.
- **Product Comparison (`#compare`) & Smart Wishlist (`#wishlist`)**: Compare up to 4 products side by side with history, save wishlist items with heart-pop feedback, and monitor **Price Drop Alerts** and **Back-in-Stock Alerts**.
- **3-Step Checkout (`#checkout`) & 5-Step Tracking (`#orders`, `#tracking`)**: Address book, payment simulation (*UPI Demo*, *Card Simulation*, *COD*), unique Order IDs (`SS-YYYYMMDD-XXXX`), Printable Invoice, 5-step progress timeline, and **Order Cancellation** (restores inventory & records cancellation telemetry).

### Advanced Admin 2.0 Dashboard (`#admin`)
- **Collapsible Dark Navy Sidebar & Admin Top Bar**: Features a desktop collapsible sidebar + mobile drawer, global admin search, date range selector (`Last 7 Days`, `Last 30 Days`, `Last 90 Days`, `All Time`), notifications modal, theme toggle, and animated KPI counters.
- **9 Operational Sections**:
  1. **Overview (`#admin`)**: 8 live KPI cards (*Total Revenue, Total Orders, Average Order Value, Total Products, Total Customers, Units Sold, Low Stock, Out-of-Stock*), revenue & order status charts, top performers, and low-stock watchlist.
  2. **Individual Product Analytics (`#admin-product-analytics`)**: 13-column data table for every product, category/stock filters, multi-metric sorting, CSV export, Performance Summary showcase (*Best-Selling, Highest Revenue, Most Viewed, Most Wishlisted, Highest Conversion, Underperforming*), and **Product Detail Analytics** drilldown featuring **5 interactive charts** (*Product Views, Sales Units, Revenue, Add-to-Cart Activity, Conversion Rate %*).
  3. **Product Management (`#admin-products`)**: Create/Edit/Delete products, image upload preview, inline price/stock updates triggering watch/stock notifications, and Category Manager.
  4. **Inventory Management (`#admin-inventory`)**: Stock health bars, velocity tags (*Fast-Moving, Steady, Slow-Moving*), low/out-of-stock filters, suggested restock qty, and 1-click Restock.
  5. **Order Management (`#admin-orders`)**: Search, status & date filters, item-wise breakdown, revenue contribution share, status updates, printable invoices, and CSV export.
  6. **Customer Analytics (`#admin-customers`)**: Customer KPIs (*Total, New, Returning, Total Spend, Avg Order Value*), most purchased categories, activity feed, and customer history modals.
  7. **Sales Reports (`#admin-reports`)**: Daily, Weekly & Monthly revenue charts, Order Status donut, Category & Product leaderboards, and dedicated CSV exports.
  8. **Promotions (`#admin-promotions`)**: Activate/pause coupons, publish new promo codes, and inspect Gift Cards.
  9. **Settings (`#admin-settings`)**: Language selector, theme toggle, newsletter list, and **Analytics Event Audit Log** clearly distinguishing historical `DEMO_SEED` baseline events from `LIVE SESSION` customer interactions.

---

## Technology Stack

- **HTML5** (Semantic structure & accessible ARIA controls)
- **CSS3** (`css/style.css`, `css/responsive.css` with `prefers-reduced-motion` support)
- **Tailwind CSS** (Play CDN with custom Navy/Indigo/Blue config & `darkMode: 'class'`)
- **Vanilla JavaScript (ES6+)** (Modular IIFE architecture under `window.ShopSphere`)
- **Browser LocalStorage** (Centralized persistence & v1→v3 schema migration in `js/storage.js`)

---

## Project Structure

```text
ShopSphere/
├── index.html                  # Shell, Mega Menu, Sliding Cart Drawer, Chatbot & Footer
├── README.md                   # Project documentation
├── css/
│   ├── style.css               # Design system, 17px base typography & UI animations
│   └── responsive.css          # Mobile & tablet layout refinements
├── js/
│   ├── utils.js                # Currency, XSS escaping, variants, totals, CSV & invoice modal
│   ├── data.js                 # 350-product catalog, 1,050 images, variants, analytics seed & Q&A
│   ├── storage.js              # Centralized LocalStorage persistence & v1->v5 schema migration
│   ├── i18n.js                 # Multilingual engine (EN / HI / TA / ML / TE / UR RTL / ES / FR)
│   ├── analytics.js            # Event telemetry engine (view, cart, wishlist, purchase, cancel)
│   ├── visualizer.js           # AI Virtual Try-On Studio, MediaPipe pose, proxy & comparison UI
│   ├── chatbot.js              # AI customer support assistant backed by live LocalStorage
│   ├── recommendations.js      # Rule-based recommendation & bundle scoring engine
│   ├── auth.js                 # Demo auth, profile, addresses, loyalty points & referrals
│   ├── cart.js                 # Sliding cart drawer, full cart, coupons, gift cards & loyalty
│   ├── wishlist.js             # Smart wishlist & price-drop watchlist
│   ├── comparison.js           # Up-to-4 product comparison table & comparison history
│   ├── products.js             # Intro gate, home, multi-filter catalog, zoom/lightbox & Q&A
│   ├── checkout.js             # 3-step demo checkout, inventory update & invoice
│   ├── orders.js               # Orders list, 5-step tracking, invoices & cancellation
│   ├── admin.js                # 9-section Admin 2.0 dashboard, 5-chart drilldown & CSV exports
│   ├── features.js             # Digital Gift Cards & Customer Support FAQ/tickets
│   └── app.js                  # Hash router, Mega Menu, search history, theme & shell UI
└── assets/
    ├── icons/
    │   └── logo.svg            # ShopSphere vector emblem
    └── images/
        ├── hero-showcase.jpg   # Hero curated product showcase
        ├── product-fallback.svg# Missing/failed image fallback
        └── products/           # 1,050 product-specific studio JPEGs (350 products × 3 angles)
```

---

## How to Run Locally

No build tools, package managers, or backend servers are required.

### Option 1: VS Code Live Server (Recommended)
1. Open the `E-Commerce` (`ShopSphere`) project folder in **Visual Studio Code**.
2. Install/enable the **Live Server** extension.
3. Right-click `index.html` and choose **"Open with Live Server"**.

### Option 2: Python HTTP Server
```bash
cd path/to/E-Commerce
python -m http.server 8080
```
Then open `http://localhost:8080` in your browser.

---

## Demo Credentials & Promo Codes

You can register a new account directly on the Intro page (`#intro`) / `#auth` or use the one-click demo buttons:

- **Demo Customer**: `aarav@shopsphere.demo` / `demo123`
- **Secondary Demo Customer**: `priya@shopsphere.demo` / `demo123`
- **Demo Admin**: `admin@shopsphere.demo` / `admin123`
- **Promo Coupon Codes**:
  - `WELCOME10` — 10% off up to ₹2,000 (min order ₹500)
  - `SAVE200` — ₹200 flat off (min order ₹1,200)
  - `FREESHIP` — Free delivery (min order ₹300)
