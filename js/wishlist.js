/**
 * ShopSphere — Smart Wishlist & Price Drop Watchlist
 */
(function (SS) {
  'use strict';

  function getWishlist() {
    return SS.storage.getWishlist();
  }

  function isInWishlist(productId) {
    return getWishlist().includes(productId);
  }

  function toggleWishlist(productId) {
    const products = SS.storage.getProducts();
    const product = products.find((p) => p.id === productId);
    const list = getWishlist();
    const exists = list.includes(productId);

    const updated = exists ? list.filter((id) => id !== productId) : [productId, ...list];
    SS.storage.saveWishlist(updated);
    if (!exists) SS.analytics?.recordEvent(productId, 'wishlist', 1);
    SS.app?.updateHeaderBadges();

    if (product) {
      SS.utils.showToast(
        exists ? `Removed "${product.name}" from wishlist.` : `Saved "${product.name}" to wishlist.`,
        exists ? 'info' : 'success'
      );
    }
    return !exists;
  }

  function moveToCart(productId) {
    if (SS.cart.addToCart(productId, 1)) {
      const updated = getWishlist().filter((id) => id !== productId);
      SS.storage.saveWishlist(updated);
      SS.app?.updateHeaderBadges();
      SS.app?.refreshCurrentView();
    }
  }

  // ---- Price Drop Watchlist ----
  function getPriceWatchlist() {
    return SS.storage.getPriceWatchlist();
  }

  function isPriceWatched(productId) {
    return getPriceWatchlist().some((w) => w.productId === productId);
  }

  function togglePriceWatch(productId) {
    const products = SS.storage.getProducts();
    const product = products.find((p) => p.id === productId);
    if (!product) return false;

    const list = getPriceWatchlist();
    const exists = list.some((w) => w.productId === productId);
    if (exists) {
      SS.storage.savePriceWatchlist(list.filter((w) => w.productId !== productId));
      SS.utils.showToast(`Stopped price drop alerts for "${product.name}".`, 'info');
      return false;
    }

    list.unshift({
      productId,
      baselinePrice: product.price,
      addedAt: new Date().toISOString(),
    });
    SS.storage.savePriceWatchlist(list);
    SS.utils.showToast(`Watching "${product.name}" for price drops below ${SS.utils.formatCurrency(product.price)}.`, 'success');
    return true;
  }

  function getPriceDropSummary() {
    const productMap = new Map(SS.storage.getProducts().map((p) => [p.id, p]));
    return getPriceWatchlist()
      .map((entry) => {
        const product = productMap.get(entry.productId);
        if (!product) return null;
        const dropAmount = Math.max(0, entry.baselinePrice - product.price);
        const dropPercent = dropAmount > 0 ? Math.round((dropAmount / entry.baselinePrice) * 100) : 0;
        return {
          ...entry,
          product,
          dropAmount,
          dropPercent,
          hasDropped: product.price < entry.baselinePrice,
        };
      })
      .filter(Boolean);
  }

  function renderWishlistView(container) {
    const { formatCurrency, escapeHTML, getDiscountPercent, renderStars, safeImageSrc, getImgFallbackAttr, formatDate } = SS.utils;
    const wishlistIds = getWishlist();
    const productMap = new Map(SS.storage.getProducts().map((p) => [p.id, p]));
    const items = wishlistIds.map((id) => productMap.get(id)).filter(Boolean);
    const watchItems = getPriceDropSummary();

    container.innerHTML = `
      <section class="w-full px-4 sm:px-6 lg:px-10 xl:px-12 py-8 animate-view space-y-12">
        <!-- Wishlist Section -->
        <div>
          <div class="flex flex-wrap items-center justify-between gap-4 mb-6">
            <div>
              <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">${escapeHTML(SS.i18n?.t('nav_wishlist', 'Smart Wishlist') || 'Smart Wishlist')}</h1>
              <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">${items.length} saved product(s) — dynamically shapes your rule-based recommendations</p>
            </div>
            ${
              items.length > 0
                ? `<button id="wishlist-clear-btn" class="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition">Clear Wishlist</button>`
                : ''
            }
          </div>

          ${
            items.length === 0
              ? `<div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-10 text-center shadow-sm">
                  <div class="w-16 h-16 mx-auto rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-rose-500 flex items-center justify-center mb-4">
                    <svg class="w-8 h-8" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/></svg>
                  </div>
                  <h2 class="text-xl font-bold text-slate-900 dark:text-white">Your Smart Wishlist is Empty</h2>
                  <p class="mt-2 text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">Tap the heart icon on any product to save favourites, track price drops, and move them to cart anytime.</p>
                  <button data-nav="shop" class="mt-6 px-6 py-3 rounded-xl bg-slate-900 dark:bg-blue-600 text-white font-semibold shadow-sm hover:bg-blue-600 transition">Browse Catalog</button>
                </div>`
              : `<div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  ${items
                    .map((p) => {
                      const disc = getDiscountPercent(p.price, p.originalPrice);
                      const watched = isPriceWatched(p.id);
                      return `
                        <article class="product-card bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col shadow-sm">
                          <div class="relative bg-slate-50 dark:bg-slate-800/60 p-4 h-52 flex items-center justify-center">
                            <a href="#product?id=${encodeURIComponent(p.id)}" class="w-full h-full flex items-center justify-center">
                              <img src="${escapeHTML(safeImageSrc(p.images[0]))}" alt="${escapeHTML(p.name)}" ${getImgFallbackAttr()} loading="lazy" class="product-img max-h-44 object-contain"/>
                            </a>
                            ${disc > 0 ? `<span class="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-emerald-600 text-white text-xs font-bold">${disc}% OFF</span>` : ''}
                            <button type="button" data-wl-remove="${escapeHTML(p.id)}" title="Remove from wishlist" aria-label="Remove from wishlist" class="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/95 dark:bg-slate-900/95 text-rose-500 shadow flex items-center justify-center hover:scale-105 transition">
                              <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 20 20"><path fill-rule="evenodd" d="M3.172 5.172a4 4 0 015.656 0L10 6.343l1.172-1.171a4 4 0 115.656 5.656L10 17.657l-6.828-6.829a4 4 0 010-5.656z" clip-rule="evenodd"/></svg>
                            </button>
                          </div>
                          <div class="p-4 flex-1 flex flex-col">
                            <span class="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">${escapeHTML(p.brand)}</span>
                            <h2 class="mt-1 font-bold text-slate-900 dark:text-white line-clamp-2 leading-snug">
                              <a href="#product?id=${encodeURIComponent(p.id)}" class="hover:text-blue-600 transition">${escapeHTML(p.name)}</a>
                            </h2>
                            <div class="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
                              ${renderStars(p.rating)}
                              <span>(${p.reviewsCount})</span>
                            </div>
                            <div class="mt-3 flex items-baseline gap-2">
                              <span class="text-lg font-extrabold text-slate-900 dark:text-white">${formatCurrency(p.price)}</span>
                              ${p.originalPrice > p.price ? `<span class="text-xs text-slate-400 line-through">${formatCurrency(p.originalPrice)}</span>` : ''}
                            </div>
                            <div class="mt-1 flex items-center justify-between text-xs">
                              <span class="font-semibold ${p.stock > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}">
                                ${p.stock > 0 ? `${p.stock} in stock` : 'Out of Stock'}
                              </span>
                              <button type="button" data-wl-watch="${escapeHTML(p.id)}" class="font-semibold ${watched ? 'text-blue-600 dark:text-blue-400' : 'text-slate-500 hover:text-blue-600'}">
                                ${watched ? '✓ Watching Price' : '+ Price Watch'}
                              </button>
                            </div>
                            <div class="mt-auto pt-4 flex flex-wrap gap-2">
                              <button type="button" data-wl-move="${escapeHTML(p.id)}" ${p.stock <= 0 ? 'disabled' : ''} class="flex-1 py-2.5 rounded-xl text-xs sm:text-sm font-bold ${p.stock > 0 ? 'bg-slate-900 dark:bg-blue-600 hover:bg-blue-600 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'} transition">
                                ${p.stock > 0 ? 'Move to Cart' : 'Unavailable'}
                              </button>
                              <button type="button" data-wl-tryon="${escapeHTML(p.id)}" title="Open Virtual Try-On Studio" class="px-3 py-2.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-800 text-xs font-bold text-indigo-700 dark:text-indigo-300 hover:bg-indigo-600 hover:text-white transition">Try It On</button>
                              <button type="button" data-wl-remove="${escapeHTML(p.id)}" class="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 transition">Remove</button>
                            </div>
                          </div>
                        </article>
                      `;
                    })
                    .join('')}
                </div>`
          }
        </div>

        <!-- Price Drop Watchlist Section -->
        <div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm">
          <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
            <div>
              <span class="inline-flex px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs font-bold mb-1.5">Price Drop Watchlist</span>
              <h2 class="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">Tracked Demo Prices</h2>
              <p class="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-0.5">Monitors baseline stored prices and notifies you whenever a watched product drops in price (for example, via Admin Price Management).</p>
            </div>
          </div>

          ${
            watchItems.length === 0
              ? `<p class="text-sm text-slate-500 py-4">No products are currently watched. Open any product detail page or click "+ Price Watch" on a wishlist item to track its price.</p>`
              : `<div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  ${watchItems
                    .map(
                      (w) => `
                    <div class="p-4 rounded-2xl border ${w.hasDropped ? 'border-emerald-500 bg-emerald-50/40 dark:bg-emerald-950/20' : 'border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40'} flex gap-3.5 items-center">
                      <a href="#product?id=${encodeURIComponent(w.product.id)}" class="w-16 h-16 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 p-1.5 shrink-0 flex items-center justify-center">
                        <img src="${escapeHTML(safeImageSrc(w.product.images[0]))}" alt="${escapeHTML(w.product.name)}" ${getImgFallbackAttr()} class="max-h-12 object-contain"/>
                      </a>
                      <div class="flex-1 min-w-0">
                        <a href="#product?id=${encodeURIComponent(w.product.id)}" class="font-bold text-sm text-slate-900 dark:text-white hover:text-blue-600 line-clamp-1">${escapeHTML(w.product.name)}</a>
                        <div class="mt-1 flex flex-wrap items-center gap-2 text-xs">
                          <span class="font-extrabold text-slate-900 dark:text-white">${formatCurrency(w.product.price)}</span>
                          <span class="text-slate-400">Baseline: ${formatCurrency(w.baselinePrice)}</span>
                        </div>
                        ${
                          w.hasDropped
                            ? `<span class="inline-block mt-1.5 px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold">Dropped ${formatCurrency(w.dropAmount)} (${w.dropPercent}%)</span>`
                            : `<span class="inline-block mt-1.5 text-[11px] text-slate-500">Watching since ${formatDate(w.addedAt)}</span>`
                        }
                      </div>
                      <button type="button" data-pw-unwatch="${escapeHTML(w.product.id)}" title="Stop watching" class="p-1.5 rounded-lg text-slate-400 hover:text-rose-600">✕</button>
                    </div>`
                    )
                    .join('')}
                </div>`
          }
        </div>
      </section>
    `;

    container.querySelectorAll('[data-wl-move]').forEach((btn) =>
      btn.addEventListener('click', () => moveToCart(btn.dataset.wlMove))
    );
    container.querySelectorAll('[data-wl-tryon]').forEach((btn) =>
      btn.addEventListener('click', () => SS.visualizer?.openVisualizer(btn.dataset.wlTryon))
    );
    container.querySelectorAll('[data-wl-remove]').forEach((btn) =>
      btn.addEventListener('click', () => {
        toggleWishlist(btn.dataset.wlRemove);
        SS.app?.refreshCurrentView();
      })
    );
    container.querySelectorAll('[data-wl-watch]').forEach((btn) =>
      btn.addEventListener('click', () => {
        togglePriceWatch(btn.dataset.wlWatch);
        renderWishlistView(container);
      })
    );
    container.querySelectorAll('[data-pw-unwatch]').forEach((btn) =>
      btn.addEventListener('click', () => {
        togglePriceWatch(btn.dataset.pwUnwatch);
        renderWishlistView(container);
      })
    );

    document.getElementById('wishlist-clear-btn')?.addEventListener('click', () => {
      SS.utils.openConfirmModal({
        title: 'Clear Wishlist?',
        message: 'Remove all saved products from your wishlist?',
        confirmLabel: 'Clear All',
        onConfirm: () => {
          SS.storage.saveWishlist([]);
          SS.app?.updateHeaderBadges();
          SS.app?.refreshCurrentView();
        },
      });
    });
  }

  SS.wishlist = {
    getWishlist,
    isInWishlist,
    toggleWishlist,
    moveToCart,
    getPriceWatchlist,
    isPriceWatched,
    togglePriceWatch,
    getPriceDropSummary,
    renderWishlistView,
  };
})((window.ShopSphere = window.ShopSphere || {}));
