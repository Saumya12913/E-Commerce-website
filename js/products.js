/**
 * ShopSphere — Home, Advanced Catalog Filtering, Quick View, Full Product Details & Q&A
 */
(function (SS) {
  'use strict';

  const shopState = {
    search: '',
    categories: [], // empty = all categories
    brand: 'All',
    minPrice: 0,
    maxPrice: 25000,
    minRating: 0,
    availability: 'all', // 'all' | 'in_stock' | 'out_of_stock'
    minDiscount: 0, // 0 | 10 | 20 | 30
    sortBy: 'popularity',
    page: 1,
    perPage: 15,
  };

  function setShopFilter(patch = {}, resetPage = true) {
    if (typeof patch.category === 'string') {
      shopState.categories = patch.category === 'All' ? [] : [patch.category];
      delete patch.category;
    }
    if (typeof patch.inStockOnly === 'boolean') {
      shopState.availability = patch.inStockOnly ? 'in_stock' : 'all';
      delete patch.inStockOnly;
    }
    Object.assign(shopState, patch);
    if (resetPage) shopState.page = 1;
  }

  function resetShopFilters() {
    shopState.search = '';
    shopState.categories = [];
    shopState.brand = 'All';
    shopState.minPrice = 0;
    shopState.maxPrice = 25000;
    shopState.minRating = 0;
    shopState.availability = 'all';
    shopState.minDiscount = 0;
    shopState.sortBy = 'popularity';
    shopState.page = 1;
  }

  function renderProductCard(product, { viewMode = 'grid', badgeLabel = '' } = {}) {
    const { formatCurrency, escapeHTML, getDiscountPercent, renderStars, safeImageSrc, getImgFallbackAttr } = SS.utils;
    const t = SS.i18n?.t || ((k, f) => f || k);
    const disc = getDiscountPercent(product.price, product.originalPrice);
    const wished = SS.wishlist.isInWishlist(product.id);
    const compared = SS.comparison.isInComparison(product.id);
    const altText = product.imageAlts?.[0] || product.name;

    const stockBadge =
      product.stock === 0
        ? `<span class="text-xs font-bold text-rose-600 dark:text-rose-400">${escapeHTML(t('btn_out_of_stock', 'Out of Stock'))}</span>`
        : product.stock <= 5
        ? `<span class="text-xs font-bold text-amber-600 dark:text-amber-400">Only ${product.stock} left</span>`
        : `<span class="text-xs font-semibold text-emerald-600 dark:text-emerald-400">${escapeHTML(t('badge_in_stock', 'In Stock'))}</span>`;

    if (viewMode === 'list') {
      return `
        <article class="product-card product-list-card bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-row shadow-sm hover:shadow-lg hover:border-blue-500/50">
          <div class="product-list-img relative w-56 shrink-0 bg-slate-50 dark:bg-slate-800/60 p-4 flex items-center justify-center">
            <a href="#product?id=${encodeURIComponent(product.id)}" class="w-full h-full flex items-center justify-center">
              <img src="${escapeHTML(safeImageSrc(product.images[0]))}" alt="${escapeHTML(altText)}" ${getImgFallbackAttr()} loading="lazy" class="product-img max-h-44 object-contain rounded-lg"/>
            </a>
            ${disc > 0 ? `<span class="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-emerald-600 text-white text-[11px] font-bold">${disc}% OFF</span>` : ''}
          </div>
          <div class="p-5 flex-1 flex flex-col justify-between">
            <div>
              <div class="flex flex-wrap items-center justify-between gap-2">
                <span class="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">${escapeHTML(product.brand)} • ${escapeHTML(product.category)}</span>
                ${stockBadge}
              </div>
              <h3 class="mt-1 text-lg font-bold text-slate-900 dark:text-white">
                <a href="#product?id=${encodeURIComponent(product.id)}" class="hover:text-blue-600 transition">${escapeHTML(product.name)}</a>
              </h3>
              <div class="mt-1.5 flex items-center gap-2 text-xs text-slate-500">
                ${renderStars(product.rating)}
                <span class="font-semibold text-slate-700 dark:text-slate-300">${product.rating.toFixed(1)}</span>
                <span>(${product.reviewsCount} reviews)</span>
              </div>
              <p class="mt-2 text-sm text-slate-600 dark:text-slate-400 line-clamp-2">${escapeHTML(product.description)}</p>
            </div>
            <div class="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
              <div class="flex items-baseline gap-2">
                <span class="text-xl font-extrabold text-slate-900 dark:text-white">${formatCurrency(product.price)}</span>
                ${product.originalPrice > product.price ? `<span class="text-xs text-slate-400 line-through">${formatCurrency(product.originalPrice)}</span>` : ''}
              </div>
              <div class="flex flex-wrap items-center gap-2">
                <button type="button" data-quick-view="${escapeHTML(product.id)}" class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition">Quick View</button>
                <button type="button" data-visualize-prod="${escapeHTML(product.id)}" class="px-3 py-2 rounded-xl border border-indigo-200 dark:border-indigo-800 bg-indigo-50/70 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 text-xs font-semibold hover:bg-indigo-600 hover:text-white transition">Try It On</button>
                <button type="button" data-toggle-compare="${escapeHTML(product.id)}" class="px-3 py-2 rounded-xl border text-xs font-semibold transition ${compared ? 'border-blue-600 bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300' : 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'}">${compared ? 'Comparing' : 'Compare'}</button>
                <button type="button" data-toggle-wishlist="${escapeHTML(product.id)}" aria-label="Toggle wishlist" class="p-2 rounded-xl border ${wished ? 'border-rose-500 text-rose-500 bg-rose-50 dark:bg-rose-950/40' : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:text-rose-500'} transition">
                  <svg class="w-4 h-4" fill="${wished ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/></svg>
                </button>
                <button type="button" data-add-cart="${escapeHTML(product.id)}" ${product.stock <= 0 ? 'disabled' : ''} class="px-4 py-2 rounded-xl text-xs font-bold ${product.stock > 0 ? 'bg-slate-900 dark:bg-blue-600 hover:bg-blue-600 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'} transition">${product.stock > 0 ? 'Add to Cart' : 'Out of Stock'}</button>
              </div>
            </div>
          </div>
        </article>
      `;
    }

    return `
      <article class="product-card bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden flex flex-col shadow-sm hover:shadow-xl hover:border-blue-500/50">
        <div class="relative bg-slate-50 dark:bg-slate-800/60 p-4 h-56 flex items-center justify-center overflow-hidden">
          <a href="#product?id=${encodeURIComponent(product.id)}" class="w-full h-full flex items-center justify-center">
            <img src="${escapeHTML(safeImageSrc(product.images[0]))}" alt="${escapeHTML(altText)}" ${getImgFallbackAttr()} loading="lazy" class="product-img max-h-48 w-full object-contain rounded-lg"/>
          </a>
          <div class="absolute top-3 left-3 flex flex-col gap-1.5">
            ${disc > 0 ? `<span class="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white text-[11px] font-bold shadow-sm">${disc}% OFF</span>` : ''}
            ${badgeLabel ? `<span class="px-2.5 py-0.5 rounded-full bg-slate-900/90 text-white text-[10px] font-bold shadow-sm">${escapeHTML(badgeLabel)}</span>` : ''}
          </div>
          <div class="absolute top-3 right-3 flex flex-col gap-1.5">
            <button type="button" data-toggle-wishlist="${escapeHTML(product.id)}" title="${wished ? 'Saved in Wishlist' : 'Add to Wishlist'}" aria-label="Toggle wishlist" class="w-8 h-8 rounded-full bg-white/95 dark:bg-slate-900/95 shadow-sm flex items-center justify-center ${wished ? 'text-rose-500' : 'text-slate-500 hover:text-rose-500'} transition">
              <svg class="w-4 h-4" fill="${wished ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"/></svg>
            </button>
            <button type="button" data-toggle-compare="${escapeHTML(product.id)}" title="${compared ? 'Remove from comparison' : 'Compare product'}" aria-label="Compare product" class="w-8 h-8 rounded-full shadow-sm flex items-center justify-center transition ${compared ? 'bg-blue-600 text-white' : 'bg-white/95 dark:bg-slate-900/95 text-slate-500 hover:text-blue-600'}">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7"/></svg>
            </button>
            <button type="button" data-quick-view="${escapeHTML(product.id)}" title="Quick View" aria-label="Quick view" class="w-8 h-8 rounded-full bg-white/95 dark:bg-slate-900/95 shadow-sm flex items-center justify-center text-slate-500 hover:text-blue-600 transition">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/><path stroke-linecap="round" stroke-linejoin="round" d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"/></svg>
            </button>
            <button type="button" data-visualize-prod="${escapeHTML(product.id)}" title="Try It On" aria-label="Try It On" class="w-8 h-8 rounded-full bg-white/95 dark:bg-slate-900/95 shadow-sm flex items-center justify-center text-indigo-600 hover:bg-indigo-600 hover:text-white transition">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 9a2 2 0 012-2h.93a2 2 0 001.664-.89l.812-1.22A2 2 0 0110.07 4h3.86a2 2 0 011.664.89l.812 1.22A2 2 0 0018.07 7H19a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9z"/><path stroke-linecap="round" stroke-linejoin="round" d="M15 13a3 3 0 11-6 0 3 3 0 016 0z"/></svg>
            </button>
          </div>
        </div>

        <div class="p-4 flex-1 flex flex-col">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[11px] font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400 truncate">${escapeHTML(product.brand)}</span>
            ${stockBadge}
          </div>
          <h3 class="mt-1 font-bold text-slate-900 dark:text-white text-sm sm:text-base line-clamp-2 leading-snug">
            <a href="#product?id=${encodeURIComponent(product.id)}" class="hover:text-blue-600 transition">${escapeHTML(product.name)}</a>
          </h3>
          <div class="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
            ${renderStars(product.rating)}
            <span class="font-semibold text-slate-700 dark:text-slate-300">${product.rating.toFixed(1)}</span>
            <span>(${product.reviewsCount})</span>
          </div>
          <div class="mt-3 flex items-baseline gap-2">
            <span class="text-lg font-extrabold text-slate-900 dark:text-white">${formatCurrency(product.price)}</span>
            ${product.originalPrice > product.price ? `<span class="text-xs text-slate-400 line-through">${formatCurrency(product.originalPrice)}</span>` : ''}
          </div>
          <div class="mt-auto pt-4 flex gap-2">
            <button type="button" data-add-cart="${escapeHTML(product.id)}" ${product.stock <= 0 ? 'disabled' : ''} class="flex-1 py-2.5 px-3 rounded-xl text-xs sm:text-sm font-bold ${product.stock > 0 ? 'bg-slate-900 dark:bg-blue-600 hover:bg-blue-600 text-white shadow-sm' : 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'} transition">
              ${product.stock > 0 ? escapeHTML(t('btn_add_cart', 'Add to Cart')) : escapeHTML(t('btn_out_of_stock', 'Out of Stock'))}
            </button>
            <button type="button" data-quick-view="${escapeHTML(product.id)}" class="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition">${escapeHTML(t('btn_view', 'View'))}</button>
          </div>
        </div>
      </article>
    `;
  }

  function bindProductCardActions(root) {
    if (!root) return;
    root.querySelectorAll('[data-add-cart]').forEach((btn) =>
      btn.addEventListener('click', () => {
        if (SS.cart.addToCart(btn.dataset.addCart, 1)) {
          const orig = btn.textContent;
          btn.textContent = 'Added ✓';
          btn.classList.add('bg-emerald-600');
          setTimeout(() => {
            btn.textContent = orig;
            btn.classList.remove('bg-emerald-600');
          }, 950);
        }
      })
    );
    root.querySelectorAll('[data-toggle-wishlist]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const icon = btn.querySelector('svg');
        if (icon) {
          icon.classList.remove('heart-pop');
          void icon.offsetWidth;
          icon.classList.add('heart-pop');
        }
        SS.wishlist.toggleWishlist(btn.dataset.toggleWishlist);
        setTimeout(() => SS.app?.refreshCurrentView(), 210);
      })
    );
    root.querySelectorAll('[data-toggle-compare]').forEach((btn) =>
      btn.addEventListener('click', () => {
        SS.comparison.toggleCompare(btn.dataset.toggleCompare);
        SS.app?.refreshCurrentView();
      })
    );
    root.querySelectorAll('[data-quick-view]').forEach((btn) =>
      btn.addEventListener('click', () => openQuickView(btn.dataset.quickView))
    );
    root.querySelectorAll('[data-visualize-prod]').forEach((btn) =>
      btn.addEventListener('click', () => SS.visualizer?.openVisualizer(btn.dataset.visualizeProd))
    );
  }

  function buildInitialVariantMap(product) {
    const selected = {};
    (product.variants || []).forEach((g) => {
      const first = (g.options || [])[0];
      if (first) selected[g.name] = typeof first === 'string' ? first : first.label;
    });
    return selected;
  }

  function renderVariantSelectorHtml(product, selectedVariant, prefix = 'var') {
    if (!Array.isArray(product.variants) || product.variants.length === 0) return '';
    const { escapeHTML } = SS.utils;
    return product.variants
      .map(
        (group) => `
      <div>
        <div class="text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">
          ${escapeHTML(group.name)}: <span class="text-slate-900 dark:text-white">${escapeHTML(selectedVariant[group.name] || '')}</span>
        </div>
        <div class="flex flex-wrap gap-2">
          ${(group.options || [])
            .map((opt) => {
              const label = typeof opt === 'string' ? opt : opt.label;
              const swatch = typeof opt === 'object' ? opt.swatch : null;
              const delta = typeof opt === 'object' ? Number(opt.priceDelta) || 0 : 0;
              const active = selectedVariant[group.name] === label;
              return `
                <button type="button" data-${prefix}-group="${escapeHTML(group.name)}" data-${prefix}-val="${escapeHTML(label)}" class="px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-2 transition ${active ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 ring-2 ring-blue-500/20' : 'border-slate-200 dark:border-slate-700 hover:border-slate-400'}">
                  ${swatch ? `<span class="w-3.5 h-3.5 rounded-full border border-slate-300 shrink-0" style="background:${escapeHTML(swatch)}"></span>` : ''}
                  <span>${escapeHTML(label)}${delta !== 0 ? ` (${delta > 0 ? '+' : ''}₹${delta})` : ''}</span>
                </button>`;
            })
            .join('')}
        </div>
      </div>`
      )
      .join('');
  }

  function openQuickView(productId) {
    const product = SS.storage.getProducts().find((p) => p.id === productId);
    if (!product) return;
    SS.recommendations.trackProductView(productId);

    const { formatCurrency, escapeHTML, getDiscountPercent, renderStars, openModal, closeModal, safeImageSrc, getImgFallbackAttr, getProductVariantPricing } = SS.utils;
    const selectedVariant = buildInitialVariantMap(product);

    const renderBody = () => {
      const pricing = getProductVariantPricing(product, selectedVariant);
      const disc = getDiscountPercent(pricing.unitPrice, pricing.unitOriginalPrice);
      const alts = product.imageAlts || [];

      openModal(`
        <div class="p-6 sm:p-8">
          <button type="button" id="qv-close" aria-label="Close quick view" class="absolute top-4 right-4 w-9 h-9 rounded-full bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 flex items-center justify-center font-bold">✕</button>
          <div class="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
            <div class="space-y-3">
              <div class="bg-slate-50 dark:bg-slate-800/70 rounded-2xl p-4 flex items-center justify-center h-72">
                <img id="qv-main-img" src="${escapeHTML(safeImageSrc(product.images[0]))}" alt="${escapeHTML(alts[0] || product.name)}" ${getImgFallbackAttr()} class="max-h-60 object-contain rounded-lg"/>
              </div>
              <div class="grid grid-cols-3 gap-2">
                ${product.images
                  .map(
                    (img, i) => `
                  <button type="button" data-qv-thumb="${escapeHTML(safeImageSrc(img))}" class="p-2 rounded-xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 hover:border-blue-600 flex items-center justify-center h-16">
                    <img src="${escapeHTML(safeImageSrc(img))}" alt="${escapeHTML(alts[i] || product.name)}" ${getImgFallbackAttr()} class="max-h-12 object-contain"/>
                  </button>`
                  )
                  .join('')}
              </div>
            </div>
            <div class="space-y-3.5">
              <span class="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">${escapeHTML(product.brand)} • ${escapeHTML(product.category)}</span>
              <h2 class="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white">${escapeHTML(product.name)}</h2>
              <div class="flex items-center gap-2 text-xs text-slate-500">
                ${renderStars(product.rating, 15)}
                <span class="font-bold text-slate-700 dark:text-slate-200">${product.rating.toFixed(1)}</span>
                <span>(${product.reviewsCount} reviews)</span>
              </div>
              <div class="flex items-baseline gap-3">
                <span id="qv-price" class="text-2xl font-extrabold text-slate-900 dark:text-white">${formatCurrency(pricing.unitPrice)}</span>
                ${pricing.unitOriginalPrice > pricing.unitPrice ? `<span class="text-sm text-slate-400 line-through">${formatCurrency(pricing.unitOriginalPrice)}</span>` : ''}
                ${disc > 0 ? `<span class="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400 text-xs font-bold">${disc}% OFF</span>` : ''}
              </div>
              <p class="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">${escapeHTML(product.description)}</p>
              <div class="space-y-3 pt-1">
                ${renderVariantSelectorHtml(product, selectedVariant, 'qvvar')}
              </div>
              <div class="text-xs font-semibold ${product.stock > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-rose-500'}">
                ${product.stock > 0 ? `Available: ${product.stock} unit(s) in demo inventory` : 'Currently Out of Stock'}
              </div>
              <div class="pt-2 flex flex-wrap gap-3">
                <button type="button" id="qv-add-cart" ${product.stock <= 0 ? 'disabled' : ''} class="flex-1 py-3 px-4 rounded-xl text-sm font-bold ${product.stock > 0 ? 'bg-slate-900 dark:bg-blue-600 hover:bg-blue-600 text-white' : 'bg-slate-200 text-slate-400 cursor-not-allowed'} transition">
                  ${product.stock > 0 ? 'Add to Cart' : 'Out of Stock'}
                </button>
                <button type="button" id="qv-visualize-btn" class="px-4 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-bold transition">${SS.visualizer?.classifyProductTryOn?.(product)?.supported !== false ? '✨ Try It On' : '🖼️ Preview Item'}</button>
                <button type="button" id="qv-details" class="px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition">Full Details →</button>
              </div>
            </div>
          </div>
        </div>
      `, 'max-w-3xl');

      document.getElementById('qv-close')?.addEventListener('click', closeModal);
      document.querySelectorAll('[data-qv-thumb]').forEach((b) =>
        b.addEventListener('click', () => {
          const m = document.getElementById('qv-main-img');
          if (m) m.src = b.dataset.qvThumb;
        })
      );
      document.querySelectorAll('[data-qvvar-group]').forEach((b) =>
        b.addEventListener('click', () => {
          selectedVariant[b.dataset.qvvarGroup] = b.dataset.qvvarVal;
          renderBody();
        })
      );
      document.getElementById('qv-add-cart')?.addEventListener('click', () => {
        if (SS.cart.addToCart(product.id, 1, { ...selectedVariant })) closeModal();
      });
      document.getElementById('qv-visualize-btn')?.addEventListener('click', () => {
        SS.visualizer?.openVisualizer(product.id, { ...selectedVariant });
      });
      document.getElementById('qv-details')?.addEventListener('click', () => {
        closeModal();
        SS.app?.navigate(`product?id=${encodeURIComponent(product.id)}`);
      });
    };

    renderBody();
  }

  function openFullscreenGallery(images, alts, startIdx = 0) {
    const { openModal, closeModal, escapeHTML, safeImageSrc, getImgFallbackAttr } = SS.utils;
    let current = startIdx;

    const renderLightbox = () => {
      openModal(`
        <div class="p-4 sm:p-6 bg-slate-950 text-white rounded-2xl">
          <div class="flex items-center justify-between mb-3">
            <span class="text-xs font-bold text-slate-300">Image ${current + 1} of ${images.length}</span>
            <button type="button" id="lb-close" class="w-9 h-9 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center font-bold">✕</button>
          </div>
          <div class="relative bg-white rounded-2xl h-[60vh] flex items-center justify-center p-4">
            <button type="button" id="lb-prev" aria-label="Previous image" class="absolute left-3 w-10 h-10 rounded-full bg-slate-900/80 hover:bg-slate-900 text-white flex items-center justify-center font-bold">‹</button>
            <img src="${escapeHTML(safeImageSrc(images[current]))}" alt="${escapeHTML(alts[current] || 'Product preview')}" ${getImgFallbackAttr()} class="max-h-full max-w-full object-contain"/>
            <button type="button" id="lb-next" aria-label="Next image" class="absolute right-3 w-10 h-10 rounded-full bg-slate-900/80 hover:bg-slate-900 text-white flex items-center justify-center font-bold">›</button>
          </div>
          <div class="mt-3 flex justify-center gap-2">
            ${images
              .map(
                (img, idx) => `
              <button type="button" data-lb-idx="${idx}" class="w-16 h-16 rounded-xl bg-white p-1 border-2 ${idx === current ? 'border-blue-500' : 'border-transparent opacity-60 hover:opacity-100'}">
                <img src="${escapeHTML(safeImageSrc(img))}" alt="${escapeHTML(alts[idx] || '')}" ${getImgFallbackAttr()} class="w-full h-full object-contain"/>
              </button>`
              )
              .join('')}
          </div>
        </div>
      `, 'max-w-4xl');

      document.getElementById('lb-close')?.addEventListener('click', closeModal);
      document.getElementById('lb-prev')?.addEventListener('click', () => {
        current = (current - 1 + images.length) % images.length;
        renderLightbox();
      });
      document.getElementById('lb-next')?.addEventListener('click', () => {
        current = (current + 1) % images.length;
        renderLightbox();
      });
      document.querySelectorAll('[data-lb-idx]').forEach((b) =>
        b.addEventListener('click', () => {
          current = Number(b.dataset.lbIdx);
          renderLightbox();
        })
      );
    };

    renderLightbox();
  }

  function getCategoryIconSvg(iconName) {
    const map = {
      cpu: '<path stroke-linecap="round" stroke-linejoin="round" d="M9 3v2m6-2v2M9 19v2m6-2v2M5 9H3m2 6H3m18-6h-2m2 6h-2M7 19h10a2 2 0 002-2V7a2 2 0 00-2-2H7a2 2 0 00-2 2v10a2 2 0 002 2zM9 9h6v6H9V9z"/>',
      shirt: '<path stroke-linecap="round" stroke-linejoin="round" d="M16 7l4 3-2 4-2-1v8H8v-8l-2 1-2-4 4-3h2a2 2 0 004 0h2z"/>',
      home: '<path stroke-linecap="round" stroke-linejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/>',
      sparkles: '<path stroke-linecap="round" stroke-linejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z"/>',
      activity: '<path stroke-linecap="round" stroke-linejoin="round" d="M13 10V3L4 14h7v7l9-11h-7z"/>',
      watch: '<path stroke-linecap="round" stroke-linejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z"/>',
      book: '<path stroke-linecap="round" stroke-linejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"/>',
    };
    return `<svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24">${map[iconName] || map.sparkles}</svg>`;
  }

  function renderIntroView(container) {
    const products = SS.storage.getProducts();
    const user = SS.auth.getCurrentUser();
    const { escapeHTML, safeImageSrc, getImgFallbackAttr, formatCurrency } = SS.utils;
    const t = SS.i18n?.t || ((k, f) => f || k);
    // Pick 6 featured products across categories so the website preview shines first
    const seenCats = new Set();
    const preview = [];
    for (const p of products) {
      if (!seenCats.has(p.category)) {
        seenCats.add(p.category);
        preview.push(p);
      }
      if (preview.length >= 6) break;
    }

    container.innerHTML = `
      <section class="animate-view w-full">
        <!-- 1. WEBSITE INTRO HERO SHOWCASE FIRST -->
        <div class="bg-slate-950 text-white border-b border-slate-800 w-full">
          <div class="w-full px-4 sm:px-6 lg:px-10 xl:px-12 py-12 sm:py-18 text-center space-y-6">
            <span class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-600/20 border border-blue-500/30 text-xs sm:text-sm font-bold uppercase tracking-wider text-blue-300">
              <span class="w-2 h-2 rounded-full bg-blue-400 animate-pulse"></span>
              ${escapeHTML(t('intro_badge', 'ShopSphere 2.0 • Curated Commercial Platform'))}
            </span>
            <h1 class="hero-headline text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight leading-[1.08] max-w-5xl mx-auto">
              ${escapeHTML(t('intro_title', 'Elevated Essentials. Engineered for Modern Living.'))}
            </h1>
            <p class="text-base sm:text-xl text-slate-300 max-w-4xl mx-auto leading-relaxed">
              ${escapeHTML(t('intro_subtitle', 'Discover 42 curated products across Electronics, Fashion, Home & Living, Beauty, Sports, Accessories, and Engineering Books—with real-time comparison, multilingual experience, and smart checkout.'))}
            </p>
            <div class="flex flex-wrap items-center justify-center gap-4 pt-2">
              <button type="button" data-nav="home" class="px-8 py-4 rounded-2xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-base shadow-xl shadow-blue-600/25 transition">${escapeHTML(t('intro_cta_shop', 'Explore Storefront'))} →</button>
              <button type="button" data-nav="shop" id="intro-guest-btn" class="px-7 py-4 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/20 text-white font-bold text-base transition">${escapeHTML(t('intro_cta_guest', 'Browse as Guest'))}</button>
              <button type="button" id="intro-reveal-auth-btn" class="px-7 py-4 rounded-2xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-base shadow-lg transition">${escapeHTML(t('nav_auth', 'Sign In / Register'))}</button>
            </div>
          </div>
        </div>

        <!-- 2. FULL-WIDTH WEBSITE SHOWCASE PREVIEW -->
        <div class="w-full px-4 sm:px-6 lg:px-10 xl:px-12 py-10 space-y-10">
          <div class="text-center">
            <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white mb-2">Curated Inside ShopSphere (${products.length} Products)</h2>
            <p class="text-sm sm:text-base text-slate-500 dark:text-slate-400 mb-7">Preview flagship arrivals across all 7 departments before signing in or browsing</p>
            <div class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-5">
              ${preview
                .map(
                  (p) => `
                <a href="#product?id=${encodeURIComponent(p.id)}" class="product-card bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 text-center shadow-sm hover:shadow-xl">
                  <div class="h-40 bg-slate-50 dark:bg-slate-800 rounded-xl flex items-center justify-center p-2 mb-3">
                    <img src="${escapeHTML(safeImageSrc(p.images[0]))}" alt="${escapeHTML(p.name)}" ${getImgFallbackAttr()} class="product-img max-h-32 object-contain"/>
                  </div>
                  <div class="text-xs font-bold text-blue-600 uppercase">${escapeHTML(p.brand)}</div>
                  <div class="font-bold text-sm text-slate-900 dark:text-white line-clamp-1 mt-0.5">${escapeHTML(p.name)}</div>
                  <div class="font-extrabold text-base text-slate-900 dark:text-white mt-1">${formatCurrency(p.price)}</div>
                </a>`
                )
                .join('')}
            </div>
          </div>

          <!-- 3. ACCOUNT LOGIN / REGISTER PANEL (Revealed on request after Intro showcase) -->
          <div id="intro-auth-panel" class="${user ? '' : 'hidden '}bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl p-6 sm:p-10">
            ${
              user
                ? `<div class="text-center space-y-4">
                    <div class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-sm font-bold">
                      ${escapeHTML(t('intro_already_signed', 'Signed in as'))} ${escapeHTML(user.name)} (${escapeHTML(user.role)})
                    </div>
                    <div class="flex flex-wrap items-center justify-center gap-3 pt-2">
                      <button type="button" data-nav="home" class="px-6 py-3 rounded-xl bg-slate-900 dark:bg-blue-600 hover:bg-blue-600 text-white font-bold text-sm transition">${escapeHTML(t('intro_go_home', 'Enter Storefront'))}</button>
                      <button type="button" data-nav="profile" class="px-6 py-3 rounded-xl border border-slate-200 dark:border-slate-700 font-bold text-sm hover:bg-slate-50 dark:hover:bg-slate-800 transition">My Profile &amp; Loyalty</button>
                      ${user.role === 'admin' ? `<button type="button" data-nav="admin" class="px-6 py-3 rounded-xl bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-bold text-sm">Open Admin 2.0</button>` : ''}
                      <button type="button" id="intro-switch-account" class="px-5 py-3 rounded-xl text-rose-600 font-bold text-sm hover:bg-rose-50 dark:hover:bg-rose-950/30 transition">Sign Out / Switch Account</button>
                    </div>
                  </div>`
                : `<div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    <div class="lg:col-span-5 text-center lg:text-left space-y-4">
                      <h2 class="text-2xl font-extrabold text-slate-900 dark:text-white">Quick Demo Sign-In</h2>
                      <p class="text-sm text-slate-500 dark:text-slate-400">Jump right in with a pre-configured customer or admin session, or sign in / register on the right.</p>
                      <div class="space-y-2.5">
                        <button type="button" id="intro-demo-cust" class="w-full p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 hover:border-blue-600 text-left transition">
                          <div class="font-bold text-sm text-slate-900 dark:text-white">Demo Customer (Aarav Patel)</div>
                          <div class="text-xs text-slate-500">aarav@shopsphere.demo / demo123</div>
                        </button>
                        <button type="button" id="intro-demo-admin" class="w-full p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/60 hover:border-blue-600 text-left transition">
                          <div class="font-bold text-sm text-slate-900 dark:text-white">Demo Admin (Admin 2.0 Dashboard)</div>
                          <div class="text-xs text-slate-500">admin@shopsphere.demo / admin123</div>
                        </button>
                      </div>
                    </div>

                    <div class="lg:col-span-7">
                      <div class="flex justify-center lg:justify-start border-b border-slate-200 dark:border-slate-800 mb-5">
                        <button type="button" id="intro-tab-login" class="pb-3 px-5 text-sm font-bold border-b-2 border-blue-600 text-blue-600">${escapeHTML(t('intro_cta_login', 'Sign In to Account'))}</button>
                        <button type="button" id="intro-tab-reg" class="pb-3 px-5 text-sm font-bold border-b-2 border-transparent text-slate-500">${escapeHTML(t('intro_cta_register', 'Create Free Account'))}</button>
                      </div>

                      <form id="intro-login-form" class="space-y-3.5">
                        <input id="intro-login-email" type="email" required placeholder="Email address (e.g. aarav@shopsphere.demo)" class="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm outline-none focus:ring-2 focus:ring-blue-600"/>
                        <input id="intro-login-pass" type="password" required placeholder="Password" class="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm outline-none focus:ring-2 focus:ring-blue-600"/>
                        <button type="submit" class="w-full py-3.5 rounded-xl bg-slate-900 dark:bg-blue-600 hover:bg-blue-600 text-white font-bold text-sm transition">${escapeHTML(t('intro_cta_login', 'Sign In to Account'))}</button>
                      </form>

                      <form id="intro-reg-form" class="space-y-3.5 hidden">
                        <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                          <input id="intro-reg-name" type="text" required minlength="2" placeholder="Full Name" class="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm outline-none focus:ring-2 focus:ring-blue-600"/>
                          <input id="intro-reg-phone" type="tel" required pattern="[0-9]{10}" placeholder="10-digit Phone" class="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm outline-none focus:ring-2 focus:ring-blue-600"/>
                        </div>
                        <input id="intro-reg-email" type="email" required placeholder="Email Address" class="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm outline-none focus:ring-2 focus:ring-blue-600"/>
                        <input id="intro-reg-pass" type="password" required minlength="6" placeholder="Password (min 6 chars)" class="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm outline-none focus:ring-2 focus:ring-blue-600"/>
                        <button type="submit" class="w-full py-3.5 rounded-xl bg-slate-900 dark:bg-blue-600 hover:bg-blue-600 text-white font-bold text-sm transition">${escapeHTML(t('intro_cta_register', 'Create Free Account'))}</button>
                      </form>
                    </div>
                  </div>`
            }
          </div>
        </div>
      </section>
    `;

    document.getElementById('intro-reveal-auth-btn')?.addEventListener('click', () => {
      const panel = document.getElementById('intro-auth-panel');
      if (!panel) return;
      panel.classList.remove('hidden');
      panel.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });

    document.getElementById('intro-switch-account')?.addEventListener('click', () => {
      SS.storage.setCurrentUserId(null);
      SS.app?.updateHeaderUser();
      renderIntroView(container);
    });

    const tLogin = document.getElementById('intro-tab-login');
    const tReg = document.getElementById('intro-tab-reg');
    const fLogin = document.getElementById('intro-login-form');
    const fReg = document.getElementById('intro-reg-form');
    tLogin?.addEventListener('click', () => {
      fLogin?.classList.remove('hidden');
      fReg?.classList.add('hidden');
      tLogin.classList.add('border-blue-600', 'text-blue-600');
      tReg?.classList.remove('border-blue-600', 'text-blue-600');
    });
    tReg?.addEventListener('click', () => {
      fReg?.classList.remove('hidden');
      fLogin?.classList.add('hidden');
      tReg.classList.add('border-blue-600', 'text-blue-600');
      tLogin?.classList.remove('border-blue-600', 'text-blue-600');
    });

    document.getElementById('intro-demo-cust')?.addEventListener('click', () => {
      if (SS.auth.login('aarav@shopsphere.demo', 'demo123')) SS.app?.navigate('home');
    });
    document.getElementById('intro-demo-admin')?.addEventListener('click', () => {
      if (SS.auth.login('admin@shopsphere.demo', 'admin123')) SS.app?.navigate('admin');
    });
    fLogin?.addEventListener('submit', (e) => {
      e.preventDefault();
      const u = SS.auth.login(
        document.getElementById('intro-login-email').value,
        document.getElementById('intro-login-pass').value
      );
      if (u) SS.app?.navigate(u.role === 'admin' ? 'admin' : 'home');
    });
    fReg?.addEventListener('submit', (e) => {
      e.preventDefault();
      const u = SS.auth.register({
        name: document.getElementById('intro-reg-name').value,
        phone: document.getElementById('intro-reg-phone').value,
        email: document.getElementById('intro-reg-email').value,
        password: document.getElementById('intro-reg-pass').value,
      });
      if (u) SS.app?.navigate('home');
    });
  }

  function renderHomeView(container) {
    const products = SS.storage.getProducts();
    const categories = SS.storage.getCategories();
    const coupons = SS.storage.getCoupons();
    const { escapeHTML, renderStars } = SS.utils;
    const t = SS.i18n?.t || ((k, f) => f || k);

    const trending = SS.recommendations.getTrendingProducts(6);
    const bestSellers = products.filter((p) => p.isBestSeller).slice(0, 6);
    const newArrivals = products.filter((p) => p.isNewArrival).slice(0, 6);
    const recommended = SS.recommendations.getRecommendedForYou(6);
    const recent = SS.recommendations.getRecentlyViewedProducts(6);

    container.innerHTML = `
      <div class="animate-view w-full">
        <!-- FULL-WIDTH COMMERCIAL HERO SECTION -->
        <section class="bg-slate-950 text-white border-b border-slate-800 w-full">
          <div class="w-full px-4 sm:px-6 lg:px-10 xl:px-12 py-14 lg:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div class="lg:col-span-6 space-y-6 text-center lg:text-left flex flex-col items-center lg:items-start">
              <span class="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-blue-600/20 border border-blue-500/30 text-xs font-bold uppercase tracking-wider text-blue-300">
                <span class="w-2 h-2 rounded-full bg-blue-400"></span>
                ${escapeHTML(t('hero_badge', 'CURATED SEASONAL COLLECTION • 42 PRODUCTS'))}
              </span>
              <h1 class="hero-headline text-4xl sm:text-5xl lg:text-[3.5rem] font-extrabold tracking-tight leading-[1.08]">
                ${escapeHTML(t('hero_title', 'Designed for Quality. Curated for Everyday Life.'))}
              </h1>
              <p class="text-base sm:text-lg text-slate-300 max-w-2xl leading-relaxed">
                ${escapeHTML(t('hero_subtitle', 'Shop flagship audio, precision wearables, tailored apparel, clinical skincare, and engineering books with instant comparison and step-by-step tracking.'))}
              </p>
              <div class="flex flex-wrap items-center justify-center lg:justify-start gap-3.5 pt-1">
                <button type="button" data-nav="shop" class="px-7 py-3.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold shadow-lg shadow-blue-600/25 transition flex items-center gap-2">
                  <span>${escapeHTML(t('hero_shop_btn', 'Shop Collection'))}</span>
                  <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6"/></svg>
                </button>
                <button type="button" data-nav="compare" class="px-6 py-3.5 rounded-xl bg-white/10 hover:bg-white/15 border border-white/15 font-bold transition">${escapeHTML(t('hero_compare_btn', 'Compare Products'))}</button>
              </div>
              <div class="pt-5 grid grid-cols-3 gap-6 w-full max-w-md border-t border-slate-800 text-center lg:text-left">
                <div><div class="text-2xl sm:text-3xl font-extrabold">${products.length}</div><div class="text-xs text-slate-400">Curated Products</div></div>
                <div><div class="text-2xl sm:text-3xl font-extrabold">4.8★</div><div class="text-xs text-slate-400">Avg. Rating</div></div>
                <div><div class="text-2xl sm:text-3xl font-extrabold">Free</div><div class="text-xs text-slate-400">Delivery ₹999+</div></div>
              </div>
            </div>
            <div class="lg:col-span-6">
              <img src="assets/images/hero-showcase.jpg" alt="ShopSphere Curated Showcase" class="w-full max-w-2xl mx-auto rounded-3xl shadow-2xl border border-slate-800"/>
            </div>
          </div>
        </section>

        <!-- FULL-WIDTH TRUST STRIP -->
        <section class="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 w-full">
          <div class="w-full px-4 sm:px-6 lg:px-10 xl:px-12 py-4 grid grid-cols-2 lg:grid-cols-4 gap-4 text-xs sm:text-sm text-center">
            <div class="flex items-center justify-center gap-2 font-semibold text-slate-700 dark:text-slate-200"><span class="w-2 h-2 rounded-full bg-blue-600 shrink-0"></span>Free Express Shipping ₹999+</div>
            <div class="flex items-center justify-center gap-2 font-semibold text-slate-700 dark:text-slate-200"><span class="w-2 h-2 rounded-full bg-blue-600 shrink-0"></span>Side-by-Side Comparison</div>
            <div class="flex items-center justify-center gap-2 font-semibold text-slate-700 dark:text-slate-200"><span class="w-2 h-2 rounded-full bg-blue-600 shrink-0"></span>Loyalty Rewards &amp; Gift Cards</div>
            <div class="flex items-center justify-center gap-2 font-semibold text-slate-700 dark:text-slate-200"><span class="w-2 h-2 rounded-full bg-blue-600 shrink-0"></span>5-Step Live Demo Tracking</div>
          </div>
        </section>

        <!-- FEATURED CATEGORIES (FULL WIDTH) -->
        <section class="w-full px-4 sm:px-6 lg:px-10 xl:px-12 py-12 reveal-section">
          <div class="text-center max-w-3xl mx-auto mb-8">
            <h2 class="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">${escapeHTML(t('sec_categories', 'Shop by Department'))}</h2>
            <p class="text-sm sm:text-base text-slate-500 dark:text-slate-400 mt-1.5">${escapeHTML(t('sec_categories_sub', 'Explore curated collections built for daily performance'))}</p>
          </div>
          <div class="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-4">
            ${categories
              .map((cat) => {
                const count = products.filter((p) => p.category === cat.name).length;
                return `
                  <button type="button" data-home-cat="${escapeHTML(cat.name)}" class="group p-5 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 hover:border-blue-600 hover:shadow-lg transition text-center flex flex-col items-center justify-between">
                    <div class="w-12 h-12 rounded-xl bg-slate-900 dark:bg-blue-600 text-white flex items-center justify-center mb-3 group-hover:bg-blue-600 transition">
                      ${getCategoryIconSvg(cat.icon)}
                    </div>
                    <div>
                      <div class="font-bold text-sm text-slate-900 dark:text-white">${escapeHTML(SS.i18n?.translateCategory(cat.name) || cat.name)}</div>
                      <div class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">${count} items</div>
                    </div>
                  </button>
                `;
              })
              .join('')}
          </div>
        </section>

        <!-- SPECIAL OFFERS & COUPON SHOWCASE -->
        <section class="w-full px-4 sm:px-6 lg:px-10 xl:px-12 pb-10 reveal-section">
          <div class="rounded-3xl bg-slate-900 p-6 sm:p-10 text-white shadow-xl border border-slate-800 text-center">
            <span class="text-xs font-bold uppercase tracking-wider text-blue-400">Special Offers • Coupon Engine</span>
            <h2 class="text-2xl sm:text-4xl font-extrabold mt-1 mb-6">${escapeHTML(t('sec_offers', 'Exclusive Offers & Promo Codes'))}</h2>
            <div class="grid grid-cols-1 md:grid-cols-3 gap-5 text-left">
              ${coupons
                .filter((c) => c.active !== false)
                .map(
                  (c) => `
                <div class="rounded-2xl bg-slate-800/80 border border-slate-700 p-5 flex flex-col justify-between gap-3">
                  <div>
                    <div class="flex items-center justify-between">
                      <span class="px-3 py-1 rounded-lg bg-white text-slate-900 font-extrabold text-sm tracking-wider">${escapeHTML(c.code)}</span>
                      <span class="text-xs text-blue-300 font-semibold">Min ₹${c.minOrder}</span>
                    </div>
                    <p class="mt-3 text-sm text-slate-300">${escapeHTML(c.description)}</p>
                  </div>
                  <button type="button" data-copy-coupon="${escapeHTML(c.code)}" class="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-xs font-bold transition">Copy &amp; Apply in Cart</button>
                </div>`
                )
                .join('')}
            </div>
          </div>
        </section>

        <!-- TRENDING PRODUCTS (6 ITEMS FULL WIDTH) -->
        <section class="w-full px-4 sm:px-6 lg:px-10 xl:px-12 py-10 reveal-section">
          <div class="text-center max-w-3xl mx-auto mb-8">
            <h2 class="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">${escapeHTML(t('sec_trending', 'Trending Now'))}</h2>
            <p class="text-sm sm:text-base text-slate-500 dark:text-slate-400 mt-1.5">${escapeHTML(t('sec_trending_sub', 'Most popular customer selections across ShopSphere'))}</p>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-5">
            ${trending.map((p) => renderProductCard(p, { badgeLabel: t('badge_trending', 'Trending') })).join('')}
          </div>
        </section>

        <!-- PERSONALIZED RECOMMENDATIONS (6 ITEMS FULL WIDTH) -->
        <section class="w-full px-4 sm:px-6 lg:px-10 xl:px-12 py-10 reveal-section">
          <div class="rounded-3xl bg-slate-100/80 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 p-6 sm:p-10">
            <div class="text-center max-w-3xl mx-auto mb-8">
              <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 text-xs font-bold mb-2">Rule-Based Recommendations</span>
              <h2 class="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">${escapeHTML(t('sec_recommended', 'Personalized For You'))}</h2>
              <p class="text-sm sm:text-base text-slate-500 dark:text-slate-400 mt-1.5">${escapeHTML(t('sec_recommended_sub', 'Deterministic recommendations powered by your browsing, wishlist & cart activity'))}</p>
            </div>
            <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-5">
              ${recommended.map(({ product, reason }) => renderProductCard(product, { badgeLabel: reason })).join('')}
            </div>
          </div>
        </section>

        <!-- BEST SELLERS (6 ITEMS FULL WIDTH) -->
        <section class="w-full px-4 sm:px-6 lg:px-10 xl:px-12 py-10 reveal-section">
          <div class="text-center max-w-3xl mx-auto mb-8">
            <h2 class="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">${escapeHTML(t('sec_bestsellers', 'Best Sellers'))}</h2>
            <p class="text-sm sm:text-base text-slate-500 dark:text-slate-400 mt-1.5">${escapeHTML(t('sec_bestsellers_sub', 'Highest-rated essentials with proven customer satisfaction'))}</p>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-5">
            ${bestSellers.map((p) => renderProductCard(p, { badgeLabel: t('badge_bestseller', 'Best Seller') })).join('')}
          </div>
        </section>

        <!-- NEW ARRIVALS (6 ITEMS FULL WIDTH) -->
        <section class="w-full px-4 sm:px-6 lg:px-10 xl:px-12 py-10 reveal-section">
          <div class="text-center max-w-3xl mx-auto mb-8">
            <h2 class="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">${escapeHTML(t('sec_new', 'New Arrivals'))}</h2>
            <p class="text-sm sm:text-base text-slate-500 dark:text-slate-400 mt-1.5">${escapeHTML(t('sec_new_sub', 'Fresh releases and newly added catalog editions'))}</p>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-5">
            ${newArrivals.map((p) => renderProductCard(p, { badgeLabel: t('badge_new', 'New') })).join('')}
          </div>
          <div class="mt-8 text-center">
            <button type="button" data-nav="shop" class="px-8 py-3.5 rounded-xl bg-slate-900 dark:bg-blue-600 hover:bg-blue-600 text-white font-bold text-sm shadow-md transition">Browse All ${products.length} Products →</button>
          </div>
        </section>

        <!-- RECENTLY VIEWED CAROUSEL -->
        ${
          recent.length > 0
            ? `<section class="w-full px-4 sm:px-6 lg:px-10 xl:px-12 py-10 reveal-section">
                <div class="text-center max-w-3xl mx-auto mb-8">
                  <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">${escapeHTML(t('sec_recent', 'Recently Viewed'))}</h2>
                  <p class="text-sm sm:text-base text-slate-500 dark:text-slate-400 mt-1">${escapeHTML(t('sec_recent_sub', 'Continue exploring products you checked earlier'))}</p>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-6 gap-5">
                  ${recent.map((p) => renderProductCard(p)).join('')}
                </div>
              </section>`
            : ''
        }

        <!-- CUSTOMER TESTIMONIALS -->
        <section class="w-full px-4 sm:px-6 lg:px-10 xl:px-12 py-12 reveal-section">
          <div class="text-center max-w-3xl mx-auto mb-8">
            <h2 class="text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white">${escapeHTML(t('sec_testimonials', 'Trusted by Modern Shoppers'))}</h2>
            <p class="text-sm sm:text-base text-slate-500 dark:text-slate-400 mt-1">Verified feedback from the ShopSphere community</p>
          </div>
          <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
            ${SS.seedData.testimonials
              .map(
                (tItem) => `
              <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm flex flex-col justify-between text-center">
                <div>
                  <div class="mb-3 flex justify-center">${renderStars(tItem.rating, 16)}</div>
                  <p class="text-sm sm:text-base text-slate-700 dark:text-slate-300 leading-relaxed">"${escapeHTML(tItem.quote)}"</p>
                </div>
                <div class="mt-5 pt-4 border-t border-slate-100 dark:border-slate-800">
                  <div class="font-bold text-sm text-slate-900 dark:text-white">${escapeHTML(tItem.name)}</div>
                  <div class="text-xs text-slate-500">${escapeHTML(tItem.role)}</div>
                </div>
              </div>`
              )
              .join('')}
          </div>
        </section>

        <!-- FULL-WIDTH NEWSLETTER -->
        <section class="w-full px-4 sm:px-6 lg:px-10 xl:px-12 pb-16 reveal-section">
          <div class="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-8 sm:p-10 shadow-sm text-center space-y-5">
            <div class="max-w-2xl mx-auto">
              <h2 class="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">${escapeHTML(t('sec_newsletter', 'Stay Ahead of New Releases & Deals'))}</h2>
              <p class="text-sm sm:text-base text-slate-500 dark:text-slate-400 mt-1.5">${escapeHTML(t('sec_newsletter_sub', 'Join our local demo newsletter for early product drops and seasonal promo codes.'))}</p>
            </div>
            <form id="home-newsletter-form" class="max-w-xl mx-auto flex flex-col sm:flex-row gap-3">
              <input id="newsletter-email" type="email" required placeholder="Enter your email address" class="flex-1 px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-600 outline-none"/>
              <button type="submit" class="px-6 py-3 rounded-xl bg-slate-900 dark:bg-blue-600 hover:bg-blue-600 text-white font-bold text-sm shadow-md transition">${escapeHTML(t('btn_subscribe', 'Subscribe'))}</button>
            </form>
          </div>
        </section>
      </div>
    `;

    bindProductCardActions(container);

    container.querySelectorAll('[data-home-cat]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const cat = btn.dataset.homeCat;
        SS.recommendations.trackCategoryVisit(cat);
        setShopFilter({ categories: [cat], search: '' });
        SS.app?.navigate('shop');
      })
    );

    container.querySelectorAll('[data-copy-coupon]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const code = btn.dataset.copyCoupon;
        navigator.clipboard?.writeText(code).catch(() => {});
        SS.storage.setAppliedCoupon(code);
        SS.utils.showToast(`Coupon ${code} saved! Visit Cart to review your discount.`, 'success');
      })
    );

    document.getElementById('home-newsletter-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('newsletter-email');
      const email = (input?.value || '').trim().toLowerCase();
      if (!email) return;
      const prefs = SS.storage.getPreferences();
      prefs.newsletterEmails = prefs.newsletterEmails || [];
      if (!prefs.newsletterEmails.includes(email)) {
        prefs.newsletterEmails.push(email);
        SS.storage.savePreferences(prefs);
      }
      input.value = '';
      SS.utils.showToast(`Subscribed ${email} to ShopSphere updates!`, 'success');
    });
  }

  function renderShopView(container, queryParams = {}) {
    if (queryParams.category) {
      shopState.categories = queryParams.category === 'All' ? [] : [queryParams.category];
      SS.recommendations.trackCategoryVisit(queryParams.category);
    }
    if (typeof queryParams.q === 'string') {
      shopState.search = queryParams.q;
    }

    const products = SS.storage.getProducts();
    const categories = SS.storage.getCategories();
    const prefs = SS.storage.getPreferences();
    const viewMode = prefs.viewMode || 'grid';
    const { escapeHTML, formatCurrency, getDiscountPercent } = SS.utils;

    const brands = Array.from(new Set(products.map((p) => p.brand))).sort();
    const maxCatalogPrice = Math.max(25000, ...products.map((p) => p.price));
    if (shopState.maxPrice > maxCatalogPrice) shopState.maxPrice = maxCatalogPrice;

    const searchLower = shopState.search.trim().toLowerCase();
    const filtered = products.filter((p) => {
      if (searchLower) {
        const match =
          p.name.toLowerCase().includes(searchLower) ||
          p.brand.toLowerCase().includes(searchLower) ||
          p.category.toLowerCase().includes(searchLower);
        if (!match) return false;
      }
      if (shopState.categories.length > 0 && !shopState.categories.includes(p.category)) return false;
      if (shopState.brand !== 'All' && p.brand !== shopState.brand) return false;
      if (p.price < shopState.minPrice || p.price > shopState.maxPrice) return false;
      if (p.rating < shopState.minRating) return false;
      if (shopState.availability === 'in_stock' && p.stock <= 0) return false;
      if (shopState.availability === 'out_of_stock' && p.stock > 0) return false;
      if (shopState.minDiscount > 0 && getDiscountPercent(p.price, p.originalPrice) < shopState.minDiscount) return false;
      return true;
    });

    filtered.sort((a, b) => {
      switch (shopState.sortBy) {
        case 'price-asc':
          return a.price - b.price;
        case 'price-desc':
          return b.price - a.price;
        case 'rating-desc':
          return b.rating - a.rating || b.reviewsCount - a.reviewsCount;
        case 'discount-desc':
          return getDiscountPercent(b.price, b.originalPrice) - getDiscountPercent(a.price, a.originalPrice);
        case 'newest':
          return new Date(b.createdAt) - new Date(a.createdAt);
        case 'popularity':
        default:
          return (b.soldCount || 0) - (a.soldCount || 0) || b.reviewsCount - a.reviewsCount;
      }
    });

    const totalResults = filtered.length;
    const totalPages = Math.max(1, Math.ceil(totalResults / shopState.perPage));
    if (shopState.page > totalPages) shopState.page = totalPages;
    const startIdx = (shopState.page - 1) * shopState.perPage;
    const paginated = filtered.slice(startIdx, startIdx + shopState.perPage);

    const hasActiveFilters =
      Boolean(shopState.search) ||
      shopState.categories.length > 0 ||
      shopState.brand !== 'All' ||
      shopState.minPrice > 0 ||
      shopState.maxPrice < maxCatalogPrice ||
      shopState.minRating > 0 ||
      shopState.availability !== 'all' ||
      shopState.minDiscount > 0;

    const filterSidebarHtml = `
      <div class="space-y-6">
        <div class="flex items-center justify-between">
          <h2 class="font-extrabold text-base text-slate-900 dark:text-white">Filters</h2>
          <button type="button" id="shop-reset-filters" class="text-xs font-bold text-blue-600 hover:underline">Clear All</button>
        </div>

        <!-- Keyword -->
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Keyword</label>
          <input id="shop-search-input" type="search" value="${escapeHTML(shopState.search)}" placeholder="Name, brand, category..." class="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"/>
        </div>

        <!-- Multi-Category Checkboxes -->
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Categories (Multi-Select)</label>
          <div class="space-y-1.5">
            ${categories
              .map((c) => {
                const checked = shopState.categories.includes(c.name);
                const cnt = products.filter((p) => p.category === c.name).length;
                return `
                  <label class="flex items-center justify-between px-2.5 py-1.5 rounded-xl text-sm cursor-pointer transition ${checked ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 font-bold' : 'hover:bg-slate-100 dark:hover:bg-slate-800'}">
                    <span class="flex items-center gap-2">
                      <input type="checkbox" data-filter-cat-check="${escapeHTML(c.name)}" ${checked ? 'checked' : ''} class="accent-blue-600 rounded"/>
                      <span>${escapeHTML(SS.i18n?.translateCategory(c.name) || c.name)}</span>
                    </span>
                    <span class="text-xs text-slate-400">${cnt}</span>
                  </label>`;
              })
              .join('')}
          </div>
        </div>

        <!-- Min / Max Price -->
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Price Range (₹)</label>
          <div class="grid grid-cols-2 gap-2 mb-2">
            <div>
              <span class="text-[10px] text-slate-400 uppercase font-bold">Min</span>
              <input id="shop-min-price" type="number" min="0" max="${maxCatalogPrice}" step="100" value="${shopState.minPrice}" class="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"/>
            </div>
            <div>
              <span class="text-[10px] text-slate-400 uppercase font-bold">Max</span>
              <input id="shop-max-price" type="number" min="500" max="${maxCatalogPrice}" step="100" value="${shopState.maxPrice}" class="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold"/>
            </div>
          </div>
          <input id="shop-price-range" type="range" min="500" max="${maxCatalogPrice}" step="500" value="${shopState.maxPrice}" class="ss-range w-full cursor-pointer"/>
          <div class="flex justify-between text-[11px] text-slate-400 mt-1">
            <span>${formatCurrency(shopState.minPrice)}</span>
            <span>${formatCurrency(shopState.maxPrice)}</span>
          </div>
        </div>

        <!-- Brand -->
        <div>
          <label for="shop-brand-select" class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Brand</label>
          <select id="shop-brand-select" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-medium">
            <option value="All">All Brands</option>
            ${brands.map((b) => `<option value="${escapeHTML(b)}" ${shopState.brand === b ? 'selected' : ''}>${escapeHTML(b)}</option>`).join('')}
          </select>
        </div>

        <!-- Discount Filter -->
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Discount</label>
          <div class="grid grid-cols-2 gap-1.5 text-xs">
            ${[
              { val: 0, label: 'Any' },
              { val: 10, label: '10% & more' },
              { val: 20, label: '20% & more' },
              { val: 30, label: '30% & more' },
            ]
              .map(
                (d) => `<button type="button" data-filter-disc="${d.val}" class="px-2.5 py-1.5 rounded-xl border font-semibold transition ${shopState.minDiscount === d.val ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300' : 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'}">${d.label}</button>`
              )
              .join('')}
          </div>
        </div>

        <!-- Rating -->
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Minimum Rating</label>
          <div class="space-y-1 text-sm">
            ${[
              { val: 0, label: 'All Ratings' },
              { val: 4.5, label: '4.5★ & above' },
              { val: 4, label: '4.0★ & above' },
              { val: 3, label: '3.0★ & above' },
            ]
              .map(
                (r) => `
              <button type="button" data-filter-rating="${r.val}" class="w-full text-left px-3 py-1.5 rounded-xl transition ${shopState.minRating === r.val ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300 font-bold' : 'hover:bg-slate-100 dark:hover:bg-slate-800'}">${r.label}</button>`
              )
              .join('')}
          </div>
        </div>

        <!-- Availability -->
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-2">Availability</label>
          <select id="shop-availability-select" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-medium">
            <option value="all" ${shopState.availability === 'all' ? 'selected' : ''}>All Products</option>
            <option value="in_stock" ${shopState.availability === 'in_stock' ? 'selected' : ''}>In Stock Only</option>
            <option value="out_of_stock" ${shopState.availability === 'out_of_stock' ? 'selected' : ''}>Out of Stock</option>
          </select>
        </div>
      </div>
    `;

    container.innerHTML = `
      <section class="w-full px-4 sm:px-6 lg:px-10 xl:px-12 py-8 animate-view">
        <div class="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">ShopSphere ${escapeHTML(SS.i18n?.t('nav_shop', 'Catalog') || 'Catalog')}</h1>
            <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">Showing ${paginated.length} of ${totalResults} matching product(s)${shopState.categories.length ? ` in ${escapeHTML(shopState.categories.map((c) => SS.i18n?.translateCategory(c) || c).join(', '))}` : ''}</p>
          </div>
          <div class="flex flex-wrap items-center gap-3">
            <button type="button" id="mobile-filter-toggle" class="lg:hidden px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-bold flex items-center gap-2">
              <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 4a1 1 0 011-1h16a1 1 0 011 1v2.586a1 1 0 01-.293.707l-6.414 6.414a1 1 0 00-.293.707V17l-4 4v-6.586a1 1 0 00-.293-.707L3.293 7.293A1 1 0 013 6.586V4z"/></svg>
              Filters
            </button>
            <select id="shop-sort-select" aria-label="Sort products" class="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold">
              <option value="popularity" ${shopState.sortBy === 'popularity' ? 'selected' : ''}>Sort: Popularity</option>
              <option value="price-asc" ${shopState.sortBy === 'price-asc' ? 'selected' : ''}>Price: Low to High</option>
              <option value="price-desc" ${shopState.sortBy === 'price-desc' ? 'selected' : ''}>Price: High to Low</option>
              <option value="rating-desc" ${shopState.sortBy === 'rating-desc' ? 'selected' : ''}>Top Rated</option>
              <option value="discount-desc" ${shopState.sortBy === 'discount-desc' ? 'selected' : ''}>Highest Discount</option>
              <option value="newest" ${shopState.sortBy === 'newest' ? 'selected' : ''}>Newest First</option>
            </select>
            <div class="inline-flex rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 p-1">
              <button type="button" data-view-mode="grid" aria-label="Grid view" class="px-2.5 py-1.5 rounded-lg text-xs font-bold ${viewMode === 'grid' ? 'bg-slate-900 dark:bg-blue-600 text-white' : 'text-slate-500'}">Grid</button>
              <button type="button" data-view-mode="list" aria-label="List view" class="px-2.5 py-1.5 rounded-lg text-xs font-bold ${viewMode === 'list' ? 'bg-slate-900 dark:bg-blue-600 text-white' : 'text-slate-500'}">List</button>
            </div>
          </div>
        </div>

        ${
          hasActiveFilters
            ? `<div class="mb-5 flex flex-wrap items-center gap-2 text-xs">
                <span class="font-bold text-slate-400 uppercase">Active:</span>
                ${shopState.search ? `<span class="px-2.5 py-1 rounded-full bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-semibold">Search: "${escapeHTML(shopState.search)}"</span>` : ''}
                ${shopState.categories.map((c) => `<span class="px-2.5 py-1 rounded-full bg-slate-200 dark:bg-slate-800 font-semibold">${escapeHTML(c)}</span>`).join('')}
                ${shopState.brand !== 'All' ? `<span class="px-2.5 py-1 rounded-full bg-slate-200 dark:bg-slate-800 font-semibold">Brand: ${escapeHTML(shopState.brand)}</span>` : ''}
                ${shopState.minDiscount > 0 ? `<span class="px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 font-semibold">${shopState.minDiscount}%+ Off</span>` : ''}
                <button type="button" id="shop-chips-clear" class="text-rose-600 font-bold hover:underline ml-1">Reset all</button>
              </div>`
            : ''
        }

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <aside id="shop-filter-panel" class="hidden lg:block lg:col-span-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
            ${filterSidebarHtml}
          </aside>

          <div class="lg:col-span-9">
            ${
              paginated.length === 0
                ? `<div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-10 text-center space-y-4">
                    <h2 class="text-xl font-bold">No Products Match Your Filters</h2>
                    <p class="text-sm text-slate-500 max-w-md mx-auto">Try widening your price range, clearing brand/discount constraints, or exploring a popular category below.</p>
                    <div class="flex flex-wrap justify-center gap-2 pt-1">
                      <button type="button" id="empty-reset-btn" class="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 transition">Clear All Filters</button>
                      ${categories.slice(0, 3).map((c) => `<button type="button" data-empty-cat="${escapeHTML(c.name)}" class="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition">Browse ${escapeHTML(c.name)}</button>`).join('')}
                    </div>
                  </div>`
                : `<div class="${viewMode === 'list' ? 'space-y-4' : 'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-5'}">
                    ${paginated.map((p) => renderProductCard(p, { viewMode })).join('')}
                  </div>`
            }

            ${
              totalPages > 1
                ? `<div class="mt-8 flex items-center justify-center gap-2">
                    <button type="button" data-page-nav="${shopState.page - 1}" ${shopState.page <= 1 ? 'disabled' : ''} class="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 transition">Prev</button>
                    ${Array.from({ length: totalPages }, (_, i) => i + 1)
                      .map(
                        (num) => `<button type="button" data-page-nav="${num}" class="w-10 h-10 rounded-xl text-sm font-bold transition ${num === shopState.page ? 'bg-slate-900 dark:bg-blue-600 text-white' : 'border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'}">${num}</button>`
                      )
                      .join('')}
                    <button type="button" data-page-nav="${shopState.page + 1}" ${shopState.page >= totalPages ? 'disabled' : ''} class="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold disabled:opacity-40 hover:bg-slate-100 dark:hover:bg-slate-800 transition">Next</button>
                  </div>`
                : ''
            }
          </div>
        </div>
      </section>
    `;

    bindProductCardActions(container);

    const panel = document.getElementById('shop-filter-panel');
    document.getElementById('mobile-filter-toggle')?.addEventListener('click', () => {
      panel?.classList.toggle('hidden');
    });

    document.getElementById('shop-search-input')?.addEventListener(
      'input',
      SS.utils.debounce((e) => {
        setShopFilter({ search: e.target.value });
        renderShopView(container);
      }, 260)
    );

    container.querySelectorAll('[data-filter-cat-check]').forEach((cb) =>
      cb.addEventListener('change', () => {
        const cat = cb.dataset.filterCatCheck;
        const next = cb.checked
          ? Array.from(new Set([...shopState.categories, cat]))
          : shopState.categories.filter((c) => c !== cat);
        if (cb.checked) SS.recommendations.trackCategoryVisit(cat);
        setShopFilter({ categories: next });
        renderShopView(container);
      })
    );

    document.getElementById('shop-min-price')?.addEventListener('change', (e) => {
      const val = Math.max(0, Number(e.target.value) || 0);
      setShopFilter({ minPrice: Math.min(val, shopState.maxPrice) });
      renderShopView(container);
    });

    const updateMaxPrice = (val) => {
      const clean = Math.max(shopState.minPrice, Number(val) || 500);
      setShopFilter({ maxPrice: clean });
      renderShopView(container);
    };
    document.getElementById('shop-max-price')?.addEventListener('change', (e) => updateMaxPrice(e.target.value));
    document.getElementById('shop-price-range')?.addEventListener('change', (e) => updateMaxPrice(e.target.value));

    document.getElementById('shop-brand-select')?.addEventListener('change', (e) => {
      setShopFilter({ brand: e.target.value });
      renderShopView(container);
    });

    container.querySelectorAll('[data-filter-disc]').forEach((btn) =>
      btn.addEventListener('click', () => {
        setShopFilter({ minDiscount: Number(btn.dataset.filterDisc) });
        renderShopView(container);
      })
    );

    container.querySelectorAll('[data-filter-rating]').forEach((btn) =>
      btn.addEventListener('click', () => {
        setShopFilter({ minRating: Number(btn.dataset.filterRating) });
        renderShopView(container);
      })
    );

    document.getElementById('shop-availability-select')?.addEventListener('change', (e) => {
      setShopFilter({ availability: e.target.value });
      renderShopView(container);
    });

    document.getElementById('shop-sort-select')?.addEventListener('change', (e) => {
      setShopFilter({ sortBy: e.target.value });
      renderShopView(container);
    });

    container.querySelectorAll('[data-view-mode]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const p = SS.storage.getPreferences();
        p.viewMode = btn.dataset.viewMode;
        SS.storage.savePreferences(p);
        renderShopView(container);
      })
    );

    container.querySelectorAll('[data-page-nav]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const target = Number(btn.dataset.pageNav);
        if (target >= 1 && target <= totalPages) {
          shopState.page = target;
          renderShopView(container);
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }
      })
    );

    const doReset = () => {
      resetShopFilters();
      renderShopView(container);
    };
    document.getElementById('shop-reset-filters')?.addEventListener('click', doReset);
    document.getElementById('shop-chips-clear')?.addEventListener('click', doReset);
    document.getElementById('empty-reset-btn')?.addEventListener('click', doReset);
    container.querySelectorAll('[data-empty-cat]').forEach((btn) =>
      btn.addEventListener('click', () => {
        resetShopFilters();
        setShopFilter({ categories: [btn.dataset.emptyCat] });
        renderShopView(container);
      })
    );
    SS.i18n?.translatePageContent(container);
  }

  function isVerifiedBuyer(reviewerName, productId) {
    const orders = SS.storage.getOrders();
    const clean = (reviewerName || '').trim().toLowerCase();
    return orders.some(
      (o) =>
        o.status !== 'Cancelled' &&
        (o.customerName || '').trim().toLowerCase() === clean &&
        (o.items || []).some((it) => it.productId === productId)
    );
  }

  function renderProductDetailView(container, productId) {
    const products = SS.storage.getProducts();
    const product = products.find((p) => p.id === productId);
    if (!product) {
      container.innerHTML = `
        <section class="max-w-3xl mx-auto px-4 py-16 text-center animate-view">
          <h1 class="text-2xl font-bold">Product Not Found</h1>
          <p class="mt-2 text-slate-500">The product you requested may have been removed.</p>
          <button data-nav="shop" class="mt-6 px-6 py-3 rounded-xl bg-blue-600 text-white font-bold">Back to Shop</button>
        </section>
      `;
      return;
    }

    SS.recommendations.trackProductView(product.id);
    const { formatCurrency, escapeHTML, getDiscountPercent, renderStars, safeImageSrc, getImgFallbackAttr, getProductVariantPricing, getEstimatedDelivery, formatDate } = SS.utils;

    const selectedVariant = buildInitialVariantMap(product);
    let activeImageIdx = 0;
    let selectedQty = 1;

    const renderView = () => {
      const pricing = getProductVariantPricing(product, selectedVariant);
      const disc = getDiscountPercent(pricing.unitPrice, pricing.unitOriginalPrice);
      const wished = SS.wishlist.isInWishlist(product.id);
      const priceWatched = SS.wishlist.isPriceWatched(product.id);
      const compared = SS.comparison.isInComparison(product.id);
      const similar = SS.recommendations.getSimilarProducts(product, 6);
      const fbt = SS.recommendations.getFrequentlyBoughtTogether(product, 2);
      const recent = SS.recommendations.getRecentlyViewedProducts(6, product.id);
      const alts = product.imageAlts || [];
      const user = SS.auth.getCurrentUser();
      const stockAlerts = SS.storage.getStockAlerts();
      const hasStockAlert = stockAlerts.some((a) => a.productId === product.id);
      const qaMap = SS.storage.getProductQA();
      const qaList = qaMap[product.id] || [];

      const fbtBundleTotal = product.price + fbt.reduce((s, x) => s + x.price, 0);

      container.innerHTML = `
        <section class="w-full px-4 sm:px-6 lg:px-10 xl:px-12 py-8 animate-view">
          <!-- Breadcrumbs -->
          <nav aria-label="Breadcrumb" class="text-xs sm:text-sm text-slate-500 mb-6 flex items-center gap-2 flex-wrap">
            <a href="#home" class="hover:text-blue-600">Home</a><span>/</span>
            <a href="#shop?category=${encodeURIComponent(product.category)}" class="hover:text-blue-600">${escapeHTML(product.category)}</a><span>/</span>
            <span class="text-slate-900 dark:text-white font-semibold truncate">${escapeHTML(product.name)}</span>
          </nav>

          <div class="grid grid-cols-1 lg:grid-cols-12 gap-10">
            <!-- Gallery with Hover Zoom & Fullscreen Lightbox -->
            <div class="lg:col-span-6 space-y-4">
              <div id="pd-zoom-stage" class="pd-zoom-stage relative bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 flex items-center justify-center h-[380px] sm:h-[450px] shadow-sm">
                <img id="pd-main-img" src="${escapeHTML(safeImageSrc(product.images[activeImageIdx]))}" alt="${escapeHTML(alts[activeImageIdx] || product.name)}" ${getImgFallbackAttr()} class="max-h-80 sm:max-h-96 object-contain rounded-xl"/>
                <div class="absolute bottom-4 right-4 flex items-center gap-2">
                  <button type="button" id="pd-gallery-tryon" title="Try It On in Studio" aria-label="Try It On in Studio" class="px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 shadow transition">
                    <span>✨ ${SS.visualizer?.classifyProductTryOn?.(product)?.supported !== false ? 'Try It On' : 'Preview Item'}</span>
                  </button>
                  <button type="button" id="pd-fullscreen-btn" title="Full-screen preview" aria-label="Full-screen preview" class="px-3 py-1.5 rounded-xl bg-slate-900/85 hover:bg-blue-600 text-white text-xs font-bold flex items-center gap-1.5 shadow transition">
                    <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5v-4m0 4h-4m4 0l-5-5"/></svg>
                    Expand
                  </button>
                </div>
              </div>
              <div class="grid grid-cols-3 gap-3">
                ${product.images
                  .map(
                    (img, idx) => `
                  <button type="button" data-pd-thumb-idx="${idx}" class="p-3 rounded-2xl bg-white dark:bg-slate-900 border ${idx === activeImageIdx ? 'border-blue-600 ring-2 ring-blue-500/20' : 'border-slate-200 dark:border-slate-800'} hover:border-blue-500 flex items-center justify-center h-24 transition">
                    <img src="${escapeHTML(safeImageSrc(img))}" alt="${escapeHTML(alts[idx] || `${product.name} angle ${idx + 1}`)}" ${getImgFallbackAttr()} class="max-h-16 object-contain rounded"/>
                  </button>`
                  )
                  .join('')}
              </div>
            </div>

            <!-- Info, Variants & Purchase Actions -->
            <div class="lg:col-span-6 space-y-5">
              <div>
                <span class="inline-flex px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs font-bold uppercase tracking-wider">${escapeHTML(product.brand)}</span>
                <h1 class="mt-3 text-2xl sm:text-4xl font-extrabold text-slate-900 dark:text-white leading-tight">${escapeHTML(product.name)}</h1>
                <div class="mt-3 flex flex-wrap items-center gap-3 text-sm">
                  ${renderStars(product.rating, 16)}
                  <span class="font-bold">${product.rating.toFixed(1)}</span>
                  <span class="text-slate-500">(${product.reviewsCount} ratings)</span>
                  <span class="px-2.5 py-0.5 rounded-full text-xs font-bold ${product.stock > 5 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400' : product.stock > 0 ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400' : 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400'}">
                    ${product.stock > 5 ? `In Stock (${product.stock} available)` : product.stock > 0 ? `Low Stock (Only ${product.stock} left)` : 'Out of Stock'}
                  </span>
                </div>
              </div>

              <div class="p-5 rounded-2xl bg-slate-50 dark:bg-slate-900/70 border border-slate-200 dark:border-slate-800 space-y-2">
                <div class="flex flex-wrap items-baseline gap-3">
                  <span id="pd-live-price" class="text-3xl font-extrabold text-slate-900 dark:text-white">${formatCurrency(pricing.unitPrice)}</span>
                  ${pricing.unitOriginalPrice > pricing.unitPrice ? `<span class="text-base text-slate-400 line-through">${formatCurrency(pricing.unitOriginalPrice)}</span>` : ''}
                  ${disc > 0 ? `<span class="px-2.5 py-1 rounded-full bg-emerald-600 text-white text-xs font-bold">Save ${disc}%</span>` : ''}
                </div>
                <div class="text-xs text-slate-500 flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span>Inclusive of demo taxes • Free delivery ₹999+</span>
                  <span class="font-semibold text-emerald-600 dark:text-emerald-400">Est. Delivery: ${getEstimatedDelivery(2, 4)}</span>
                </div>
              </div>

              <p class="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed">${escapeHTML(product.description)}</p>

              <!-- Variant Selectors -->
              <div class="space-y-4">
                ${renderVariantSelectorHtml(product, selectedVariant, 'pdvar')}
              </div>

              <!-- Quantity & CTAs or Back-in-Stock Alert -->
              ${
                product.stock > 0
                  ? `<div class="space-y-3 pt-1">
                      <div class="flex flex-wrap items-center gap-3">
                        <div class="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
                          <button type="button" id="pd-qty-dec" aria-label="Decrease quantity" class="w-11 h-11 font-bold text-lg hover:bg-slate-100 dark:hover:bg-slate-800 rounded-l-xl">−</button>
                          <span id="pd-qty-val" class="w-12 text-center font-extrabold">${selectedQty}</span>
                          <button type="button" id="pd-qty-inc" aria-label="Increase quantity" class="w-11 h-11 font-bold text-lg hover:bg-slate-100 dark:hover:bg-slate-800 rounded-r-xl">+</button>
                        </div>
                        <button type="button" id="pd-add-cart" class="flex-1 min-w-[150px] py-3.5 px-6 rounded-xl font-bold text-sm bg-slate-900 dark:bg-blue-600 hover:bg-blue-600 text-white shadow-md transition">Add to Cart</button>
                        <button type="button" id="pd-buy-now" class="flex-1 min-w-[150px] py-3.5 px-6 rounded-xl font-bold text-sm bg-blue-600 hover:bg-blue-700 text-white shadow-md transition">Buy Now</button>
                      </div>
                    </div>`
                  : `<div class="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 space-y-3">
                      <div class="text-sm font-bold text-rose-700 dark:text-rose-300">Currently Out of Stock — Notify Me When Restocked</div>
                      ${
                        hasStockAlert
                          ? `<div class="text-xs font-semibold text-emerald-700 dark:text-emerald-400">✓ You are subscribed for a demo restock notification on this product.</div>`
                          : `<form id="pd-stock-alert-form" class="flex gap-2">
                              <input id="pd-stock-alert-email" type="email" required value="${escapeHTML(user?.email || '')}" placeholder="Enter email for restock alert..." class="flex-1 px-3.5 py-2 rounded-xl border border-rose-200 dark:border-rose-800 bg-white dark:bg-slate-900 text-xs"/>
                              <button type="submit" class="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-blue-600 transition">Notify Me</button>
                            </form>`
                      }
                    </div>`
              }

              <div class="flex flex-wrap gap-2.5">
                <button type="button" id="pd-visualize-btn" class="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs sm:text-sm font-bold flex items-center gap-2 shadow-sm transition">
                  <span>✨ ${SS.visualizer?.classifyProductTryOn?.(product)?.supported !== false ? 'Try It On' : 'Preview Item'}</span>
                </button>
                <button type="button" id="pd-wishlist" class="px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold flex items-center gap-2 transition ${wished ? 'border-rose-500 text-rose-600 bg-rose-50 dark:bg-rose-950/30' : 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'}">
                  <span>${wished ? '♥ Saved in Wishlist' : '♡ Wishlist'}</span>
                </button>
                <button type="button" id="pd-compare" class="px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold flex items-center gap-2 transition ${compared ? 'border-blue-600 text-blue-600 bg-blue-50 dark:bg-blue-950/30' : 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'}">
                  <span>${compared ? '✓ Comparing' : '⇄ Compare'}</span>
                </button>
                <button type="button" id="pd-price-watch" class="px-4 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold flex items-center gap-2 transition ${priceWatched ? 'border-emerald-600 text-emerald-700 bg-emerald-50 dark:bg-emerald-950/30 dark:text-emerald-300' : 'border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800'}">
                  <span>${priceWatched ? '✓ Watching Price Drop' : '🔔 Price Drop Alert'}</span>
                </button>
              </div>

              <!-- Specifications Table -->
              <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 overflow-hidden">
                <div class="px-5 py-3.5 bg-slate-50 dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800 font-bold text-sm">Technical Specifications</div>
                <dl class="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  ${Object.entries(product.specs || {})
                    .map(
                      ([k, v]) => `
                    <div class="px-5 py-3 grid grid-cols-3 gap-2">
                      <dt class="font-semibold text-slate-500">${escapeHTML(k.replace(/([A-Z])/g, ' $1').trim())}</dt>
                      <dd class="col-span-2 text-slate-900 dark:text-slate-200 font-medium">${escapeHTML(v)}</dd>
                    </div>`
                    )
                    .join('')}
                </dl>
              </div>
            </div>
          </div>

          <!-- Frequently Bought Together -->
          ${
            fbt.length > 0 && product.stock > 0
              ? `<div class="mt-12 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm">
                  <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
                    <div>
                      <h2 class="text-xl font-extrabold">Frequently Bought Together</h2>
                      <p class="text-xs text-slate-500 mt-0.5">Curated bundle matched from historical orders and complementary categories</p>
                    </div>
                    <div class="flex items-center gap-4">
                      <div class="text-right">
                        <div class="text-xs text-slate-500">Bundle Total</div>
                        <div class="text-xl font-extrabold text-slate-900 dark:text-white">${formatCurrency(fbtBundleTotal)}</div>
                      </div>
                      <button type="button" id="pd-add-bundle" class="px-5 py-3 rounded-xl bg-slate-900 dark:bg-blue-600 hover:bg-blue-600 text-white text-xs sm:text-sm font-bold transition">Add All ${1 + fbt.length} to Cart</button>
                    </div>
                  </div>
                  <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    ${[product, ...fbt]
                      .map(
                        (item, idx) => `
                      <div class="flex items-center gap-3 p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800">
                        <img src="${escapeHTML(safeImageSrc(item.images[0]))}" alt="${escapeHTML(item.name)}" ${getImgFallbackAttr()} class="w-14 h-14 object-contain bg-white dark:bg-slate-900 rounded-xl p-1 shrink-0"/>
                        <div class="min-w-0">
                          <span class="text-[10px] font-bold uppercase text-blue-600">${idx === 0 ? 'Current Item' : 'Recommended Add-On'}</span>
                          <a href="#product?id=${encodeURIComponent(item.id)}" class="block text-xs font-bold text-slate-900 dark:text-white hover:text-blue-600 line-clamp-1">${escapeHTML(item.name)}</a>
                          <div class="text-xs font-extrabold mt-0.5">${formatCurrency(item.price)}</div>
                        </div>
                      </div>`
                      )
                      .join('')}
                  </div>
                </div>`
              : ''
          }

          <!-- Customer Reviews & Write Review -->
          <div class="mt-12 grid grid-cols-1 lg:grid-cols-12 gap-8">
            <div class="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6">
              <h2 class="text-xl font-extrabold mb-4">Customer Reviews (${(product.reviews || []).length})</h2>
              <div class="space-y-4">
                ${
                  (product.reviews || []).length === 0
                    ? `<p class="text-sm text-slate-500">No reviews yet. Be the first to review!</p>`
                    : product.reviews
                        .map((r) => {
                          const verified = Boolean(r.verified || isVerifiedBuyer(r.user, product.id));
                          return `
                          <div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                            <div class="flex flex-wrap items-center justify-between gap-2 mb-1">
                              <div class="flex items-center gap-2">
                                <span class="font-bold text-sm">${escapeHTML(r.user)}</span>
                                ${verified ? `<span class="px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-400 text-[10px] font-bold">✓ Verified Purchase</span>` : ''}
                              </div>
                              <span class="text-xs text-slate-400">${escapeHTML(r.date)}</span>
                            </div>
                            <div class="mb-2">${renderStars(r.rating, 13)}</div>
                            <p class="text-sm text-slate-600 dark:text-slate-300">${escapeHTML(r.comment)}</p>
                          </div>`;
                        })
                        .join('')
                }
              </div>
            </div>

            <div class="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6">
              <h3 class="text-lg font-extrabold mb-3">Write a Customer Review</h3>
              <form id="pd-review-form" class="space-y-3">
                <div>
                  <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Rating</label>
                  <select id="pd-rev-rating" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                    <option value="5">5 ★ — Excellent</option>
                    <option value="4">4 ★ — Very Good</option>
                    <option value="3">3 ★ — Good</option>
                    <option value="2">2 ★ — Fair</option>
                    <option value="1">1 ★ — Poor</option>
                  </select>
                </div>
                <div>
                  <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Your Review</label>
                  <textarea id="pd-rev-comment" rows="3" required minlength="5" placeholder="Share your experience with this product..." class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"></textarea>
                </div>
                <button type="submit" class="w-full py-2.5 rounded-xl bg-slate-900 dark:bg-blue-600 hover:bg-blue-600 text-white text-sm font-bold transition">Submit Review</button>
              </form>
            </div>
          </div>

          <!-- Product Q&A Section -->
          <div class="mt-12 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm">
            <div class="flex flex-wrap items-center justify-between gap-4 mb-6">
              <div>
                <h2 class="text-xl font-extrabold">Questions &amp; Answers (${qaList.length})</h2>
                <p class="text-xs text-slate-500 mt-0.5">Ask product questions and browse community or brand answers</p>
              </div>
            </div>
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-8">
              <div class="lg:col-span-7 space-y-3">
                ${
                  qaList.length === 0
                    ? `<p class="text-sm text-slate-500 py-2">No questions asked yet. Ask the first question!</p>`
                    : qaList
                        .map(
                          (q) => `
                        <div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-800 space-y-2">
                          <div class="text-sm font-bold text-slate-900 dark:text-white">Q: ${escapeHTML(q.question)}</div>
                          <div class="text-[11px] text-slate-400">Asked by ${escapeHTML(q.author)} • ${formatDate(q.createdAt)}</div>
                          ${
                            q.answer
                              ? `<div class="pt-2 border-t border-slate-200/70 dark:border-slate-700 text-sm text-slate-700 dark:text-slate-300">
                                  <strong class="text-blue-600 dark:text-blue-400">A:</strong> ${escapeHTML(q.answer)}
                                  <div class="text-[11px] text-slate-400 mt-0.5">Answered by ${escapeHTML(q.answeredBy || 'ShopSphere Team')}</div>
                                </div>`
                              : `<form data-qa-reply="${escapeHTML(q.id)}" class="pt-2 flex gap-2">
                                  <input type="text" required minlength="4" placeholder="Write a demo answer..." class="flex-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs"/>
                                  <button type="submit" class="px-3 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-bold">Answer</button>
                                </form>`
                          }
                        </div>`
                        )
                        .join('')
                }
              </div>
              <form id="pd-qa-form" class="lg:col-span-5 space-y-3">
                <label class="block text-xs font-bold uppercase text-slate-500">Ask a Question About This Product</label>
                <textarea id="pd-qa-input" rows="3" required minlength="6" placeholder="e.g., What is the warranty coverage or sizing fit?" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"></textarea>
                <button type="submit" class="w-full py-2.5 rounded-xl bg-slate-900 dark:bg-blue-600 hover:bg-blue-600 text-white text-sm font-bold transition">Post Question</button>
              </form>
            </div>
          </div>

          <!-- Related Products -->
          ${
            similar.length > 0
              ? `<div class="mt-14">
                  <h2 class="text-2xl font-extrabold mb-6">Related Products in ${escapeHTML(product.category)}</h2>
                  <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-5">
                    ${similar.map((p) => renderProductCard(p)).join('')}
                  </div>
                </div>`
              : ''
          }

          <!-- Recently Viewed -->
          ${
            recent.length > 0
              ? `<div class="mt-14">
                  <h2 class="text-2xl font-extrabold mb-6">Recently Viewed</h2>
                  <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 xl:grid-cols-6 gap-5">
                    ${recent.map((p) => renderProductCard(p)).join('')}
                  </div>
                </div>`
              : ''
          }
        </section>
      `;

      bindProductCardActions(container);

      // Hover Zoom Stage
      const stage = document.getElementById('pd-zoom-stage');
      const mainImg = document.getElementById('pd-main-img');
      if (stage && mainImg) {
        stage.addEventListener('mousemove', (e) => {
          const rect = stage.getBoundingClientRect();
          const x = ((e.clientX - rect.left) / rect.width) * 100;
          const y = ((e.clientY - rect.top) / rect.height) * 100;
          mainImg.style.transformOrigin = `${x}% ${y}%`;
          stage.classList.add('is-zooming');
        });
        stage.addEventListener('mouseleave', () => {
          stage.classList.remove('is-zooming');
          mainImg.style.transformOrigin = 'center center';
        });
        mainImg.addEventListener('click', () => openFullscreenGallery(product.images, alts, activeImageIdx));
      }
      document.getElementById('pd-gallery-tryon')?.addEventListener('click', (e) => {
        e.stopPropagation();
        SS.visualizer?.openVisualizer(product.id, { ...selectedVariant });
      });
      document.getElementById('pd-fullscreen-btn')?.addEventListener('click', (e) => {
        e.stopPropagation();
        openFullscreenGallery(product.images, alts, activeImageIdx);
      });

      // Thumbnail switching
      container.querySelectorAll('[data-pd-thumb-idx]').forEach((btn) =>
        btn.addEventListener('click', () => {
          activeImageIdx = Number(btn.dataset.pdThumbIdx);
          renderView();
        })
      );

      // Variant selection
      container.querySelectorAll('[data-pdvar-group]').forEach((btn) =>
        btn.addEventListener('click', () => {
          selectedVariant[btn.dataset.pdvarGroup] = btn.dataset.pdvarVal;
          renderView();
        })
      );

      const qtyDisplay = document.getElementById('pd-qty-val');
      document.getElementById('pd-qty-dec')?.addEventListener('click', () => {
        if (selectedQty > 1) {
          selectedQty -= 1;
          qtyDisplay.textContent = String(selectedQty);
        }
      });
      document.getElementById('pd-qty-inc')?.addEventListener('click', () => {
        if (selectedQty < product.stock) {
          selectedQty += 1;
          qtyDisplay.textContent = String(selectedQty);
        } else {
          SS.utils.showToast(`Only ${product.stock} unit(s) available in stock.`, 'warning');
        }
      });

      document.getElementById('pd-add-cart')?.addEventListener('click', () => {
        SS.cart.addToCart(product.id, selectedQty, { ...selectedVariant });
      });
      document.getElementById('pd-buy-now')?.addEventListener('click', () => {
        if (SS.cart.addToCart(product.id, selectedQty, { ...selectedVariant })) {
          SS.app?.navigate('checkout');
        }
      });
      document.getElementById('pd-visualize-btn')?.addEventListener('click', () => {
        SS.visualizer?.openVisualizer(product.id, { ...selectedVariant });
      });
      document.getElementById('pd-add-bundle')?.addEventListener('click', () => {
        SS.cart.addToCart(product.id, 1, { ...selectedVariant });
        fbt.forEach((item) => SS.cart.addToCart(item.id, 1));
      });
      document.getElementById('pd-wishlist')?.addEventListener('click', () => {
        SS.wishlist.toggleWishlist(product.id);
        renderView();
      });
      document.getElementById('pd-compare')?.addEventListener('click', () => {
        SS.comparison.toggleCompare(product.id);
        renderView();
      });
      document.getElementById('pd-price-watch')?.addEventListener('click', () => {
        SS.wishlist.togglePriceWatch(product.id);
        renderView();
      });

      document.getElementById('pd-stock-alert-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = document.getElementById('pd-stock-alert-email').value.trim();
        const alerts = SS.storage.getStockAlerts();
        alerts.push({ productId: product.id, email, createdAt: new Date().toISOString() });
        SS.storage.saveStockAlerts(alerts);
        SS.utils.showToast(`Subscribed ${email} for restock alert on "${product.name}".`, 'success');
        renderView();
      });

      document.getElementById('pd-review-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const rating = Number(document.getElementById('pd-rev-rating').value);
        const comment = document.getElementById('pd-rev-comment').value.trim();
        const currentUser = SS.auth.getCurrentUser();
        const reviewerName = currentUser ? currentUser.name : 'Guest Shopper';
        const allProducts = SS.storage.getProducts();
        const idx = allProducts.findIndex((p) => p.id === product.id);
        if (idx === -1) return;

        allProducts[idx].reviews = allProducts[idx].reviews || [];
        allProducts[idx].reviews.unshift({
          user: reviewerName,
          rating,
          comment,
          date: new Date().toISOString().slice(0, 10),
          verified: isVerifiedBuyer(reviewerName, product.id),
        });
        allProducts[idx].reviewsCount = (allProducts[idx].reviewsCount || 0) + 1;
        const avg =
          allProducts[idx].reviews.reduce((sum, r) => sum + r.rating, 0) / allProducts[idx].reviews.length;
        allProducts[idx].rating = Number(((allProducts[idx].rating + avg) / 2).toFixed(1));
        SS.storage.saveProducts(allProducts);
        product.reviews = allProducts[idx].reviews;
        product.reviewsCount = allProducts[idx].reviewsCount;
        product.rating = allProducts[idx].rating;
        SS.utils.showToast('Thank you! Your review has been published.', 'success');
        renderView();
      });

      document.getElementById('pd-qa-form')?.addEventListener('submit', (e) => {
        e.preventDefault();
        const question = document.getElementById('pd-qa-input').value.trim();
        if (!question) return;
        const currentUser = SS.auth.getCurrentUser();
        const map = SS.storage.getProductQA();
        map[product.id] = map[product.id] || [];
        map[product.id].unshift({
          id: SS.utils.generateId('qa'),
          author: currentUser ? currentUser.name : 'Shopper',
          question,
          answer: `Demo Team Note: "${product.name}" ships with full ${product.specs?.Warranty || 'standard'} coverage and verified quality inspection.`,
          answeredBy: `${product.brand} Specialist`,
          createdAt: new Date().toISOString(),
        });
        SS.storage.saveProductQA(map);
        SS.utils.showToast('Your question has been posted with a demo response!', 'success');
        renderView();
      });

      container.querySelectorAll('[data-qa-reply]').forEach((form) =>
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          const ansText = form.querySelector('input').value.trim();
          const qid = form.dataset.qaReply;
          const map = SS.storage.getProductQA();
          const currentUser = SS.auth.getCurrentUser();
          map[product.id] = (map[product.id] || []).map((q) =>
            q.id === qid ? { ...q, answer: ansText, answeredBy: currentUser?.name || 'Community Member' } : q
          );
          SS.storage.saveProductQA(map);
          SS.utils.showToast('Answer added!', 'success');
          renderView();
        })
      );
      SS.i18n?.translatePageContent(container);
    };

    renderView();
  }

  SS.products = {
    shopState,
    setShopFilter,
    resetShopFilters,
    renderProductCard,
    bindProductCardActions,
    openQuickView,
    openFullscreenGallery,
    renderIntroView,
    renderHomeView,
    renderShopView,
    renderProductDetailView,
  };
})((window.ShopSphere = window.ShopSphere || {}));
