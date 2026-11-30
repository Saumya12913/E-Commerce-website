/**
 * ShopSphere — Customer Orders, 5-Step Tracking Timeline, Invoices & Order Cancellation
 */
(function (SS) {
  'use strict';

  const TRACKING_STEPS = ['Order Confirmed', 'Packed', 'Shipped', 'Out for Delivery', 'Delivered'];
  const ALL_ORDER_STATUSES = [...TRACKING_STEPS, 'Cancelled'];

  function getStatusBadgeClass(status) {
    switch (status) {
      case 'Delivered':
        return 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400';
      case 'Out for Delivery':
        return 'bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300';
      case 'Shipped':
        return 'bg-sky-100 text-sky-700 dark:bg-sky-950/60 dark:text-sky-300';
      case 'Packed':
        return 'bg-amber-100 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300';
      case 'Cancelled':
        return 'bg-rose-100 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400';
      default:
        return 'bg-slate-100 text-slate-800 dark:bg-slate-800 dark:text-slate-200';
    }
  }

  function isEligibleForCancellation(order) {
    return Boolean(order && (order.status === 'Order Confirmed' || order.status === 'Packed'));
  }

  function updateOrderStatus(orderId, nextStatus) {
    if (!ALL_ORDER_STATUSES.includes(nextStatus)) return false;
    const orders = SS.storage.getOrders();
    const idx = orders.findIndex((o) => o.id === orderId);
    if (idx === -1) return false;

    const prevStatus = orders[idx].status;
    if (nextStatus === 'Cancelled' && prevStatus !== 'Cancelled') {
      return cancelDemoOrder(orderId, true);
    }

    const now = new Date().toISOString();
    orders[idx].status = nextStatus;
    orders[idx].statusHistory = orders[idx].statusHistory || [];
    if (!orders[idx].statusHistory.some((h) => h.status === nextStatus)) {
      orders[idx].statusHistory.push({ status: nextStatus, timestamp: now });
    }
    SS.storage.saveOrders(orders);

    // Record live session cancellation events
    (order.items || []).forEach((it) => {
      SS.analytics?.recordEvent(it.productId, 'cancellation', it.quantity || 1, it.price);
    });
    SS.storage.addNotification('Order Status Updated', `Order ${orderId} is now "${nextStatus}" (demo).`, 'info');
    SS.app?.updateHeaderBadges();
    return true;
  }

  function cancelDemoOrder(orderId, forceAdmin = false) {
    const orders = SS.storage.getOrders();
    const idx = orders.findIndex((o) => o.id === orderId);
    if (idx === -1) return false;
    const order = orders[idx];
    if (order.status === 'Cancelled') return false;
    if (!forceAdmin && !isEligibleForCancellation(order)) {
      SS.utils.showToast('Only orders in Confirmed or Packed stage can be cancelled.', 'warning');
      return false;
    }

    // Restore inventory
    const products = SS.storage.getProducts();
    const restoreQty = {};
    (order.items || []).forEach((it) => {
      restoreQty[it.productId] = (restoreQty[it.productId] || 0) + (Number(it.quantity) || 0);
    });
    const updatedProducts = products.map((p) => {
      const addBack = restoreQty[p.id];
      if (!addBack) return p;
      return {
        ...p,
        stock: p.stock + addBack,
        soldCount: Math.max(0, (p.soldCount || 0) - addBack),
      };
    });
    SS.storage.saveProducts(updatedProducts);

    const now = new Date().toISOString();
    orders[idx].status = 'Cancelled';
    orders[idx].cancelledAt = now;
    orders[idx].statusHistory = orders[idx].statusHistory || [];
    orders[idx].statusHistory.push({ status: 'Cancelled', timestamp: now });
    SS.storage.saveOrders(orders);

    // Record live session cancellation events
    (order.items || []).forEach((it) => {
      SS.analytics?.recordEvent(it.productId, 'cancellation', it.quantity || 1, it.price);
    });

    SS.storage.addNotification(
      'Order Cancelled',
      `Demo order ${orderId} has been cancelled and inventory stock restored.`,
      'warning'
    );
    SS.app?.updateHeaderBadges();
    SS.utils.showToast(`Order ${orderId} cancelled and stock restored.`, 'info');
    return true;
  }

  function openOrderDetailsModal(orderId) {
    const order = SS.storage.getOrders().find((o) => o.id === orderId);
    if (!order) return;
    const { escapeHTML, formatCurrency, formatDate, openModal, closeModal, safeImageSrc, getImgFallbackAttr } = SS.utils;

    openModal(`
      <div class="p-6 sm:p-8">
        <div class="flex items-start justify-between gap-4 mb-5">
          <div>
            <span class="px-2.5 py-1 rounded-full text-xs font-bold ${getStatusBadgeClass(order.status)}">${escapeHTML(order.status)}</span>
            <h2 class="mt-2 text-xl font-extrabold">${escapeHTML(order.id)}</h2>
            <p class="text-xs text-slate-500">Placed on ${formatDate(order.createdAt, true)} • ${escapeHTML(order.paymentMethod)}</p>
          </div>
          <button type="button" id="od-modal-close" class="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">✕</button>
        </div>

        <div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60 text-xs sm:text-sm mb-5">
          <div class="font-bold text-slate-900 dark:text-white">Shipping Address</div>
          <div class="text-slate-600 dark:text-slate-300 mt-1">
            ${escapeHTML(order.shippingAddress?.fullName)} (${escapeHTML(order.shippingAddress?.phone)})<br/>
            ${escapeHTML(order.shippingAddress?.address)}, ${escapeHTML(order.shippingAddress?.city)}, ${escapeHTML(order.shippingAddress?.state)} — ${escapeHTML(order.shippingAddress?.pinCode)}
          </div>
        </div>

        <div class="divide-y divide-slate-100 dark:divide-slate-800 mb-5">
          ${order.items
            .map(
              (item) => `
            <div class="py-3 flex items-center justify-between gap-3">
              <div class="flex items-center gap-3">
                <img src="${escapeHTML(safeImageSrc(item.image))}" alt="${escapeHTML(item.name)}" ${getImgFallbackAttr()} class="w-12 h-12 rounded-lg bg-slate-50 dark:bg-slate-800 object-contain p-1"/>
                <div>
                  <div class="font-bold text-sm">${escapeHTML(item.name)}</div>
                  ${item.variantText ? `<div class="text-[11px] text-blue-600 font-semibold">${escapeHTML(item.variantText)}</div>` : ''}
                  <div class="text-xs text-slate-500">${item.quantity} × ${formatCurrency(item.price)}</div>
                </div>
              </div>
              <div class="font-bold text-sm">${formatCurrency(item.price * item.quantity)}</div>
            </div>`
            )
            .join('')}
        </div>

        <div class="border-t border-slate-200 dark:border-slate-800 pt-4 space-y-1.5 text-sm">
          <div class="flex justify-between text-slate-500"><span>Subtotal</span><span>${formatCurrency(order.subtotal)}</span></div>
          ${order.discount > 0 ? `<div class="flex justify-between text-emerald-600"><span>Coupon (${escapeHTML(order.couponCode || '')})</span><span>−${formatCurrency(order.discount)}</span></div>` : ''}
          ${order.giftCardDiscount > 0 ? `<div class="flex justify-between text-emerald-600"><span>Gift Card</span><span>−${formatCurrency(order.giftCardDiscount)}</span></div>` : ''}
          ${order.loyaltyDiscount > 0 ? `<div class="flex justify-between text-emerald-600"><span>Loyalty Points</span><span>−${formatCurrency(order.loyaltyDiscount)}</span></div>` : ''}
          <div class="flex justify-between text-slate-500"><span>Delivery</span><span>${order.deliveryFee === 0 ? 'FREE' : formatCurrency(order.deliveryFee)}</span></div>
          <div class="flex justify-between font-extrabold text-base pt-2 border-t border-slate-100 dark:border-slate-800"><span>Total</span><span>${formatCurrency(order.total)}</span></div>
        </div>

        <div class="mt-6 flex flex-wrap justify-end gap-3">
          <button type="button" id="od-print-inv" class="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition">Print Invoice</button>
          <button type="button" id="od-track-go" class="px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 transition">Track Shipment →</button>
        </div>
      </div>
    `, 'max-w-xl');

    document.getElementById('od-modal-close')?.addEventListener('click', closeModal);
    document.getElementById('od-print-inv')?.addEventListener('click', () => SS.utils.openInvoiceModal(order));
    document.getElementById('od-track-go')?.addEventListener('click', () => {
      closeModal();
      SS.app?.navigate(`tracking?id=${encodeURIComponent(order.id)}`);
    });
  }

  function renderOrdersView(container) {
    const user = SS.auth.getCurrentUser();
    const allOrders = SS.storage.getOrders();
    const visibleOrders =
      user && user.role !== 'admin'
        ? allOrders.filter((o) => o.userId === user.id || o.customerEmail === user.email)
        : allOrders;

    const { escapeHTML, formatCurrency, formatDate, safeImageSrc, getImgFallbackAttr } = SS.utils;

    container.innerHTML = `
      <section class="w-full px-4 sm:px-6 lg:px-10 xl:px-12 py-8 animate-view">
        <div class="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">${escapeHTML(SS.i18n?.t('nav_orders', 'My Orders') || 'My Orders')}</h1>
            <p class="text-sm text-slate-500 dark:text-slate-400 mt-1">${user ? `Showing orders for ${escapeHTML(user.name)}` : 'Showing demo orders stored in this browser'}</p>
          </div>
          <button data-nav="shop" class="px-4 py-2 rounded-xl bg-slate-900 dark:bg-blue-600 text-white text-sm font-bold hover:bg-blue-600 transition">Shop More</button>
        </div>

        ${
          visibleOrders.length === 0
            ? `<div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-12 text-center">
                <h2 class="text-xl font-bold">No Orders Found</h2>
                <p class="mt-2 text-sm text-slate-500">Once you place a demo order at checkout, it will appear here with live tracking.</p>
                <button data-nav="shop" class="mt-6 px-6 py-3 rounded-xl bg-blue-600 text-white font-bold">Start Shopping</button>
              </div>`
            : `<div class="space-y-4">
                ${visibleOrders
                  .map((o) => {
                    const canCancel = isEligibleForCancellation(o);
                    return `
                  <article class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
                    <div class="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
                      <div class="flex flex-wrap items-center gap-4 text-sm">
                        <div>
                          <div class="text-xs text-slate-500 uppercase font-bold">Order ID</div>
                          <div class="font-extrabold text-slate-900 dark:text-white">${escapeHTML(o.id)}</div>
                        </div>
                        <div>
                          <div class="text-xs text-slate-500 uppercase font-bold">Date</div>
                          <div class="font-semibold">${formatDate(o.createdAt)}</div>
                        </div>
                        <div>
                          <div class="text-xs text-slate-500 uppercase font-bold">Payment</div>
                          <div class="font-semibold">${escapeHTML(o.paymentMethod)}</div>
                        </div>
                        <div>
                          <div class="text-xs text-slate-500 uppercase font-bold">Total</div>
                          <div class="font-extrabold text-slate-900 dark:text-white">${formatCurrency(o.total)}</div>
                        </div>
                      </div>
                      <span class="px-3 py-1 rounded-full text-xs font-bold ${getStatusBadgeClass(o.status)}">${escapeHTML(o.status)}</span>
                    </div>

                    <div class="py-4 flex flex-wrap items-center justify-between gap-4">
                      <div class="flex flex-wrap items-center gap-3">
                        ${o.items
                          .map(
                            (it) => `
                          <div class="flex items-center gap-2.5 bg-slate-50 dark:bg-slate-800/70 rounded-xl px-3 py-2 border border-slate-100 dark:border-slate-700/60">
                            <img src="${escapeHTML(safeImageSrc(it.image))}" alt="${escapeHTML(it.name)}" ${getImgFallbackAttr()} class="w-10 h-10 object-contain rounded-lg bg-white dark:bg-slate-900 p-0.5"/>
                            <div class="text-xs">
                              <div class="font-bold max-w-[200px] truncate">${escapeHTML(it.name)}</div>
                              <div class="text-slate-500">${it.category ? `${escapeHTML(it.category)} • ` : ''}Qty: ${it.quantity} • ${formatCurrency(it.price * it.quantity)}</div>
                              ${it.variantText ? `<div class="text-[11px] font-semibold text-blue-600 dark:text-blue-400">Selected: ${escapeHTML(it.variantText)}</div>` : ''}
                            </div>
                          </div>`
                          )
                          .join('')}
                      </div>
                      <div class="flex flex-wrap items-center gap-2">
                        ${canCancel ? `<button type="button" data-order-cancel="${escapeHTML(o.id)}" class="px-3.5 py-2 rounded-xl border border-rose-200 dark:border-rose-800 text-rose-600 dark:text-rose-400 text-xs font-bold hover:bg-rose-50 dark:hover:bg-rose-950/30 transition">Cancel Order</button>` : ''}
                        <button type="button" data-order-invoice="${escapeHTML(o.id)}" class="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition">Invoice</button>
                        <button type="button" data-order-details="${escapeHTML(o.id)}" class="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition">Details</button>
                        <a href="#tracking?id=${encodeURIComponent(o.id)}" class="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 transition">Track Order</a>
                      </div>
                    </div>
                  </article>`;
                  })
                  .join('')}
              </div>`
        }
      </section>
    `;

    container.querySelectorAll('[data-order-details]').forEach((btn) =>
      btn.addEventListener('click', () => openOrderDetailsModal(btn.dataset.orderDetails))
    );
    container.querySelectorAll('[data-order-invoice]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const ord = allOrders.find((o) => o.id === btn.dataset.orderInvoice);
        if (ord) SS.utils.openInvoiceModal(ord);
      })
    );
    container.querySelectorAll('[data-order-cancel]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const oid = btn.dataset.orderCancel;
        SS.utils.openConfirmModal({
          title: `Cancel Order ${oid}?`,
          message: 'Cancelling this demo order will immediately restore product inventory back to catalog stock.',
          confirmLabel: 'Yes, Cancel Order',
          onConfirm: () => {
            if (cancelDemoOrder(oid)) renderOrdersView(container);
          },
        });
      })
    );
  }

  function renderTrackingView(container, queryParams = {}) {
    const orders = SS.storage.getOrders();
    const targetId = queryParams.id || orders[0]?.id || '';
    const order = orders.find((o) => o.id.toLowerCase() === targetId.toLowerCase());
    const { escapeHTML, formatCurrency, formatDate, safeImageSrc, getImgFallbackAttr } = SS.utils;

    const isCancelled = order?.status === 'Cancelled';
    const currentIdx = order && !isCancelled ? Math.max(0, TRACKING_STEPS.indexOf(order.status)) : -1;
    const estDelivery = order ? order.estimatedDelivery || SS.utils.getEstimatedDelivery(2, 4, order.createdAt) : '';

    container.innerHTML = `
      <section class="w-full px-4 sm:px-6 lg:px-10 xl:px-12 py-8 animate-view">
        <div class="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <span class="inline-flex px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950 text-blue-700 dark:text-blue-300 text-xs font-bold mb-2">5-Step Shipment Tracking</span>
            <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white">Order Tracking</h1>
          </div>
          <form id="track-lookup-form" class="flex gap-2">
            <input id="track-lookup-input" type="text" value="${escapeHTML(targetId)}" placeholder="Enter Order ID (e.g. SS-...)" class="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-sm font-semibold"/>
            <button type="submit" class="px-4 py-2 rounded-xl bg-slate-900 dark:bg-blue-600 text-white text-sm font-bold hover:bg-blue-600 transition">Track</button>
          </form>
        </div>

        ${
          !order
            ? `<div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-10 text-center">
                <h2 class="text-xl font-bold">Order Not Found</h2>
                <p class="mt-2 text-sm text-slate-500">Check the Order ID or pick one from My Orders.</p>
                <button data-nav="orders" class="mt-6 px-5 py-2.5 rounded-xl bg-blue-600 text-white text-sm font-bold">Go to My Orders</button>
              </div>`
            : `
          <div class="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm space-y-8">
            <div class="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-slate-100 dark:border-slate-800">
              <div>
                <div class="text-xs font-bold uppercase text-slate-500">Tracking Reference</div>
                <div class="text-xl font-extrabold text-slate-900 dark:text-white">${escapeHTML(order.id)}</div>
                <div class="text-xs text-slate-500 mt-0.5">Ordered ${formatDate(order.createdAt, true)} • ${escapeHTML(order.paymentMethod)} • ${formatCurrency(order.total)}</div>
                ${
                  !isCancelled
                    ? `<div class="text-xs font-semibold text-emerald-600 dark:text-emerald-400 mt-1">Estimated Delivery: ${escapeHTML(estDelivery)}</div>`
                    : `<div class="text-xs font-semibold text-rose-600 mt-1">Cancelled on ${formatDate(order.cancelledAt || order.createdAt, true)}</div>`
                }
              </div>
              <div class="flex flex-wrap items-center gap-2.5">
                <span class="px-3.5 py-1.5 rounded-full text-xs font-bold ${getStatusBadgeClass(order.status)}">${escapeHTML(order.status)}</span>
                <button type="button" id="track-invoice-btn" class="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition">Invoice</button>
                ${
                  isEligibleForCancellation(order)
                    ? `<button type="button" id="track-cancel-btn" class="px-3.5 py-2 rounded-xl border border-rose-200 dark:border-rose-800 text-rose-600 text-xs font-bold hover:bg-rose-50 dark:hover:bg-rose-950/30 transition">Cancel Order</button>`
                    : ''
                }
                ${
                  !isCancelled && currentIdx < TRACKING_STEPS.length - 1
                    ? `<button type="button" id="track-advance-demo" class="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition">Simulate Next Step →</button>`
                    : ''
                }
              </div>
            </div>

            ${
              isCancelled
                ? `<div class="p-5 rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 text-sm text-rose-800 dark:text-rose-200">
                    <strong>Order Cancelled:</strong> This demo order was cancelled and product stock has been restored to inventory.
                  </div>`
                : `
              <!-- 5-Step Visual Timeline -->
              <div>
                <div class="hidden md:flex items-center justify-between px-8 mb-3">
                  ${TRACKING_STEPS.map((_, idx) => {
                    const done = idx <= currentIdx;
                    const lineDone = idx < currentIdx;
                    return `
                      <div class="flex items-center ${idx < TRACKING_STEPS.length - 1 ? 'flex-1' : ''}">
                        <div class="w-4 h-4 rounded-full ${done ? 'bg-emerald-600 ring-4 ring-emerald-500/20' : 'bg-slate-300 dark:bg-slate-700'} shrink-0"></div>
                        ${idx < TRACKING_STEPS.length - 1 ? `<div class="h-1 flex-1 mx-2 rounded-full ${lineDone ? 'bg-emerald-500' : 'bg-slate-200 dark:bg-slate-800'}"></div>` : ''}
                      </div>
                    `;
                  }).join('')}
                </div>
                <div class="grid grid-cols-1 md:grid-cols-5 gap-3.5">
                  ${TRACKING_STEPS.map((stepName, idx) => {
                    const completed = idx <= currentIdx;
                    const isCurrent = idx === currentIdx;
                    const hist = (order.statusHistory || []).find((h) => h.status === stepName);
                    return `
                      <div class="relative p-4 rounded-2xl border transition ${isCurrent ? 'border-blue-600 bg-blue-50/70 dark:bg-blue-950/30 shadow-sm' : completed ? 'border-emerald-200 dark:border-emerald-900 bg-emerald-50/40 dark:bg-emerald-950/20' : 'border-slate-200 dark:border-slate-800 opacity-60'}">
                        <div class="flex items-center gap-2 mb-2">
                          <div class="w-7 h-7 rounded-full flex items-center justify-center text-xs font-extrabold ${completed ? 'bg-emerald-600 text-white' : 'bg-slate-200 dark:bg-slate-800 text-slate-500'}">
                            ${completed ? '✓' : idx + 1}
                          </div>
                          <span class="text-[11px] font-bold uppercase tracking-wider text-slate-400">Step ${idx + 1}</span>
                        </div>
                        <div class="font-bold text-sm text-slate-900 dark:text-white">${stepName}</div>
                        <div class="text-[11px] text-slate-500 mt-1">${hist ? formatDate(hist.timestamp, true) : completed ? 'Recorded (Demo)' : 'Pending'}</div>
                      </div>
                    `;
                  }).join('')}
                </div>
              </div>`
            }

            <!-- Items, Price Summary & Address -->
            <div class="grid grid-cols-1 md:grid-cols-2 gap-6 pt-4 border-t border-slate-100 dark:border-slate-800">
              <div>
                <h3 class="text-sm font-extrabold uppercase tracking-wider text-slate-500 mb-3">Order Summary (${order.items.length} item${order.items.length > 1 ? 's' : ''})</h3>
                <div class="space-y-3">
                  ${order.items
                    .map(
                      (it) => `
                    <div class="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                      <div class="flex items-center gap-3">
                        <img src="${escapeHTML(safeImageSrc(it.image))}" alt="${escapeHTML(it.name)}" ${getImgFallbackAttr()} class="w-11 h-11 object-contain"/>
                        <div>
                          <div class="font-bold text-sm">${escapeHTML(it.name)}</div>
                          <div class="text-[11px] font-semibold text-slate-400">${escapeHTML(it.category || '')}</div>
                          ${it.variantText ? `<div class="text-[11px] text-blue-600 font-semibold">Selected: ${escapeHTML(it.variantText)}</div>` : ''}
                          <div class="text-xs text-slate-500">Qty: ${it.quantity} × ${formatCurrency(it.price)}</div>
                        </div>
                      </div>
                      <span class="font-bold text-sm">${formatCurrency(it.price * it.quantity)}</span>
                    </div>`
                    )
                    .join('')}
                </div>
              </div>
              <div>
                <h3 class="text-sm font-extrabold uppercase tracking-wider text-slate-500 mb-3">Delivery Address</h3>
                <div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-sm space-y-1">
                  <div class="font-bold">${escapeHTML(order.shippingAddress?.fullName)}</div>
                  <div class="text-slate-600 dark:text-slate-300">${escapeHTML(order.shippingAddress?.address)}</div>
                  <div class="text-slate-600 dark:text-slate-300">${escapeHTML(order.shippingAddress?.city)}, ${escapeHTML(order.shippingAddress?.state)} — ${escapeHTML(order.shippingAddress?.pinCode)}</div>
                  <div class="text-xs text-slate-500 pt-1">Contact: ${escapeHTML(order.shippingAddress?.phone)}</div>
                </div>
              </div>
            </div>
          </div>
        `
        }
      </section>
    `;

    document.getElementById('track-lookup-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = document.getElementById('track-lookup-input').value.trim();
      if (val) SS.app?.navigate(`tracking?id=${encodeURIComponent(val)}`);
    });

    document.getElementById('track-invoice-btn')?.addEventListener('click', () => {
      if (order) SS.utils.openInvoiceModal(order);
    });

    document.getElementById('track-cancel-btn')?.addEventListener('click', () => {
      if (!order) return;
      SS.utils.openConfirmModal({
        title: `Cancel Order ${order.id}?`,
        message: 'This will cancel the demo order and restore its items back to product stock.',
        confirmLabel: 'Cancel Order',
        onConfirm: () => {
          if (cancelDemoOrder(order.id)) renderTrackingView(container, { id: order.id });
        },
      });
    });

    document.getElementById('track-advance-demo')?.addEventListener('click', () => {
      const nextStep = TRACKING_STEPS[currentIdx + 1];
      if (nextStep && updateOrderStatus(order.id, nextStep)) {
        SS.utils.showToast(`Demo status advanced to "${nextStep}".`, 'success');
        renderTrackingView(container, { id: order.id });
      }
    });
  }

  SS.orders = {
    TRACKING_STEPS,
    ALL_ORDER_STATUSES,
    getStatusBadgeClass,
    isEligibleForCancellation,
    updateOrderStatus,
    cancelDemoOrder,
    openOrderDetailsModal,
    renderOrdersView,
    renderTrackingView,
  };
})((window.ShopSphere = window.ShopSphere || {}));
