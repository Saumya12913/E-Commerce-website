/**
 * ShopSphere — Product Comparison System (Up to 4 Products) & Comparison History
 * Highlights lowest-priced and highest-rated products in a responsive comparison table.
 */
(function (SS) {
  'use strict';

  const MAX_COMPARE = 4;

  function getComparisonIds() {
    return SS.storage.getComparison();
  }

  function isInComparison(productId) {
    return getComparisonIds().includes(productId);
  }

  function recordComparisonHistory(ids) {
    if (!Array.isArray(ids) || ids.length < 2) return;
    const sortedKey = [...ids].sort().join(',');
    const history = SS.storage.getComparisonHistory();
    const filtered = history.filter((entry) => [...(entry.productIds || [])].sort().join(',') !== sortedKey);
    filtered.unshift({
      id: SS.utils.generateId('cmp'),
      productIds: [...ids],
      createdAt: new Date().toISOString(),
    });
    SS.storage.saveComparisonHistory(filtered.slice(0, 6));
  }

  function toggleCompare(productId) {
    const products = SS.storage.getProducts();
    const product = products.find((p) => p.id === productId);
    const ids = getComparisonIds();

    if (ids.includes(productId)) {
      const next = ids.filter((id) => id !== productId);
      SS.storage.saveComparison(next);
      SS.utils.showToast(`Removed "${product?.name || 'product'}" from comparison.`, 'info');
    } else {
      if (ids.length >= MAX_COMPARE) {
        SS.utils.showToast(`You can compare up to ${MAX_COMPARE} products at a time. Remove one first.`, 'warning');
        return false;
      }
      const next = [...ids, productId];
      SS.storage.saveComparison(next);
      if (next.length >= 2) recordComparisonHistory(next);
      SS.utils.showToast(`Added "${product?.name || 'product'}" to comparison (${next.length}/${MAX_COMPARE}).`, 'success');
    }

    SS.app?.updateHeaderBadges();
    renderFloatingCompareBar();
    return true;
  }

  function removeFromCompare(productId) {
    const next = getComparisonIds().filter((id) => id !== productId);
    SS.storage.saveComparison(next);
    SS.app?.updateHeaderBadges();
    renderFloatingCompareBar();
    SS.app?.refreshCurrentView();
  }

  function clearCompare() {
    SS.storage.saveComparison([]);
    SS.app?.updateHeaderBadges();
    renderFloatingCompareBar();
    SS.app?.refreshCurrentView();
  }

  function loadComparisonPreset(productIds) {
    const validMap = new Set(SS.storage.getProducts().map((p) => p.id));
    const cleaned = (productIds || []).filter((id) => validMap.has(id)).slice(0, MAX_COMPARE);
    SS.storage.saveComparison(cleaned);
    SS.app?.updateHeaderBadges();
    renderFloatingCompareBar();
    SS.app?.refreshCurrentView();
    SS.utils.showToast(`Loaded ${cleaned.length} products into comparison.`, 'success');
  }

  function renderFloatingCompareBar() {
    const bar = document.getElementById('compare-floating-bar');
    if (!bar) return;

    const ids = getComparisonIds();
    const currentHash = (window.location.hash || '').split('?')[0];
    if (ids.length === 0 || currentHash === '#compare') {
      bar.classList.add('hidden');
      bar.innerHTML = '';
      return;
    }

    const productMap = new Map(SS.storage.getProducts().map((p) => [p.id, p]));
    const items = ids.map((id) => productMap.get(id)).filter(Boolean);
    if (items.length === 0) {
      bar.classList.add('hidden');
      return;
    }

    const { escapeHTML, safeImageSrc, getImgFallbackAttr } = SS.utils;
    bar.classList.remove('hidden');
    bar.innerHTML = `
      <div class="max-w-5xl mx-auto bg-slate-900/95 dark:bg-slate-800/95 backdrop-blur-md text-white rounded-2xl shadow-2xl border border-slate-700 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-3 overflow-x-auto no-scrollbar">
          <span class="text-xs font-bold uppercase tracking-wider text-blue-400 shrink-0">Compare (${items.length}/${MAX_COMPARE})</span>
          <div class="flex items-center gap-2">
            ${items
              .map(
                (p) => `
              <div class="flex items-center gap-2 bg-slate-800 dark:bg-slate-900 border border-slate-700 rounded-xl px-2 py-1 shrink-0">
                <img src="${escapeHTML(safeImageSrc(p.images[0]))}" alt="${escapeHTML(p.name)}" ${getImgFallbackAttr()} class="w-7 h-7 object-contain bg-white rounded-md p-0.5"/>
                <span class="text-xs font-medium max-w-[110px] truncate">${escapeHTML(p.name)}</span>
                <button type="button" data-bar-remove="${escapeHTML(p.id)}" aria-label="Remove from compare" class="text-slate-400 hover:text-rose-400 text-xs font-bold px-1">×</button>
              </div>`
              )
              .join('')}
          </div>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <button type="button" id="bar-compare-clear" class="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-300 hover:bg-slate-800 transition">Clear</button>
          <button type="button" data-nav="compare" class="px-4 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow transition">Compare Now →</button>
        </div>
      </div>
    `;

    bar.querySelectorAll('[data-bar-remove]').forEach((btn) =>
      btn.addEventListener('click', () => removeFromCompare(btn.dataset.barRemove))
    );
    document.getElementById('bar-compare-clear')?.addEventListener('click', clearCompare);
  }

  function renderHistorySection(productMap) {
    const history = SS.storage.getComparisonHistory();
    const { escapeHTML, safeImageSrc, getImgFallbackAttr, formatDate } = SS.utils;
    const validEntries = history
      .map((h) => ({
        ...h,
        items: (h.productIds || []).map((id) => productMap.get(id)).filter(Boolean),
      }))
      .filter((h) => h.items.length >= 2);

    if (validEntries.length === 0) return '';

    return `
      <div class="mt-10 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
        <div class="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 class="text-lg font-extrabold text-slate-900 dark:text-white">Recently Compared Products</h2>
            <p class="text-xs text-slate-500">Restore any previous comparison set in one click</p>
          </div>
          <button type="button" id="cmp-history-clear" class="text-xs font-bold text-rose-600 hover:underline">Clear History</button>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          ${validEntries
            .map(
              (entry) => `
            <div class="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40 flex flex-col justify-between gap-3">
              <div>
                <div class="flex items-center gap-2 mb-2.5">
                  ${entry.items
                    .map(
                      (p) => `<img src="${escapeHTML(safeImageSrc(p.images[0]))}" alt="${escapeHTML(p.name)}" ${getImgFallbackAttr()} class="w-10 h-10 object-contain bg-white dark:bg-slate-900 rounded-lg p-1 border border-slate-200 dark:border-slate-700"/>`
                    )
                    .join('')}
                </div>
                <div class="text-xs font-bold text-slate-900 dark:text-white line-clamp-2">${entry.items.map((p) => escapeHTML(p.name)).join(' vs ')}</div>
                <div class="text-[11px] text-slate-400 mt-1">${formatDate(entry.createdAt, true)}</div>
              </div>
              <button type="button" data-cmp-load="${escapeHTML(entry.productIds.join(','))}" class="w-full py-2 rounded-xl bg-slate-900 dark:bg-blue-600 hover:bg-blue-600 text-white text-xs font-bold transition">Load Comparison</button>
            </div>`
            )
            .join('')}
        </div>
      </div>
    `;
  }

  function renderComparisonView(container) {
    const { formatCurrency, escapeHTML, getDiscountPercent, renderStars, safeImageSrc, getImgFallbackAttr } = SS.utils;
    const ids = getComparisonIds();
    const productMap = new Map(SS.storage.getProducts().map((p) => [p.id, p]));
    const items = ids.map((id) => productMap.get(id)).filter(Boolean);
    if (items.length >= 2) recordComparisonHistory(items.map((p) => p.id));

    const historyHtml = renderHistorySection(productMap);

    if (items.length === 0) {
      container.innerHTML = `
        <section class="w-full px-4 sm:px-6 lg:px-10 xl:px-12 py-12 animate-view">
          <div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-10 text-center shadow-sm">
            <div class="w-16 h-16 mx-auto rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-5">
              <svg class="w-8 h-8" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M9 17V7m0 10a2 2 0 01-2 2H5a2 2 0 01-2-2V7a2 2 0 012-2h2a2 2 0 012 2m0 10a2 2 0 002 2h2a2 2 0 002-2M9 7a2 2 0 012-2h2a2 2 0 012 2m0 10V7m0 10a2 2 0 002 2h2a2 2 0 002-2V7a2 2 0 00-2-2h-2a2 2 0 00-2 2"/></svg>
            </div>
            <h1 class="text-2xl font-bold text-slate-900 dark:text-white">No Products Selected for Comparison</h1>
            <p class="mt-2 text-sm text-slate-500 dark:text-slate-400 max-w-md mx-auto">Click the Compare icon on up to 4 products in the Shop catalog to compare prices, ratings, and specifications side by side.</p>
            <button data-nav="shop" class="mt-6 px-6 py-3 rounded-xl bg-slate-900 dark:bg-blue-600 text-white font-semibold shadow-sm hover:bg-blue-600 transition">Select Products to Compare</button>
          </div>
          ${historyHtml}
        </section>
      `;
      bindHistoryHandlers(container);
      return;
    }

    const minPrice = Math.min(...items.map((p) => p.price));
    const maxRating = Math.max(...items.map((p) => p.rating));

    const specKeys = [];
    items.forEach((p) => {
      Object.keys(p.specs || {}).forEach((k) => {
        if (!specKeys.includes(k)) specKeys.push(k);
      });
    });

    container.innerHTML = `
      <section class="w-full px-4 sm:px-6 lg:px-10 xl:px-12 py-8 animate-view">
        <div class="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-xs font-bold mb-2">Smart Side-by-Side Comparison (${items.length}/${MAX_COMPARE})</span>
            <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">Product Comparison</h1>
            <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">Lowest price and highest rated products are automatically highlighted.</p>
          </div>
          <div class="flex items-center gap-3">
            <button data-nav="shop" class="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition">+ Add More</button>
            <button id="cmp-clear-all" class="px-4 py-2 rounded-xl border border-rose-200 dark:border-rose-800 text-sm font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition">Clear All</button>
          </div>
        </div>

        <div class="compare-table-wrapper overflow-x-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm">
          <table class="w-full min-w-[680px] text-left border-collapse">
            <thead>
              <tr class="border-b border-slate-200 dark:border-slate-800">
                <th class="w-44 p-4 text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800/50 align-top">Attribute</th>
                ${items
                  .map(
                    (p) => `
                  <th class="p-4 align-top min-w-[200px] border-l border-slate-100 dark:border-slate-800">
                    <div class="flex justify-end mb-2">
                      <button type="button" data-cmp-remove="${escapeHTML(p.id)}" class="text-xs font-semibold text-rose-500 hover:text-rose-600 flex items-center gap-1">
                        <span>Remove</span><span>×</span>
                      </button>
                    </div>
                    <a href="#product?id=${encodeURIComponent(p.id)}" class="block bg-slate-50 dark:bg-slate-800 rounded-xl p-3 mb-3 h-36 flex items-center justify-center">
                      <img src="${escapeHTML(safeImageSrc(p.images[0]))}" alt="${escapeHTML(p.name)}" ${getImgFallbackAttr()} class="max-h-28 object-contain"/>
                    </a>
                    <a href="#product?id=${encodeURIComponent(p.id)}" class="font-bold text-sm text-slate-900 dark:text-white hover:text-blue-600 line-clamp-2">${escapeHTML(p.name)}</a>
                  </th>`
                  )
                  .join('')}
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
              <tr>
                <td class="p-4 font-semibold text-slate-600 dark:text-slate-300 bg-slate-50/70 dark:bg-slate-800/30">Brand</td>
                ${items.map((p) => `<td class="p-4 border-l border-slate-100 dark:border-slate-800 font-medium">${escapeHTML(p.brand)}</td>`).join('')}
              </tr>
              <tr>
                <td class="p-4 font-semibold text-slate-600 dark:text-slate-300 bg-slate-50/70 dark:bg-slate-800/30">Price</td>
                ${items
                  .map((p) => {
                    const isBest = p.price === minPrice;
                    return `<td class="p-4 border-l border-slate-100 dark:border-slate-800 ${isBest ? 'compare-best-price' : ''}">
                      <div class="flex flex-wrap items-center gap-2">
                        <span class="text-lg font-extrabold text-slate-900 dark:text-white">${formatCurrency(p.price)}</span>
                        ${isBest ? `<span class="px-2 py-0.5 rounded-full bg-emerald-600 text-white text-[10px] font-bold uppercase">Lowest Price</span>` : ''}
                      </div>
                      ${p.originalPrice > p.price ? `<div class="text-xs text-slate-400 line-through">${formatCurrency(p.originalPrice)}</div>` : ''}
                    </td>`;
                  })
                  .join('')}
              </tr>
              <tr>
                <td class="p-4 font-semibold text-slate-600 dark:text-slate-300 bg-slate-50/70 dark:bg-slate-800/30">Discount</td>
                ${items
                  .map((p) => {
                    const disc = getDiscountPercent(p.price, p.originalPrice);
                    return `<td class="p-4 border-l border-slate-100 dark:border-slate-800 font-semibold ${disc > 0 ? 'text-emerald-600 dark:text-emerald-400' : 'text-slate-400'}">${disc > 0 ? `${disc}% OFF` : '—'}</td>`;
                  })
                  .join('')}
              </tr>
              <tr>
                <td class="p-4 font-semibold text-slate-600 dark:text-slate-300 bg-slate-50/70 dark:bg-slate-800/30">Rating</td>
                ${items
                  .map((p) => {
                    const isTop = p.rating === maxRating;
                    return `<td class="p-4 border-l border-slate-100 dark:border-slate-800 ${isTop ? 'compare-best-rating' : ''}">
                      <div class="flex flex-wrap items-center gap-2">
                        ${renderStars(p.rating)}
                        <span class="font-bold">${p.rating.toFixed(1)}</span>
                        <span class="text-xs text-slate-400">(${p.reviewsCount})</span>
                        ${isTop ? `<span class="px-2 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-bold uppercase">Highest Rated</span>` : ''}
                      </div>
                    </td>`;
                  })
                  .join('')}
              </tr>
              <tr>
                <td class="p-4 font-semibold text-slate-600 dark:text-slate-300 bg-slate-50/70 dark:bg-slate-800/30">Availability</td>
                ${items
                  .map(
                    (p) => `<td class="p-4 border-l border-slate-100 dark:border-slate-800">
                      <span class="inline-flex px-2.5 py-1 rounded-full text-xs font-bold ${p.stock > 5 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400' : p.stock > 0 ? 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400' : 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400'}">
                        ${p.stock > 5 ? `In Stock (${p.stock})` : p.stock > 0 ? `Low Stock (${p.stock})` : 'Out of Stock'}
                      </span>
                    </td>`
                  )
                  .join('')}
              </tr>
              ${specKeys
                .map(
                  (key) => `
                <tr>
                  <td class="p-4 font-semibold text-slate-600 dark:text-slate-300 bg-slate-50/70 dark:bg-slate-800/30">${escapeHTML(key.replace(/([A-Z])/g, ' $1').trim())}</td>
                  ${items
                    .map(
                      (p) => `<td class="p-4 border-l border-slate-100 dark:border-slate-800 text-slate-700 dark:text-slate-300">${escapeHTML((p.specs && p.specs[key]) || '—')}</td>`
                    )
                    .join('')}
                </tr>`
                )
                .join('')}
              <tr>
                <td class="p-4 font-semibold text-slate-600 dark:text-slate-300 bg-slate-50/70 dark:bg-slate-800/30">Action</td>
                ${items
                  .map(
                    (p) => `<td class="p-4 border-l border-slate-100 dark:border-slate-800">
                      <button type="button" data-cmp-cart="${escapeHTML(p.id)}" ${p.stock <= 0 ? 'disabled' : ''} class="w-full py-2.5 px-4 rounded-xl text-xs font-bold ${p.stock > 0 ? 'bg-slate-900 dark:bg-blue-600 hover:bg-blue-600 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-400 cursor-not-allowed'} transition">
                        ${p.stock > 0 ? 'Add to Cart' : 'Out of Stock'}
                      </button>
                    </td>`
                  )
                  .join('')}
              </tr>
            </tbody>
          </table>
        </div>

        ${historyHtml}
      </section>
    `;

    container.querySelectorAll('[data-cmp-remove]').forEach((btn) =>
      btn.addEventListener('click', () => removeFromCompare(btn.dataset.cmpRemove))
    );
    container.querySelectorAll('[data-cmp-cart]').forEach((btn) =>
      btn.addEventListener('click', () => SS.cart.addToCart(btn.dataset.cmpCart, 1))
    );
    document.getElementById('cmp-clear-all')?.addEventListener('click', clearCompare);
    bindHistoryHandlers(container);
  }

  function bindHistoryHandlers(container) {
    container.querySelectorAll('[data-cmp-load]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const ids = (btn.dataset.cmpLoad || '').split(',').filter(Boolean);
        loadComparisonPreset(ids);
      })
    );
    document.getElementById('cmp-history-clear')?.addEventListener('click', () => {
      SS.storage.saveComparisonHistory([]);
      renderComparisonView(container);
    });
  }

  SS.comparison = {
    MAX_COMPARE,
    getComparisonIds,
    isInComparison,
    toggleCompare,
    removeFromCompare,
    clearCompare,
    loadComparisonPreset,
    renderFloatingCompareBar,
    renderComparisonView,
  };
})((window.ShopSphere = window.ShopSphere || {}));
