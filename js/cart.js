/**
 * ShopSphere — Shopping Cart, Variants, Coupon, Gift Card & Loyalty Integration
 */
(function (SS) {
  'use strict';

  function getCartCount() {
    const cart = SS.storage.getCart();
    return cart.reduce((sum, item) => sum + (Number(item.quantity) || 0), 0);
  }

  function syncStockConsistency() {
    const products = SS.storage.getProducts();
    const productMap = new Map(products.map((p) => [p.id, p]));
    const cart = SS.storage.getCart();
    let changed = false;
    const usedPerProduct = {};

    const cleaned = [];
    for (const item of cart) {
      const p = productMap.get(item.productId);
      if (!p || p.stock <= 0) {
        changed = true;
        continue;
      }
      const alreadyUsed = usedPerProduct[p.id] || 0;
      const remainingStock = Math.max(0, p.stock - alreadyUsed);
      if (remainingStock <= 0) {
        changed = true;
        continue;
      }
      const lineKey = item.lineKey || SS.utils.getCartLineKey(p.id, item.variant);
      const clamped = Math.max(1, Math.min(Number(item.quantity) || 1, remainingStock));
      if (clamped !== item.quantity || lineKey !== item.lineKey) changed = true;
      usedPerProduct[p.id] = alreadyUsed + clamped;
      cleaned.push({
        lineKey,
        productId: item.productId,
        quantity: clamped,
        variant: item.variant || null,
      });
    }

    if (changed) SS.storage.saveCart(cleaned);
    return cleaned;
  }

  function getDefaultVariantForProduct(product) {
    if (!product || !Array.isArray(product.variants) || product.variants.length === 0) return null;
    const variant = {};
    product.variants.forEach((group) => {
      const first = (group.options || [])[0];
      if (first) variant[group.name] = typeof first === 'string' ? first : first.label;
    });
    return Object.keys(variant).length > 0 ? variant : null;
  }

  function animateCartBadge() {
    const badge = document.getElementById('badge-cart');
    const link = document.getElementById('header-cart-link');
    if (badge) {
      badge.classList.remove('badge-pop');
      void badge.offsetWidth;
      badge.classList.add('badge-pop');
    }
    if (link) {
      link.classList.add('bg-blue-50', 'dark:bg-blue-950/50', 'text-blue-600');
      setTimeout(() => {
        link.classList.remove('bg-blue-50', 'dark:bg-blue-950/50', 'text-blue-600');
      }, 450);
    }
  }

  function addToCart(productId, qty = 1, variant = null) {
    const products = SS.storage.getProducts();
    const product = products.find((p) => p.id === productId);
    if (!product) {
      SS.utils.showToast('Product not found.', 'error');
      return false;
    }
    if (product.stock <= 0) {
      SS.utils.showToast('Sorry, this product is currently out of stock.', 'warning');
      return false;
    }

    const resolvedVariant = variant || getDefaultVariantForProduct(product);
    const lineKey = SS.utils.getCartLineKey(productId, resolvedVariant);
    const quantityToAdd = Math.max(1, parseInt(qty, 10) || 1);
    const cart = syncStockConsistency();

    const totalInCartForProduct = cart
      .filter((item) => item.productId === productId)
      .reduce((sum, item) => sum + item.quantity, 0);

    if (totalInCartForProduct + quantityToAdd > product.stock) {
      SS.utils.showToast(`Only ${product.stock} unit(s) of "${product.name}" available in demo stock.`, 'warning');
      return false;
    }

    const existing = cart.find((item) => (item.lineKey || item.productId) === lineKey);
    if (existing) {
      existing.quantity += quantityToAdd;
    } else {
      cart.push({
        lineKey,
        productId,
        quantity: quantityToAdd,
        variant: resolvedVariant,
      });
    }

    SS.storage.saveCart(cart);
    SS.recommendations?.trackCartAddition(productId);
    SS.analytics?.recordEvent(productId, 'add_to_cart', quantityToAdd);
    SS.app?.updateHeaderBadges();
    animateCartBadge();
    if (!document.getElementById('cart-drawer')?.classList.contains('hidden')) {
      renderCartDrawer();
    }

    const varText = SS.utils.getVariantDisplay(resolvedVariant);
    SS.utils.showToast(`Added "${product.name}"${varText ? ` (${varText})` : ''} to cart.`, 'success');
    return true;
  }

  function findCartItem(cart, lineKeyOrProductId) {
    return cart.find(
      (c) => (c.lineKey || c.productId) === lineKeyOrProductId || c.productId === lineKeyOrProductId
    );
  }

  function updateQuantity(lineKeyOrProductId, value, isAbsolute = false) {
    const products = SS.storage.getProducts();
    const cart = SS.storage.getCart();
    const item = findCartItem(cart, lineKeyOrProductId);
    if (!item) return;

    const product = products.find((p) => p.id === item.productId);
    if (!product) return;

    const targetQty = isAbsolute ? parseInt(value, 10) : item.quantity + parseInt(value, 10);
    if (Number.isNaN(targetQty) || targetQty < 1) {
      SS.utils.showToast('Minimum quantity is 1. Use Remove to delete the item.', 'info');
      return;
    }

    const otherQty = cart
      .filter((c) => c.productId === item.productId && (c.lineKey || c.productId) !== (item.lineKey || item.productId))
      .reduce((s, c) => s + c.quantity, 0);

    if (otherQty + targetQty > product.stock) {
      SS.utils.showToast(`Maximum available demo stock is ${product.stock}.`, 'warning');
      return;
    }

    item.quantity = targetQty;
    SS.storage.saveCart(cart);
    SS.app?.updateHeaderBadges();
    SS.app?.refreshCurrentView();
  }

  function removeFromCart(lineKeyOrProductId) {
    const cart = SS.storage.getCart();
    const target = findCartItem(cart, lineKeyOrProductId);
    if (!target) return;
    const targetKey = target.lineKey || target.productId;
    const next = cart.filter((c) => (c.lineKey || c.productId) !== targetKey);
    SS.storage.saveCart(next);
    if (next.length === 0) {
      SS.storage.setAppliedCoupon(null);
      SS.storage.setAppliedGiftCard(null);
      SS.storage.setRedeemPoints(false);
    }
    SS.app?.updateHeaderBadges();
    SS.utils.showToast('Item removed from cart.', 'info');
    SS.app?.refreshCurrentView();
  }

  function clearCart() {
    SS.storage.saveCart([]);
    SS.storage.setAppliedCoupon(null);
    SS.storage.setAppliedGiftCard(null);
    SS.storage.setRedeemPoints(false);
    SS.app?.updateHeaderBadges();
  }

  function applyCouponCode(code) {
    const cart = syncStockConsistency();
    const products = SS.storage.getProducts();
    const coupons = SS.storage.getCoupons();
    const totals = SS.utils.calculateCartTotals(cart, products, null, coupons);
    const result = SS.utils.evaluateCoupon(code, totals.subtotal, coupons);

    if (!result.valid) {
      SS.utils.showToast(result.message, 'error');
      return result;
    }

    SS.storage.setAppliedCoupon(result.coupon.code);
    SS.utils.showToast(result.message, 'success');
    SS.app?.refreshCurrentView();
    return result;
  }

  function removeCoupon() {
    SS.storage.setAppliedCoupon(null);
    SS.utils.showToast('Coupon removed.', 'info');
    SS.app?.refreshCurrentView();
  }

  function getActiveGiftCard() {
    const code = SS.storage.getAppliedGiftCard();
    if (!code) return null;
    const cards = SS.storage.getGiftCards();
    const gc = cards.find((c) => c.code.toUpperCase() === code.toUpperCase() && c.active !== false && c.balance > 0);
    return gc || null;
  }

  function applyGiftCardCode(code) {
    const clean = (code || '').trim().toUpperCase();
    if (!clean) {
      SS.utils.showToast('Enter a gift card code.', 'warning');
      return false;
    }
    const cards = SS.storage.getGiftCards();
    const gc = cards.find((c) => c.code.toUpperCase() === clean && c.active !== false);
    if (!gc) {
      SS.utils.showToast(`Gift card "${clean}" not found.`, 'error');
      return false;
    }
    if (gc.balance <= 0) {
      SS.utils.showToast(`Gift card "${clean}" has ₹0 remaining balance.`, 'warning');
      return false;
    }
    SS.storage.setAppliedGiftCard(gc.code);
    SS.utils.showToast(`Gift card ${gc.code} applied (Balance: ${SS.utils.formatCurrency(gc.balance)}).`, 'success');
    SS.app?.refreshCurrentView();
    return true;
  }

  function removeGiftCard() {
    SS.storage.setAppliedGiftCard(null);
    SS.utils.showToast('Gift card removed.', 'info');
    SS.app?.refreshCurrentView();
  }

  function getCalculationOptions() {
    const gc = getActiveGiftCard();
    const user = SS.auth?.getCurrentUser();
    const redeemPts = SS.storage.getRedeemPoints();
    const availablePts = user && redeemPts ? Math.max(0, Number(user.loyaltyPoints) || 0) : 0;
    return {
      giftCard: gc,
      giftCardCredit: gc ? gc.balance : 0,
      loyaltyDiscount: availablePts,
    };
  }

  function renderCartView(container) {
    const { formatCurrency, escapeHTML, calculateCartTotals, safeImageSrc, getImgFallbackAttr } = SS.utils;
    const cart = syncStockConsistency();
    const products = SS.storage.getProducts();
    const coupons = SS.storage.getCoupons();
    const appliedCode = SS.storage.getAppliedCoupon();
    const calcOpts = getCalculationOptions();
    const summary = calculateCartTotals(cart, products, appliedCode, coupons, calcOpts);
    const user = SS.auth?.getCurrentUser();
    const redeemPts = SS.storage.getRedeemPoints();

    if (summary.lineItems.length === 0) {
      container.innerHTML = `
        <section class="w-full px-4 sm:px-6 lg:px-10 xl:px-12 py-16 text-center animate-view">
          <div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-10 shadow-sm">
            <div class="w-20 h-20 mx-auto rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center mb-5">
              <svg class="w-10 h-10" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"/></svg>
            </div>
            <h1 class="text-2xl font-bold text-slate-900 dark:text-white">Your Shopping Cart is Empty</h1>
            <p class="mt-2 text-slate-500 dark:text-slate-400 max-w-md mx-auto">Discover curated electronics, fashion, lifestyle gear, and exclusive demo deals.</p>
            <div class="mt-7 flex flex-wrap items-center justify-center gap-3">
              <button data-nav="shop" class="px-6 py-3 rounded-xl bg-slate-900 dark:bg-blue-600 text-white font-semibold shadow-sm hover:bg-blue-600 transition">Explore Products</button>
              <button data-nav="wishlist" class="px-6 py-3 rounded-xl border border-slate-200 dark:border-slate-700 font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition">View Wishlist</button>
            </div>
          </div>
        </section>
      `;
      return;
    }

    const freeThreshold = summary.freeDeliveryThreshold;
    const progressPct = Math.min(100, Math.round((summary.subtotal / freeThreshold) * 100));
    const remainingForFree = Math.max(0, freeThreshold - summary.subtotal);

    container.innerHTML = `
      <section class="w-full px-4 sm:px-6 lg:px-10 xl:px-12 py-8 animate-view">
        <div class="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">${escapeHTML(SS.i18n?.t('drawer_title', 'Shopping Cart') || 'Shopping Cart')}</h1>
            <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">${summary.itemCount} item(s) ready for checkout</p>
          </div>
          <button id="cart-clear-btn" class="text-sm font-semibold text-rose-600 hover:text-rose-700 dark:text-rose-400">Clear Cart</button>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div class="lg:col-span-8 space-y-4">
            <!-- Free Shipping Progress Banner -->
            <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4">
              <div class="flex items-center justify-between text-xs sm:text-sm font-medium mb-2">
                ${
                  summary.deliveryFee === 0
                    ? `<span class="text-emerald-600 dark:text-emerald-400 font-semibold">You unlocked FREE standard delivery on this order!</span>`
                    : `<span class="text-slate-700 dark:text-slate-300">Add <strong>${formatCurrency(remainingForFree)}</strong> more for FREE delivery (or use <code class="px-1.5 py-0.5 rounded bg-blue-50 dark:bg-blue-950 text-blue-600 dark:text-blue-300 font-bold">FREESHIP</code>)</span>`
                }
                <span class="text-slate-500 font-bold">${progressPct}%</span>
              </div>
              <div class="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                <div class="h-full bg-blue-600 rounded-full transition-all duration-300" style="width:${progressPct}%"></div>
              </div>
            </div>

            ${summary.lineItems
              .map(({ lineKey, product, variantText, unitPrice, unitOriginalPrice, quantity, lineTotal, lineSavings }) => {
                const disc = SS.utils.getDiscountPercent(unitPrice, unitOriginalPrice);
                return `
                  <article class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 sm:p-5 flex flex-col sm:flex-row gap-4 sm:items-center shadow-sm">
                    <a href="#product?id=${encodeURIComponent(product.id)}" class="w-full sm:w-28 h-28 rounded-xl bg-slate-50 dark:bg-slate-800 overflow-hidden shrink-0 flex items-center justify-center">
                      <img src="${escapeHTML(safeImageSrc(product.images[0]))}" alt="${escapeHTML(product.name)}" ${getImgFallbackAttr()} class="w-full h-full object-contain p-2"/>
                    </a>
                    <div class="flex-1 min-w-0">
                      <div class="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <span class="text-xs font-semibold uppercase tracking-wider text-blue-600 dark:text-blue-400">${escapeHTML(product.brand)}</span>
                          <h2 class="font-bold text-slate-900 dark:text-white text-base leading-snug">
                            <a href="#product?id=${encodeURIComponent(product.id)}" class="hover:text-blue-600 transition">${escapeHTML(product.name)}</a>
                          </h2>
                          ${
                            variantText
                              ? `<div class="mt-1 inline-flex items-center px-2.5 py-0.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300">${escapeHTML(variantText)}</div>`
                              : ''
                          }
                          <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">${escapeHTML(product.category)} • ${product.stock} in demo stock</p>
                        </div>
                        <div class="text-right">
                          <div class="text-lg font-extrabold text-slate-900 dark:text-white">${formatCurrency(lineTotal)}</div>
                          <div class="text-xs text-slate-400">${formatCurrency(unitPrice)} each ${disc > 0 ? `<span class="text-emerald-600 font-semibold">(${disc}% off)</span>` : ''}</div>
                          ${lineSavings > 0 ? `<div class="text-[11px] font-semibold text-emerald-600">You save ${formatCurrency(lineSavings)}</div>` : ''}
                        </div>
                      </div>

                      <div class="mt-4 flex flex-wrap items-center justify-between gap-3">
                        <div class="inline-flex items-center rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800">
                          <button type="button" data-cart-dec="${escapeHTML(lineKey)}" aria-label="Decrease quantity" class="w-9 h-9 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-700 rounded-l-xl font-bold transition">−</button>
                          <span class="w-10 text-center text-sm font-bold">${quantity}</span>
                          <button type="button" data-cart-inc="${escapeHTML(lineKey)}" aria-label="Increase quantity" class="w-9 h-9 flex items-center justify-center text-slate-700 dark:text-slate-200 hover:bg-slate-200/70 dark:hover:bg-slate-700 rounded-r-xl font-bold transition">+</button>
                        </div>

                        <div class="flex items-center gap-4 text-xs sm:text-sm font-semibold">
                          <button type="button" data-cart-tryon="${escapeHTML(lineKey)}" data-cart-pid="${escapeHTML(product.id)}" class="text-indigo-600 dark:text-indigo-400 hover:underline">✨ Try It On</button>
                          <button type="button" data-cart-save="${escapeHTML(lineKey)}" data-cart-pid="${escapeHTML(product.id)}" class="text-blue-600 dark:text-blue-400 hover:underline">Save to Wishlist</button>
                          <button type="button" data-cart-remove="${escapeHTML(lineKey)}" class="text-rose-600 dark:text-rose-400 hover:underline">Remove</button>
                        </div>
                      </div>
                    </div>
                  </article>
                `;
              })
              .join('')}
          </div>

          <!-- Order Summary + Coupons + Gift Card + Loyalty -->
          <aside class="lg:col-span-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm sticky top-24 space-y-5">
            <h2 class="text-lg font-extrabold text-slate-900 dark:text-white">Order Summary</h2>

            <!-- Coupon Box -->
            <div class="pb-4 border-b border-slate-200 dark:border-slate-800">
              <label for="cart-coupon-input" class="block text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 mb-2">Apply Promo Coupon</label>
              <form id="cart-coupon-form" class="flex gap-2">
                <input id="cart-coupon-input" type="text" value="${escapeHTML(appliedCode || '')}" placeholder="e.g. WELCOME10" class="flex-1 min-w-0 px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-semibold uppercase tracking-wide focus:ring-2 focus:ring-blue-600 outline-none"/>
                <button type="submit" class="px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-blue-600 text-white text-sm font-semibold hover:bg-blue-600 transition shrink-0">Apply</button>
              </form>

              ${
                summary.couponEval.valid
                  ? `<div class="mt-2.5 flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs text-emerald-700 dark:text-emerald-300">
                      <span><strong>${escapeHTML(summary.couponEval.coupon.code)}</strong> applied!</span>
                      <button type="button" id="cart-remove-coupon" class="font-bold underline hover:no-underline">Remove</button>
                    </div>`
                  : appliedCode
                  ? `<div class="mt-2.5 flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-300">
                      <span>${escapeHTML(summary.couponEval.message)}</span>
                      <button type="button" id="cart-remove-coupon" class="font-bold underline">Clear</button>
                    </div>`
                  : ''
              }

              <div class="mt-3 flex flex-wrap gap-1.5">
                ${coupons
                  .filter((c) => c.active !== false)
                  .map(
                    (c) => `<button type="button" data-quick-coupon="${escapeHTML(c.code)}" title="${escapeHTML(c.description)}" class="px-2.5 py-1 rounded-lg border border-dashed border-blue-300 dark:border-blue-700 bg-blue-50/70 dark:bg-blue-950/40 text-blue-700 dark:text-blue-300 text-xs font-bold hover:bg-blue-100 dark:hover:bg-blue-900/50 transition">${escapeHTML(c.code)}</button>`
                  )
                  .join('')}
              </div>
            </div>

            <!-- Gift Card Box -->
            <div class="pb-4 border-b border-slate-200 dark:border-slate-800">
              <div class="flex items-center justify-between mb-2">
                <label for="cart-gc-input" class="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">Redeem Gift Card</label>
                <a href="#gift-cards" class="text-[11px] font-bold text-blue-600 hover:underline">Get Gift Card</a>
              </div>
              <form id="cart-gc-form" class="flex gap-2">
                <input id="cart-gc-input" type="text" value="${escapeHTML(calcOpts.giftCard?.code || '')}" placeholder="e.g. GIFT-SS-500" class="flex-1 min-w-0 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-semibold uppercase outline-none focus:ring-2 focus:ring-blue-600"/>
                <button type="submit" class="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition shrink-0">Redeem</button>
              </form>
              ${
                calcOpts.giftCard
                  ? `<div class="mt-2 flex items-center justify-between text-xs text-emerald-600 dark:text-emerald-400 font-semibold">
                      <span>${escapeHTML(calcOpts.giftCard.code)} (${formatCurrency(calcOpts.giftCard.balance)} bal)</span>
                      <button type="button" id="cart-remove-gc" class="underline text-rose-500">Remove</button>
                    </div>`
                  : ''
              }
            </div>

            <!-- Loyalty Points Redemption -->
            ${
              user && (user.loyaltyPoints || 0) > 0
                ? `<label class="flex items-center justify-between p-3 rounded-xl bg-blue-50/70 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 cursor-pointer">
                    <div class="text-xs">
                      <div class="font-bold text-slate-900 dark:text-white">Redeem Loyalty Points</div>
                      <div class="text-slate-500 dark:text-slate-400">${user.loyaltyPoints} pts available (${formatCurrency(user.loyaltyPoints)})</div>
                    </div>
                    <input id="cart-redeem-pts" type="checkbox" ${redeemPts ? 'checked' : ''} class="w-4 h-4 accent-blue-600 rounded"/>
                  </label>`
                : ''
            }

            <!-- Totals -->
            <div class="space-y-2.5 text-sm">
              <div class="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Subtotal (${summary.itemCount} items)</span>
                <span class="font-semibold">${formatCurrency(summary.subtotal)}</span>
              </div>
              ${
                summary.productSavings > 0
                  ? `<div class="flex justify-between text-emerald-600 dark:text-emerald-400">
                      <span>Item Discounts</span>
                      <span class="font-semibold">−${formatCurrency(summary.productSavings)}</span>
                    </div>`
                  : ''
              }
              ${
                summary.couponDiscount > 0
                  ? `<div class="flex justify-between text-emerald-600 dark:text-emerald-400">
                      <span>Coupon (${escapeHTML(summary.couponEval.coupon.code)})</span>
                      <span class="font-semibold">−${formatCurrency(summary.couponDiscount)}</span>
                    </div>`
                  : ''
              }
              ${
                summary.giftCardDiscount > 0
                  ? `<div class="flex justify-between text-emerald-600 dark:text-emerald-400">
                      <span>Gift Card Credit</span>
                      <span class="font-semibold">−${formatCurrency(summary.giftCardDiscount)}</span>
                    </div>`
                  : ''
              }
              ${
                summary.loyaltyDiscount > 0
                  ? `<div class="flex justify-between text-emerald-600 dark:text-emerald-400">
                      <span>Loyalty Points</span>
                      <span class="font-semibold">−${formatCurrency(summary.loyaltyDiscount)}</span>
                    </div>`
                  : ''
              }
              <div class="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Delivery Charges</span>
                <span class="font-semibold ${summary.deliveryFee === 0 ? 'text-emerald-600 dark:text-emerald-400' : ''}">${summary.deliveryFee === 0 ? 'FREE' : formatCurrency(summary.deliveryFee)}</span>
              </div>
              <div class="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-between items-baseline">
                <span class="text-base font-bold text-slate-900 dark:text-white">Final Payable</span>
                <span class="text-2xl font-extrabold text-slate-900 dark:text-white">${formatCurrency(summary.total)}</span>
              </div>
            </div>

            <div class="space-y-2.5">
              <button type="button" data-nav="checkout" class="w-full py-3.5 rounded-xl bg-slate-900 dark:bg-blue-600 hover:bg-blue-600 text-white font-bold shadow-md transition flex items-center justify-center gap-2">
                <span>Proceed to Checkout</span>
                <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6"/></svg>
              </button>
              <button type="button" data-nav="shop" class="w-full py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold hover:bg-slate-50 dark:hover:bg-slate-800 transition">Continue Shopping</button>
            </div>
          </aside>
        </div>
      </section>
    `;

    container.querySelectorAll('[data-cart-inc]').forEach((btn) =>
      btn.addEventListener('click', () => updateQuantity(btn.dataset.cartInc, 1))
    );
    container.querySelectorAll('[data-cart-dec]').forEach((btn) =>
      btn.addEventListener('click', () => updateQuantity(btn.dataset.cartDec, -1))
    );
    container.querySelectorAll('[data-cart-remove]').forEach((btn) =>
      btn.addEventListener('click', () => removeFromCart(btn.dataset.cartRemove))
    );
    container.querySelectorAll('[data-cart-tryon]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const pid = btn.dataset.cartPid;
        const lineKey = btn.dataset.cartTryon;
        const match = SS.storage.getCart().find((c) => (c.lineKey || c.productId) === lineKey);
        SS.visualizer?.openVisualizer(pid, match?.variant ? { ...match.variant } : null);
      })
    );
    container.querySelectorAll('[data-cart-save]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const pid = btn.dataset.cartPid;
        const lineKey = btn.dataset.cartSave;
        if (!SS.wishlist.isInWishlist(pid)) SS.wishlist.toggleWishlist(pid);
        removeFromCart(lineKey);
      })
    );

    document.getElementById('cart-clear-btn')?.addEventListener('click', () => {
      SS.utils.openConfirmModal({
        title: 'Clear Shopping Cart?',
        message: 'All items currently in your cart will be removed.',
        confirmLabel: 'Clear Cart',
        onConfirm: () => {
          clearCart();
          SS.app?.refreshCurrentView();
        },
      });
    });

    document.getElementById('cart-coupon-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const code = document.getElementById('cart-coupon-input')?.value || '';
      applyCouponCode(code);
    });

    document.getElementById('cart-remove-coupon')?.addEventListener('click', removeCoupon);

    container.querySelectorAll('[data-quick-coupon]').forEach((btn) =>
      btn.addEventListener('click', () => applyCouponCode(btn.dataset.quickCoupon))
    );

    document.getElementById('cart-gc-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      applyGiftCardCode(document.getElementById('cart-gc-input')?.value || '');
    });

    document.getElementById('cart-remove-gc')?.addEventListener('click', removeGiftCard);

    document.getElementById('cart-redeem-pts')?.addEventListener('change', (e) => {
      SS.storage.setRedeemPoints(e.target.checked);
      renderCartView(container);
    });
  }

  function renderCartDrawer() {
    const drawerBody = document.getElementById('cart-drawer-body');
    if (!drawerBody) return;
    const { formatCurrency, escapeHTML, calculateCartTotals, safeImageSrc, getImgFallbackAttr } = SS.utils;
    const t = SS.i18n?.t || ((k, f) => f || k);
    const cart = syncStockConsistency();
    const products = SS.storage.getProducts();
    const coupons = SS.storage.getCoupons();
    const appliedCode = SS.storage.getAppliedCoupon();
    const summary = calculateCartTotals(cart, products, appliedCode, coupons, getCalculationOptions());

    if (summary.lineItems.length === 0) {
      drawerBody.innerHTML = `
        <div class="py-16 text-center space-y-4">
          <div class="w-16 h-16 mx-auto rounded-2xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400">
            <svg class="w-8 h-8" fill="none" stroke="currentColor" stroke-width="1.8" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"/></svg>
          </div>
          <p class="text-sm text-slate-500">${escapeHTML(t('drawer_empty', 'Your cart is currently empty.'))}</p>
          <button type="button" id="cd-explore-btn" class="px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-blue-600 text-white text-xs font-bold hover:bg-blue-600 transition">${escapeHTML(t('hero_shop_btn', 'Shop Collection'))}</button>
        </div>
      `;
      document.getElementById('cd-explore-btn')?.addEventListener('click', () => {
        closeCartDrawer();
        SS.app?.navigate('shop');
      });
      return;
    }

    drawerBody.innerHTML = `
      <div class="flex-1 overflow-y-auto space-y-3 pr-1">
        ${summary.lineItems
          .map(
            ({ lineKey, product, variantText, quantity, lineTotal }) => `
          <div class="flex gap-3 p-3 rounded-2xl border border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 items-center">
            <img src="${escapeHTML(safeImageSrc(product.images[0]))}" alt="${escapeHTML(product.name)}" ${getImgFallbackAttr()} class="w-16 h-16 rounded-xl bg-white dark:bg-slate-900 object-contain p-1 shrink-0"/>
            <div class="flex-1 min-w-0">
              <a href="#product?id=${encodeURIComponent(product.id)}" data-cd-link class="text-xs sm:text-sm font-bold text-slate-900 dark:text-white hover:text-blue-600 line-clamp-1">${escapeHTML(product.name)}</a>
              ${variantText ? `<div class="text-[11px] text-slate-500 truncate">${escapeHTML(variantText)}</div>` : ''}
              <div class="mt-2 flex items-center justify-between gap-2">
                <div class="inline-flex items-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900">
                  <button type="button" data-cd-dec="${escapeHTML(lineKey)}" class="w-6 h-6 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800">−</button>
                  <span class="w-6 text-center text-xs font-bold">${quantity}</span>
                  <button type="button" data-cd-inc="${escapeHTML(lineKey)}" class="w-6 h-6 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800">+</button>
                </div>
                <span class="text-xs sm:text-sm font-extrabold">${formatCurrency(lineTotal)}</span>
              </div>
            </div>
            <button type="button" data-cd-rem="${escapeHTML(lineKey)}" aria-label="Remove item" class="text-slate-400 hover:text-rose-500 text-xs font-bold px-1">✕</button>
          </div>`
          )
          .join('')}
      </div>

      <div class="pt-4 mt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
        <div class="flex items-center justify-between text-sm">
          <span class="font-semibold text-slate-500">${escapeHTML(t('drawer_subtotal', 'Subtotal'))} (${summary.itemCount})</span>
          <span class="text-lg font-extrabold text-slate-900 dark:text-white">${formatCurrency(summary.subtotal)}</span>
        </div>
        <div class="grid grid-cols-2 gap-2.5">
          <button type="button" id="cd-full-cart" class="py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition">${escapeHTML(t('drawer_view_cart', 'View Full Cart'))}</button>
          <button type="button" id="cd-checkout" class="py-2.5 rounded-xl bg-slate-900 dark:bg-blue-600 hover:bg-blue-600 text-white text-xs font-bold transition">${escapeHTML(t('drawer_checkout', 'Proceed to Checkout'))}</button>
        </div>
      </div>
    `;

    drawerBody.querySelectorAll('[data-cd-inc]').forEach((b) =>
      b.addEventListener('click', () => {
        updateQuantity(b.dataset.cdInc, 1);
        renderCartDrawer();
      })
    );
    drawerBody.querySelectorAll('[data-cd-dec]').forEach((b) =>
      b.addEventListener('click', () => {
        updateQuantity(b.dataset.cdDec, -1);
        renderCartDrawer();
      })
    );
    drawerBody.querySelectorAll('[data-cd-rem]').forEach((b) =>
      b.addEventListener('click', () => {
        removeFromCart(b.dataset.cdRem);
        renderCartDrawer();
      })
    );
    drawerBody.querySelectorAll('[data-cd-link]').forEach((a) =>
      a.addEventListener('click', closeCartDrawer)
    );
    SS.i18n?.translatePageContent(drawerBody);
    document.getElementById('cd-full-cart')?.addEventListener('click', () => {
      closeCartDrawer();
      SS.app?.navigate('cart');
    });
    document.getElementById('cd-checkout')?.addEventListener('click', () => {
      closeCartDrawer();
      SS.app?.navigate('checkout');
    });
  }

  function openCartDrawer() {
    const drawer = document.getElementById('cart-drawer');
    const panel = document.getElementById('cart-drawer-panel');
    if (!drawer || !panel) {
      SS.app?.navigate('cart');
      return;
    }
    renderCartDrawer();
    drawer.classList.remove('hidden');
    requestAnimationFrame(() => panel.classList.remove('translate-x-full'));
  }

  function closeCartDrawer() {
    const drawer = document.getElementById('cart-drawer');
    const panel = document.getElementById('cart-drawer-panel');
    if (!drawer || !panel) return;
    panel.classList.add('translate-x-full');
    setTimeout(() => drawer.classList.add('hidden'), 220);
  }

  SS.cart = {
    getCartCount,
    syncStockConsistency,
    addToCart,
    updateQuantity,
    removeFromCart,
    clearCart,
    applyCouponCode,
    removeCoupon,
    applyGiftCardCode,
    removeGiftCard,
    getCalculationOptions,
    renderCartView,
    openCartDrawer,
    closeCartDrawer,
    renderCartDrawer,
  };
})((window.ShopSphere = window.ShopSphere || {}));
