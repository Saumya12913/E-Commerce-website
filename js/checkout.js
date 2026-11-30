/**
 * ShopSphere — Multi-Step Demo Checkout System with Invoice, Inventory & Loyalty
 */
(function (SS) {
  'use strict';

  const checkoutState = {
    step: 1,
    submitting: false,
    saveAddressToProfile: false,
    shipping: {
      fullName: '',
      email: '',
      phone: '',
      address: '',
      city: '',
      state: '',
      pinCode: '',
    },
    paymentMethod: 'UPI Demo',
    lastPlacedOrder: null,
  };

  function prefillShipping() {
    const user = SS.auth.getCurrentUser();
    if (!user) return;
    const def = (user.addresses || []).find((a) => a.isDefault) || (user.addresses || [])[0];
    if (!checkoutState.shipping.fullName) {
      checkoutState.shipping = {
        fullName: def?.fullName || user.name || '',
        email: user.email || '',
        phone: def?.phone || user.phone || '',
        address: def?.address || '',
        city: def?.city || '',
        state: def?.state || '',
        pinCode: def?.pinCode || '',
      };
    }
  }

  function placeDemoOrder() {
    if (checkoutState.submitting) return;
    checkoutState.submitting = true;

    try {
      const cart = SS.cart.syncStockConsistency();
      const products = SS.storage.getProducts();
      const coupons = SS.storage.getCoupons();
      const appliedCode = SS.storage.getAppliedCoupon();
      const calcOpts = SS.cart.getCalculationOptions();
      const summary = SS.utils.calculateCartTotals(cart, products, appliedCode, coupons, calcOpts);

      if (summary.lineItems.length === 0) {
        SS.utils.showToast('Your cart is empty.', 'warning');
        checkoutState.submitting = false;
        return;
      }

      // Verify combined stock across variants
      const qtyByProduct = {};
      for (const { product, quantity } of summary.lineItems) {
        qtyByProduct[product.id] = (qtyByProduct[product.id] || 0) + quantity;
      }
      for (const [pid, needed] of Object.entries(qtyByProduct)) {
        const prod = products.find((p) => p.id === pid);
        if (!prod || prod.stock < needed) {
          SS.utils.showToast(`Insufficient stock for "${prod?.name || pid}".`, 'error');
          checkoutState.submitting = false;
          return;
        }
      }

      // Deduct inventory & update soldCount
      const updatedProducts = products.map((p) => {
        const needed = qtyByProduct[p.id];
        if (!needed) return p;
        return {
          ...p,
          stock: Math.max(0, p.stock - needed),
          soldCount: (p.soldCount || 0) + needed,
        };
      });
      SS.storage.saveProducts(updatedProducts);

      const user = SS.auth.getCurrentUser();
      if (user && checkoutState.saveAddressToProfile) {
        SS.auth.saveAddress({
          label: 'Checkout Address',
          fullName: checkoutState.shipping.fullName,
          phone: checkoutState.shipping.phone,
          address: checkoutState.shipping.address,
          city: checkoutState.shipping.city,
          state: checkoutState.shipping.state,
          pinCode: checkoutState.shipping.pinCode,
          isDefault: (user.addresses || []).length === 0,
        });
      }

      // Deduct gift card balance if applied
      if (calcOpts.giftCard && summary.giftCardDiscount > 0) {
        const cards = SS.storage.getGiftCards().map((c) => {
          if (c.code !== calcOpts.giftCard.code) return c;
          const nextBal = Math.max(0, c.balance - summary.giftCardDiscount);
          return { ...c, balance: nextBal, active: nextBal > 0 };
        });
        SS.storage.saveGiftCards(cards);
      }

      // Deduct redeemed loyalty points if used
      if (user && summary.loyaltyDiscount > 0) {
        SS.storage.redeemLoyaltyPoints(user.id, summary.loyaltyDiscount, 'Redeemed on checkout');
      }

      const nowIso = new Date().toISOString();
      const orderId = SS.utils.generateOrderId();

      const newOrder = {
        id: orderId,
        userId: user?.id || 'guest',
        customerName: checkoutState.shipping.fullName,
        customerEmail: checkoutState.shipping.email,
        shippingAddress: { ...checkoutState.shipping },
        items: summary.lineItems.map(({ product, variant, variantText, unitPrice, quantity }) => ({
          productId: product.id,
          name: product.name,
          brand: product.brand,
          category: product.category,
          variant: variant || null,
          variantText: variantText || '',
          price: unitPrice,
          quantity,
          image: product.images[0],
        })),
        subtotal: summary.subtotal,
        itemSavings: summary.productSavings,
        couponCode: summary.couponEval.valid ? summary.couponEval.coupon.code : null,
        discount: summary.couponDiscount,
        giftCardCode: calcOpts.giftCard && summary.giftCardDiscount > 0 ? calcOpts.giftCard.code : null,
        giftCardDiscount: summary.giftCardDiscount,
        loyaltyDiscount: summary.loyaltyDiscount,
        deliveryFee: summary.deliveryFee,
        total: summary.total,
        paymentMethod: checkoutState.paymentMethod,
        estimatedDelivery: SS.utils.getEstimatedDelivery(2, 4, nowIso),
        status: 'Order Confirmed',
        createdAt: nowIso,
        statusHistory: [{ status: 'Order Confirmed', timestamp: nowIso }],
      };

      const orders = SS.storage.getOrders();
      if (!orders.some((o) => o.id === newOrder.id)) {
        orders.unshift(newOrder);
        SS.storage.saveOrders(orders);
      }

      // Record live session purchase events for real analytics
      newOrder.items.forEach((it) => {
        SS.analytics?.recordEvent(it.productId, 'purchase', it.quantity, it.price);
      });

      // Award Loyalty Points (1 pt per ₹50 paid, minimum 5 pts)
      const earnedPoints = Math.max(5, Math.floor(newOrder.total / 50));
      if (user) {
        SS.storage.awardLoyaltyPoints(user.id, earnedPoints, `Order ${orderId} reward`);
      }

      SS.cart.clearCart();
      SS.storage.addNotification(
        'Order Confirmed!',
        `Your demo order ${orderId} for ${SS.utils.formatCurrency(newOrder.total)} has been placed.${user ? ` +${earnedPoints} Loyalty Points earned!` : ''}`,
        'success'
      );
      SS.app?.updateHeaderBadges();
      SS.app?.updateHeaderUser();

      checkoutState.lastPlacedOrder = newOrder;
      checkoutState.step = 4;
      SS.utils.showToast(`Order ${orderId} confirmed!`, 'success');
      SS.app?.refreshCurrentView();
    } finally {
      checkoutState.submitting = false;
    }
  }

  function renderCheckoutView(container) {
    const { formatCurrency, escapeHTML, calculateCartTotals, safeImageSrc, getImgFallbackAttr } = SS.utils;
    const cart = SS.cart.syncStockConsistency();
    const products = SS.storage.getProducts();
    const coupons = SS.storage.getCoupons();
    const appliedCode = SS.storage.getAppliedCoupon();
    const calcOpts = SS.cart.getCalculationOptions();
    const summary = calculateCartTotals(cart, products, appliedCode, coupons, calcOpts);

    // Confirmation Screen (Step 4)
    if (checkoutState.step === 4 && checkoutState.lastPlacedOrder) {
      const ord = checkoutState.lastPlacedOrder;
      const earnedPoints = Math.max(5, Math.floor(ord.total / 50));
      container.innerHTML = `
        <section class="w-full px-4 sm:px-6 lg:px-10 xl:px-12 py-12 animate-view">
          <div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-8 sm:p-10 text-center shadow-lg">
            <div class="w-20 h-20 mx-auto rounded-full bg-emerald-100 dark:bg-emerald-950/70 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mb-6">
              <svg class="w-10 h-10" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>
            </div>
            <span class="px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 text-xs font-bold uppercase">Demo Order Confirmed</span>
            <h1 class="mt-4 text-3xl font-extrabold text-slate-900 dark:text-white">Thank You, ${escapeHTML(ord.customerName)}!</h1>
            <p class="mt-2 text-slate-500 dark:text-slate-400">Your order <strong class="text-slate-900 dark:text-white">${escapeHTML(ord.id)}</strong> has been confirmed via <strong>${escapeHTML(ord.paymentMethod)}</strong>.</p>

            <div class="mt-6 p-5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 text-left text-sm space-y-2">
              <div class="flex justify-between"><span class="text-slate-500">Order ID</span><span class="font-bold">${escapeHTML(ord.id)}</span></div>
              <div class="flex justify-between"><span class="text-slate-500">Items Ordered</span><span class="font-bold">${ord.items.reduce((s, i) => s + i.quantity, 0)}</span></div>
              <div class="flex justify-between"><span class="text-slate-500">Estimated Delivery</span><span class="font-semibold text-emerald-600">${escapeHTML(ord.estimatedDelivery || SS.utils.getEstimatedDelivery())}</span></div>
              <div class="flex justify-between"><span class="text-slate-500">Final Paid (Demo)</span><span class="font-extrabold text-slate-900 dark:text-white">${formatCurrency(ord.total)}</span></div>
              <div class="flex justify-between"><span class="text-slate-500">Loyalty Reward</span><span class="font-bold text-blue-600">+${earnedPoints} pts</span></div>
              <div class="flex justify-between"><span class="text-slate-500">Deliver To</span><span class="font-medium text-right">${escapeHTML(ord.shippingAddress.city)}, ${escapeHTML(ord.shippingAddress.state)} (${escapeHTML(ord.shippingAddress.pinCode)})</span></div>
            </div>

            <div class="mt-4 p-4 rounded-2xl border border-slate-200 dark:border-slate-800 text-left space-y-2.5">
              <div class="text-xs font-extrabold uppercase tracking-wider text-slate-500">Ordered Items &amp; Selected Features</div>
              ${ord.items
                .map(
                  (it) => `
                <div class="flex items-center justify-between gap-3 py-2 border-b last:border-b-0 border-slate-100 dark:border-slate-800">
                  <div class="flex items-center gap-3 min-w-0">
                    <img src="${escapeHTML(safeImageSrc(it.image))}" alt="${escapeHTML(it.name)}" ${getImgFallbackAttr()} class="w-11 h-11 rounded-xl bg-slate-50 dark:bg-slate-800 object-contain p-1 shrink-0"/>
                    <div class="min-w-0">
                      <div class="font-bold text-xs sm:text-sm text-slate-900 dark:text-white truncate">${escapeHTML(it.name)}</div>
                      <div class="text-[11px] text-slate-500">${escapeHTML(it.category || '')} • Qty: ${it.quantity}</div>
                      ${it.variantText ? `<div class="text-[11px] font-semibold text-blue-600 dark:text-blue-400">Selected: ${escapeHTML(it.variantText)}</div>` : ''}
                    </div>
                  </div>
                  <div class="font-extrabold text-xs sm:text-sm shrink-0">${formatCurrency(it.price * it.quantity)}</div>
                </div>`
                )
                .join('')}
            </div>

            <div class="mt-8 flex flex-wrap items-center justify-center gap-3">
              <a href="#tracking?id=${encodeURIComponent(ord.id)}" class="px-7 py-3.5 rounded-xl bg-slate-900 dark:bg-blue-600 hover:bg-blue-600 text-white font-bold shadow-md transition">Track Order Now →</a>
              <button type="button" id="co-print-invoice" class="px-6 py-3.5 rounded-xl border border-slate-200 dark:border-slate-700 font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition">Printable Invoice</button>
              <button type="button" data-nav="orders" class="px-6 py-3.5 rounded-xl border border-slate-200 dark:border-slate-700 font-semibold hover:bg-slate-100 dark:hover:bg-slate-800 transition">My Orders</button>
            </div>
          </div>
        </section>
      `;

      document.getElementById('co-print-invoice')?.addEventListener('click', () => SS.utils.openInvoiceModal(ord));
      checkoutState.step = 1;
      return;
    }

    if (summary.lineItems.length === 0) {
      container.innerHTML = `
        <section class="w-full px-4 sm:px-6 lg:px-10 xl:px-12 py-16 text-center animate-view">
          <div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-10">
            <h1 class="text-2xl font-bold">No Items in Cart for Checkout</h1>
            <p class="mt-2 text-slate-500">Add products to your cart before proceeding to checkout.</p>
            <button data-nav="shop" class="mt-6 px-6 py-3 rounded-xl bg-blue-600 text-white font-bold">Browse Products</button>
          </div>
        </section>
      `;
      return;
    }

    prefillShipping();
    const user = SS.auth.getCurrentUser();
    const steps = ['Shipping Details', 'Order Review', 'Demo Payment'];

    container.innerHTML = `
      <section class="w-full px-4 sm:px-6 lg:px-10 xl:px-12 py-8 animate-view">
        <div class="mb-8">
          <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">Demo Checkout</h1>
          <div class="mt-5 flex items-center gap-2 sm:gap-4">
            ${steps
              .map((label, idx) => {
                const sNum = idx + 1;
                const active = checkoutState.step === sNum;
                const done = checkoutState.step > sNum;
                return `
                  <div class="flex items-center gap-2 ${idx < steps.length - 1 ? 'flex-1' : ''}">
                    <div class="w-8 h-8 rounded-full flex items-center justify-center text-xs font-extrabold shrink-0 ${done ? 'bg-emerald-600 text-white' : active ? 'bg-blue-600 text-white ring-4 ring-blue-500/20' : 'bg-slate-200 dark:bg-slate-800 text-slate-500'}">
                      ${done ? '✓' : sNum}
                    </div>
                    <span class="text-xs sm:text-sm font-bold ${active ? 'text-slate-900 dark:text-white' : 'text-slate-400'} hidden sm:inline">${label}</span>
                    ${idx < steps.length - 1 ? `<div class="h-0.5 flex-1 ${done ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-slate-800'}"></div>` : ''}
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div class="lg:col-span-8 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm">
            ${
              checkoutState.step === 1
                ? `
              <h2 class="text-xl font-extrabold mb-4">Step 1: Shipping Details</h2>
              ${
                user && (user.addresses || []).length > 0
                  ? `<div class="mb-5">
                      <p class="text-xs font-bold uppercase text-slate-500 mb-2">Saved Address Quick-Fill</p>
                      <div class="flex flex-wrap gap-2">
                        ${user.addresses
                          .map(
                            (a) => `<button type="button" data-use-addr="${escapeHTML(a.id)}" class="px-3 py-1.5 rounded-xl border border-blue-200 dark:border-blue-800 bg-blue-50/70 dark:bg-blue-950/40 text-xs font-bold text-blue-700 dark:text-blue-300 hover:bg-blue-100 transition">${escapeHTML(a.label)} — ${escapeHTML(a.city)}</button>`
                          )
                          .join('')}
                      </div>
                    </div>`
                  : ''
              }
              <form id="co-step1-form" class="space-y-4">
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Full Name *</label>
                    <input id="co-name" type="text" required minlength="2" value="${escapeHTML(checkoutState.shipping.fullName)}" class="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"/>
                  </div>
                  <div>
                    <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Email *</label>
                    <input id="co-email" type="email" required value="${escapeHTML(checkoutState.shipping.email)}" class="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"/>
                  </div>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Phone Number (10 digits) *</label>
                    <input id="co-phone" type="tel" required pattern="[0-9]{10}" value="${escapeHTML(checkoutState.shipping.phone)}" placeholder="9876543210" class="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"/>
                  </div>
                  <div>
                    <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Postal / PIN Code (6 digits) *</label>
                    <input id="co-pin" type="text" required pattern="[0-9]{6}" value="${escapeHTML(checkoutState.shipping.pinCode)}" placeholder="560038" class="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"/>
                  </div>
                </div>
                <div>
                  <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Complete Street Address *</label>
                  <textarea id="co-address" rows="2" required minlength="5" class="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">${escapeHTML(checkoutState.shipping.address)}</textarea>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label class="block text-xs font-bold uppercase text-slate-500 mb-1">City *</label>
                    <input id="co-city" type="text" required value="${escapeHTML(checkoutState.shipping.city)}" class="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"/>
                  </div>
                  <div>
                    <label class="block text-xs font-bold uppercase text-slate-500 mb-1">State *</label>
                    <input id="co-state" type="text" required value="${escapeHTML(checkoutState.shipping.state)}" class="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"/>
                  </div>
                </div>
                ${
                  user
                    ? `<label class="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 dark:text-slate-300 cursor-pointer">
                        <input id="co-save-addr" type="checkbox" ${checkoutState.saveAddressToProfile ? 'checked' : ''} class="rounded accent-blue-600"/>
                        <span>Save this address to my profile</span>
                      </label>`
                    : ''
                }
                <div class="pt-3 flex justify-end">
                  <button type="submit" class="px-7 py-3 rounded-xl bg-slate-900 dark:bg-blue-600 hover:bg-blue-600 text-white font-bold text-sm shadow-md transition">Continue to Order Review →</button>
                </div>
              </form>`
                : checkoutState.step === 2
                ? `
              <h2 class="text-xl font-extrabold mb-4">Step 2: Order Review</h2>
              <div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 mb-5 text-sm flex flex-wrap justify-between gap-3">
                <div>
                  <span class="text-xs font-bold uppercase text-slate-500">Delivering To</span>
                  <div class="font-bold mt-0.5">${escapeHTML(checkoutState.shipping.fullName)} (${escapeHTML(checkoutState.shipping.phone)})</div>
                  <div class="text-slate-600 dark:text-slate-300">${escapeHTML(checkoutState.shipping.address)}, ${escapeHTML(checkoutState.shipping.city)}, ${escapeHTML(checkoutState.shipping.state)} — ${escapeHTML(checkoutState.shipping.pinCode)}</div>
                  <div class="text-xs text-emerald-600 font-semibold mt-1">Estimated Delivery: ${SS.utils.getEstimatedDelivery()}</div>
                </div>
                <button type="button" id="co-edit-shipping" class="text-xs font-bold text-blue-600 hover:underline self-start">Edit</button>
              </div>
              <div class="divide-y divide-slate-100 dark:divide-slate-800">
                ${summary.lineItems
                  .map(
                    ({ product, variantText, unitPrice, quantity, lineTotal }) => `
                  <div class="py-3.5 flex items-center justify-between gap-4">
                    <div class="flex items-center gap-3">
                      <img src="${escapeHTML(safeImageSrc(product.images[0]))}" alt="${escapeHTML(product.name)}" ${getImgFallbackAttr()} class="w-14 h-14 object-contain bg-slate-50 dark:bg-slate-800 rounded-xl p-1.5"/>
                      <div>
                        <div class="font-bold text-sm">${escapeHTML(product.name)}</div>
                        <div class="text-[11px] font-semibold text-slate-400">${escapeHTML(product.category)}</div>
                        ${variantText ? `<div class="text-[11px] font-semibold text-blue-600 dark:text-blue-400">Selected: ${escapeHTML(variantText)}</div>` : ''}
                        <div class="text-xs text-slate-500">Qty: ${quantity} × ${formatCurrency(unitPrice)}</div>
                      </div>
                    </div>
                    <div class="font-extrabold text-sm">${formatCurrency(lineTotal)}</div>
                  </div>`
                  )
                  .join('')}
              </div>
              <div class="pt-6 flex items-center justify-between gap-3">
                <button type="button" id="co-back-1" class="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold">← Back</button>
                <button type="button" id="co-to-3" class="px-7 py-3 rounded-xl bg-slate-900 dark:bg-blue-600 hover:bg-blue-600 text-white font-bold text-sm shadow-md transition">Proceed to Demo Payment →</button>
              </div>`
                : `
              <h2 class="text-xl font-extrabold mb-2">Step 3: Demo Payment Simulation</h2>
              <div class="mb-5 p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-xs text-amber-800 dark:text-amber-200">
                <strong>Demo Payment Notice:</strong> Frontend simulation only. Do NOT enter real credit/debit card numbers or banking PINs. No real transactions occur.
              </div>
              <form id="co-step3-form" class="space-y-4">
                ${[
                  { id: 'UPI Demo', title: 'UPI Simulation (Instant Demo Pay)', desc: 'Simulate UPI confirmation using a demo VPA handle' },
                  { id: 'Card Payment Demo', title: 'Card Payment Simulation', desc: 'Simulated card authorization token — no real card numbers collected' },
                  { id: 'Cash on Delivery', title: 'Cash on Delivery (COD)', desc: 'Pay demo order total upon simulated doorstep delivery' },
                ]
                  .map(
                    (opt) => `
                  <label class="flex items-start gap-3 p-4 rounded-2xl border cursor-pointer transition ${checkoutState.paymentMethod === opt.id ? 'border-blue-600 bg-blue-50/50 dark:bg-blue-950/30' : 'border-slate-200 dark:border-slate-800'}">
                    <input type="radio" name="payMethod" value="${opt.id}" ${checkoutState.paymentMethod === opt.id ? 'checked' : ''} class="mt-1 accent-blue-600"/>
                    <div>
                      <div class="font-bold text-sm">${opt.title}</div>
                      <div class="text-xs text-slate-500 mt-0.5">${opt.desc}</div>
                    </div>
                  </label>`
                  )
                  .join('')}

                ${
                  checkoutState.paymentMethod === 'UPI Demo'
                    ? `<div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                        <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Demo UPI Handle</label>
                        <input id="co-upi-id" type="text" required value="customer@shopsphere.demo" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"/>
                      </div>`
                    : checkoutState.paymentMethod === 'Card Payment Demo'
                    ? `<div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs text-slate-600 dark:text-slate-300 space-y-2">
                        <div class="font-bold text-slate-900 dark:text-white">Simulated Sandbox Token Active: TEST-CARD-4242 (No real card input required)</div>
                        <input id="co-card-holder" type="text" required value="${escapeHTML(checkoutState.shipping.fullName)}" placeholder="Demo Cardholder Name" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm"/>
                      </div>`
                    : ''
                }

                <div class="pt-4 flex items-center justify-between gap-3">
                  <button type="button" id="co-back-2" class="px-5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold">← Back</button>
                  <button type="submit" class="px-7 py-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm shadow-lg transition">Confirm &amp; Place Demo Order (${formatCurrency(summary.total)})</button>
                </div>
              </form>`
            }
          </div>

          <aside class="lg:col-span-4 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm sticky top-24">
            <h3 class="text-base font-extrabold mb-4">Checkout Totals</h3>
            <div class="space-y-2.5 text-sm">
              <div class="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Subtotal (${summary.itemCount} items)</span>
                <span class="font-semibold">${formatCurrency(summary.subtotal)}</span>
              </div>
              ${summary.productSavings > 0 ? `<div class="flex justify-between text-emerald-600"><span>Catalog Savings</span><span class="font-semibold">−${formatCurrency(summary.productSavings)}</span></div>` : ''}
              ${summary.couponDiscount > 0 ? `<div class="flex justify-between text-emerald-600"><span>Coupon (${escapeHTML(summary.couponEval.coupon.code)})</span><span class="font-semibold">−${formatCurrency(summary.couponDiscount)}</span></div>` : ''}
              ${summary.giftCardDiscount > 0 ? `<div class="flex justify-between text-emerald-600"><span>Gift Card</span><span class="font-semibold">−${formatCurrency(summary.giftCardDiscount)}</span></div>` : ''}
              ${summary.loyaltyDiscount > 0 ? `<div class="flex justify-between text-emerald-600"><span>Loyalty Points</span><span class="font-semibold">−${formatCurrency(summary.loyaltyDiscount)}</span></div>` : ''}
              <div class="flex justify-between text-slate-600 dark:text-slate-300">
                <span>Delivery Charges</span>
                <span class="font-semibold">${summary.deliveryFee === 0 ? 'FREE' : formatCurrency(summary.deliveryFee)}</span>
              </div>
              <div class="pt-3 border-t border-slate-200 dark:border-slate-800 flex justify-between items-baseline">
                <span class="font-bold">Final Amount</span>
                <span class="text-2xl font-extrabold text-slate-900 dark:text-white">${formatCurrency(summary.total)}</span>
              </div>
            </div>
          </aside>
        </div>
      </section>
    `;

    container.querySelectorAll('[data-use-addr]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const addr = (user?.addresses || []).find((a) => a.id === btn.dataset.useAddr);
        if (addr) {
          checkoutState.shipping = {
            fullName: addr.fullName,
            email: user.email,
            phone: addr.phone,
            address: addr.address,
            city: addr.city,
            state: addr.state,
            pinCode: addr.pinCode,
          };
          renderCheckoutView(container);
        }
      })
    );

    document.getElementById('co-step1-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      checkoutState.shipping = {
        fullName: document.getElementById('co-name').value.trim(),
        email: document.getElementById('co-email').value.trim(),
        phone: document.getElementById('co-phone').value.trim(),
        pinCode: document.getElementById('co-pin').value.trim(),
        address: document.getElementById('co-address').value.trim(),
        city: document.getElementById('co-city').value.trim(),
        state: document.getElementById('co-state').value.trim(),
      };
      checkoutState.saveAddressToProfile = Boolean(document.getElementById('co-save-addr')?.checked);
      checkoutState.step = 2;
      renderCheckoutView(container);
    });

    document.getElementById('co-edit-shipping')?.addEventListener('click', () => {
      checkoutState.step = 1;
      renderCheckoutView(container);
    });
    document.getElementById('co-back-1')?.addEventListener('click', () => {
      checkoutState.step = 1;
      renderCheckoutView(container);
    });
    document.getElementById('co-to-3')?.addEventListener('click', () => {
      checkoutState.step = 3;
      renderCheckoutView(container);
    });
    document.getElementById('co-back-2')?.addEventListener('click', () => {
      checkoutState.step = 2;
      renderCheckoutView(container);
    });

    container.querySelectorAll('input[name="payMethod"]').forEach((radio) =>
      radio.addEventListener('change', (e) => {
        checkoutState.paymentMethod = e.target.value;
        renderCheckoutView(container);
      })
    );

    document.getElementById('co-step3-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      placeDemoOrder();
    });
  }

  SS.checkout = {
    checkoutState,
    renderCheckoutView,
  };
})((window.ShopSphere = window.ShopSphere || {}));
