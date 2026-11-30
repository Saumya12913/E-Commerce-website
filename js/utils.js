/**
 * ShopSphere — Shared Utilities, Formatting, Modals, Toasts, Pricing & Export Helpers
 */
(function (SS) {
  'use strict';

  const FALLBACK_IMAGE = 'assets/images/product-fallback.svg';

  const inrFormatter = new Intl.NumberFormat('en-IN', {
    maximumFractionDigits: 0,
  });

  function formatCurrency(amount) {
    const num = Number(amount) || 0;
    return '₹' + inrFormatter.format(Math.round(num));
  }

  function escapeHTML(value) {
    if (value === null || value === undefined) return '';
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeImageSrc(src) {
    if (!src || typeof src !== 'string') return FALLBACK_IMAGE;
    const trimmed = src.trim();
    if (/^(javascript:|vbscript:|data:text\/html)/i.test(trimmed)) return FALLBACK_IMAGE;
    return trimmed;
  }

  function getImgFallbackAttr() {
    return `onerror="this.onerror=null;this.src='${FALLBACK_IMAGE}';"`;
  }

  function generateId(prefix = 'id') {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
  }

  function generateOrderId() {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    const rand = Math.floor(1000 + Math.random() * 9000);
    return `SS-${y}${m}${day}-${rand}`;
  }

  function formatDate(isoStr, includeTime = false) {
    if (!isoStr) return '—';
    const date = new Date(isoStr);
    if (Number.isNaN(date.getTime())) return '—';
    const opts = { day: 'numeric', month: 'short', year: 'numeric' };
    if (includeTime) {
      opts.hour = '2-digit';
      opts.minute = '2-digit';
    }
    return date.toLocaleDateString('en-IN', opts);
  }

  function getEstimatedDelivery(minDays = 2, maxDays = 4, baseIso = null) {
    const base = baseIso ? new Date(baseIso) : new Date();
    if (Number.isNaN(base.getTime())) return '2–4 Business Days';
    const d1 = new Date(base.getTime());
    d1.setDate(d1.getDate() + minDays);
    const d2 = new Date(base.getTime());
    d2.setDate(d2.getDate() + maxDays);
    const fmt = (d) => d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
    return minDays === maxDays ? fmt(d1) : `${fmt(d1)} – ${fmt(d2)}`;
  }

  function getDiscountPercent(price, originalPrice) {
    const p = Number(price) || 0;
    const orig = Number(originalPrice) || 0;
    if (orig <= p || orig <= 0) return 0;
    return Math.round(((orig - p) / orig) * 100);
  }

  function debounce(fn, wait = 200) {
    let timer;
    return function (...args) {
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(this, args), wait);
    };
  }

  function renderStars(rating, size = 14) {
    const val = Math.max(0, Math.min(5, Number(rating) || 0));
    const full = Math.floor(val);
    const hasHalf = val - full >= 0.4;
    let html = '<span class="inline-flex items-center gap-0.5" aria-label="' + val.toFixed(1) + ' out of 5 stars">';
    for (let i = 1; i <= 5; i++) {
      if (i <= full) {
        html += `<svg width="${size}" height="${size}" viewBox="0 0 20 20" fill="#F59E0B" aria-hidden="true"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.967a1 1 0 00.95.69h4.172c.969 0 1.371 1.24.588 1.81l-3.375 2.453a1 1 0 00-.364 1.118l1.287 3.966c.3.922-.755 1.688-1.54 1.118l-3.375-2.454a1 1 0 00-1.175 0l-3.375 2.454c-.784.57-1.838-.196-1.539-1.118l1.287-3.966a1 1 0 00-.364-1.118L2.05 9.394c-.783-.57-.38-1.81.588-1.81h4.172a1 1 0 00.95-.69l1.289-3.967z"/></svg>`;
      } else if (i === full + 1 && hasHalf) {
        const gid = 'half_' + Math.random().toString(36).slice(2, 7);
        html += `<svg width="${size}" height="${size}" viewBox="0 0 20 20" aria-hidden="true"><defs><linearGradient id="${gid}"><stop offset="50%" stop-color="#F59E0B"/><stop offset="50%" stop-color="#CBD5E1"/></linearGradient></defs><path fill="url(#${gid})" d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.967a1 1 0 00.95.69h4.172c.969 0 1.371 1.24.588 1.81l-3.375 2.453a1 1 0 00-.364 1.118l1.287 3.966c.3.922-.755 1.688-1.54 1.118l-3.375-2.454a1 1 0 00-1.175 0l-3.375 2.454c-.784.57-1.838-.196-1.539-1.118l1.287-3.966a1 1 0 00-.364-1.118L2.05 9.394c-.783-.57-.38-1.81.588-1.81h4.172a1 1 0 00.95-.69l1.289-3.967z"/></svg>`;
      } else {
        html += `<svg width="${size}" height="${size}" viewBox="0 0 20 20" fill="#CBD5E1" class="dark:fill-slate-600" aria-hidden="true"><path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.286 3.967a1 1 0 00.95.69h4.172c.969 0 1.371 1.24.588 1.81l-3.375 2.453a1 1 0 00-.364 1.118l1.287 3.966c.3.922-.755 1.688-1.54 1.118l-3.375-2.454a1 1 0 00-1.175 0l-3.375 2.454c-.784.57-1.838-.196-1.539-1.118l1.287-3.966a1 1 0 00-.364-1.118L2.05 9.394c-.783-.57-.38-1.81.588-1.81h4.172a1 1 0 00.95-.69l1.289-3.967z"/></svg>`;
      }
    }
    html += '</span>';
    return html;
  }

  function getVariantDisplay(variant) {
    if (!variant || typeof variant !== 'object') return '';
    return Object.entries(variant)
      .filter(([, val]) => val !== undefined && val !== null && String(val).trim() !== '')
      .map(([k, v]) => `${k}: ${v}`)
      .join(' • ');
  }

  function getCartLineKey(productId, variant) {
    if (!variant || typeof variant !== 'object' || Object.keys(variant).length === 0) {
      return String(productId);
    }
    const parts = Object.keys(variant)
      .sort()
      .map((k) => `${k}=${variant[k]}`);
    return `${productId}::${parts.join('|')}`;
  }

  function getProductVariantPricing(product, variant) {
    let delta = 0;
    if (product && Array.isArray(product.variants) && variant) {
      product.variants.forEach((group) => {
        const chosen = variant[group.name];
        const opt = (group.options || []).find((o) =>
          typeof o === 'string' ? o === chosen : o.label === chosen
        );
        if (opt && typeof opt === 'object' && Number(opt.priceDelta)) {
          delta += Number(opt.priceDelta);
        } else if (typeof opt === 'string') {
          const dm = opt.match(/\(([+-])₹(\d+)\)/);
          if (dm) delta += (dm[1] === '-' ? -1 : 1) * Number(dm[2]);
        }
      });
    }
    const unitPrice = Math.max(1, (Number(product?.price) || 0) + delta);
    const unitOriginalPrice = Math.max(
      unitPrice,
      (Number(product?.originalPrice) || Number(product?.price) || 0) + delta
    );
    return { unitPrice, unitOriginalPrice, delta };
  }

  /**
   * Validates a coupon against subtotal and returns discount breakdown.
   */
  function evaluateCoupon(code, subtotal, coupons) {
    const clean = (code || '').trim().toUpperCase();
    if (!clean) {
      return { valid: false, message: 'Enter a coupon code.', coupon: null, discountAmount: 0, freeShipping: false };
    }
    const list = Array.isArray(coupons) ? coupons : [];
    const coupon = list.find((c) => c.code.toUpperCase() === clean && c.active !== false);
    if (!coupon) {
      return { valid: false, message: `Coupon "${clean}" is invalid or expired.`, coupon: null, discountAmount: 0, freeShipping: false };
    }
    if (subtotal < coupon.minOrder) {
      return {
        valid: false,
        message: `${coupon.code} requires a minimum order of ${formatCurrency(coupon.minOrder)}.`,
        coupon,
        discountAmount: 0,
        freeShipping: false,
      };
    }

    let discountAmount = 0;
    let freeShipping = false;
    if (coupon.type === 'percent') {
      discountAmount = Math.round((subtotal * coupon.value) / 100);
      if (coupon.maxDiscount && discountAmount > coupon.maxDiscount) {
        discountAmount = coupon.maxDiscount;
      }
    } else if (coupon.type === 'flat') {
      discountAmount = Math.min(subtotal, coupon.value);
    } else if (coupon.type === 'shipping') {
      freeShipping = true;
    }

    return {
      valid: true,
      message: `${coupon.code} applied: ${coupon.description}`,
      coupon,
      discountAmount,
      freeShipping,
    };
  }

  /**
   * Single source of truth for cart & checkout calculations.
   */
  function calculateCartTotals(cartItems, products, appliedCouponCode, coupons, options = {}) {
    const productMap = new Map((products || []).map((p) => [p.id, p]));
    let itemCount = 0;
    let subtotal = 0;
    let originalSubtotal = 0;

    const lineItems = [];
    for (const item of cartItems || []) {
      const product = productMap.get(item.productId);
      if (!product || product.stock <= 0) continue;
      const qty = Math.max(1, Math.min(Number(item.quantity) || 1, Math.max(1, product.stock)));
      const { unitPrice, unitOriginalPrice } = getProductVariantPricing(product, item.variant);
      const lineTotal = unitPrice * qty;
      const lineOriginalTotal = unitOriginalPrice * qty;
      const lineSavings = Math.max(0, lineOriginalTotal - lineTotal);

      itemCount += qty;
      subtotal += lineTotal;
      originalSubtotal += lineOriginalTotal;

      lineItems.push({
        lineKey: item.lineKey || getCartLineKey(product.id, item.variant),
        product,
        variant: item.variant || null,
        variantText: getVariantDisplay(item.variant),
        unitPrice,
        unitOriginalPrice,
        quantity: qty,
        lineTotal,
        lineOriginalTotal,
        lineSavings,
      });
    }

    const productSavings = Math.max(0, originalSubtotal - subtotal);
    const FREE_DELIVERY_THRESHOLD = 999;
    const STANDARD_DELIVERY = 79;

    const couponEval = appliedCouponCode
      ? evaluateCoupon(appliedCouponCode, subtotal, coupons)
      : { valid: false, message: '', coupon: null, discountAmount: 0, freeShipping: false };

    const couponDiscount = couponEval.valid ? couponEval.discountAmount : 0;
    let deliveryFee = 0;
    if (subtotal > 0) {
      if (subtotal >= FREE_DELIVERY_THRESHOLD || (couponEval.valid && couponEval.freeShipping)) {
        deliveryFee = 0;
      } else {
        deliveryFee = STANDARD_DELIVERY;
      }
    }

    const preCreditTotal = Math.max(0, subtotal - couponDiscount + deliveryFee);
    const giftCardAmount = Math.min(preCreditTotal, Math.max(0, Number(options.giftCardCredit) || 0));
    const afterGiftCard = Math.max(0, preCreditTotal - giftCardAmount);
    const loyaltyDiscount = Math.min(afterGiftCard, Math.max(0, Number(options.loyaltyDiscount) || 0));
    const total = Math.max(0, afterGiftCard - loyaltyDiscount);

    return {
      lineItems,
      itemCount,
      subtotal,
      originalSubtotal,
      productSavings,
      couponEval,
      couponDiscount,
      deliveryFee,
      freeDeliveryThreshold: FREE_DELIVERY_THRESHOLD,
      giftCardDiscount: giftCardAmount,
      loyaltyDiscount,
      total,
    };
  }

  function showToast(message, type = 'info') {
    const container = document.getElementById('toast-container');
    if (!container) return;

    const styles = {
      success: 'bg-emerald-600 text-white border-emerald-500',
      error: 'bg-rose-600 text-white border-rose-500',
      warning: 'bg-amber-500 text-slate-950 border-amber-400',
      info: 'bg-slate-900 dark:bg-blue-600 text-white border-slate-700',
    };
    const icons = {
      success: '<svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7"/></svg>',
      error: '<svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12"/></svg>',
      warning: '<svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01M10.29 3.86l-7.5 13A1 1 0 003.65 18h16.7a1 1 0 00.86-1.5l-7.5-13a1 1 0 00-1.72 0z"/></svg>',
      info: '<svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>',
    };

    const toast = document.createElement('div');
    toast.className = `toast-item pointer-events-auto flex items-center gap-3 px-4 py-3 rounded-xl shadow-xl border text-sm font-medium ${styles[type] || styles.info}`;
    toast.setAttribute('role', 'status');
    toast.innerHTML = `${icons[type] || icons.info}<span class="flex-1">${escapeHTML(message)}</span>`;

    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateX(16px)';
      toast.style.transition = 'all 0.2s ease';
      setTimeout(() => toast.remove(), 220);
    }, 3200);
  }

  function openModal(html, maxWidth = 'max-w-2xl') {
    const root = document.getElementById('modal-root');
    if (!root) return;
    root.innerHTML = `
      <div class="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/65 backdrop-blur-sm" data-modal-backdrop="true" role="dialog" aria-modal="true">
        <div class="modal-panel relative w-full ${maxWidth} max-h-[90vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 text-slate-900 dark:text-slate-100">
          ${html}
        </div>
      </div>
    `;
    root.classList.remove('hidden');
    document.body.style.overflow = 'hidden';
    SS.i18n?.translatePageContent(root);

    const backdrop = root.querySelector('[data-modal-backdrop]');
    if (backdrop) {
      backdrop.addEventListener('click', (e) => {
        if (e.target === backdrop) closeModal();
      });
    }
  }

  function closeModal() {
    const root = document.getElementById('modal-root');
    if (!root) return;
    root.innerHTML = '';
    root.classList.add('hidden');
    document.body.style.overflow = '';
  }

  function openConfirmModal({ title = 'Confirm Action', message = 'Are you sure?', confirmLabel = 'Confirm', dangerous = true, onConfirm }) {
    const btnColor = dangerous
      ? 'bg-rose-600 hover:bg-rose-700 text-white'
      : 'bg-blue-600 hover:bg-blue-700 text-white';

    openModal(`
      <div class="p-6">
        <div class="flex items-start gap-4">
          <div class="w-11 h-11 rounded-full flex items-center justify-center shrink-0 ${dangerous ? 'bg-rose-100 text-rose-600 dark:bg-rose-950/60 dark:text-rose-400' : 'bg-blue-100 text-blue-600 dark:bg-blue-950/60 dark:text-blue-400'}">
            <svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01M10.29 3.86l-7.5 13A1 1 0 003.65 18h16.7a1 1 0 00.86-1.5l-7.5-13a1 1 0 00-1.72 0z"/></svg>
          </div>
          <div class="flex-1">
            <h3 class="text-lg font-bold text-slate-900 dark:text-white">${escapeHTML(title)}</h3>
            <p class="mt-1.5 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">${escapeHTML(message)}</p>
          </div>
        </div>
        <div class="mt-6 flex items-center justify-end gap-3">
          <button type="button" id="ss-confirm-cancel" class="px-4 py-2 rounded-xl text-sm font-semibold border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition">Cancel</button>
          <button type="button" id="ss-confirm-ok" class="px-4 py-2 rounded-xl text-sm font-semibold ${btnColor} transition shadow-sm">${escapeHTML(confirmLabel)}</button>
        </div>
      </div>
    `, 'max-w-md');

    document.getElementById('ss-confirm-cancel')?.addEventListener('click', closeModal);
    document.getElementById('ss-confirm-ok')?.addEventListener('click', () => {
      closeModal();
      if (typeof onConfirm === 'function') onConfirm();
    });
  }

  function exportToCsv(filename, rows) {
    if (!Array.isArray(rows) || rows.length === 0) {
      showToast('No records available to export.', 'warning');
      return;
    }
    const escapeCell = (val) => {
      const str = val === null || val === undefined ? '' : String(val);
      if (/[",\n\r]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };
    const csvContent = '\uFEFF' + rows.map((row) => row.map(escapeCell).join(',')).join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(`Exported ${filename}`, 'success');
  }

  function openInvoiceModal(order) {
    if (!order) return;
    const addr = order.shippingAddress || {};
    openModal(`
      <div class="p-6 sm:p-8" id="printable-invoice-area">
        <div class="flex flex-wrap items-start justify-between gap-4 pb-6 border-b border-slate-200 dark:border-slate-800">
          <div class="flex items-center gap-3">
            <img src="assets/icons/logo.svg" alt="ShopSphere" class="w-10 h-10 rounded-xl"/>
            <div>
              <h2 class="text-xl font-extrabold text-slate-900 dark:text-white">ShopSphere Tax Invoice (Demo)</h2>
              <p class="text-xs text-slate-500">Order Reference: <strong>${escapeHTML(order.id)}</strong></p>
            </div>
          </div>
          <div class="text-right text-xs text-slate-500">
            <div><strong>Invoice Date:</strong> ${formatDate(order.createdAt, true)}</div>
            <div><strong>Payment:</strong> ${escapeHTML(order.paymentMethod)}</div>
            <div><strong>Status:</strong> ${escapeHTML(order.status)}</div>
          </div>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4 my-5 text-xs sm:text-sm">
          <div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60">
            <div class="text-[11px] font-bold uppercase text-slate-500 mb-1">Billed &amp; Shipped To</div>
            <div class="font-bold text-slate-900 dark:text-white">${escapeHTML(addr.fullName || order.customerName)}</div>
            <div class="text-slate-600 dark:text-slate-300 mt-0.5">${escapeHTML(addr.address || '')}</div>
            <div class="text-slate-600 dark:text-slate-300">${escapeHTML(addr.city || '')}, ${escapeHTML(addr.state || '')} — ${escapeHTML(addr.pinCode || '')}</div>
            <div class="text-slate-500 mt-1">Phone: ${escapeHTML(addr.phone || '')} • ${escapeHTML(order.customerEmail || '')}</div>
          </div>
          <div class="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/60">
            <div class="text-[11px] font-bold uppercase text-slate-500 mb-1">Fulfilled By</div>
            <div class="font-bold text-slate-900 dark:text-white">ShopSphere Demo Fulfillment Pvt. Ltd.</div>
            <div class="text-slate-600 dark:text-slate-300 mt-0.5">Outer Ring Road Logistics Hub, Bengaluru 560103</div>
            <div class="text-slate-500 mt-1">Demo Platform — Not a real tax document</div>
          </div>
        </div>

        <div class="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
          <table class="w-full text-left text-xs sm:text-sm border-collapse">
            <thead class="bg-slate-50 dark:bg-slate-800/80 text-[11px] uppercase text-slate-500">
              <tr>
                <th class="py-2.5 px-3">Item</th>
                <th class="py-2.5 px-3 text-center">Qty</th>
                <th class="py-2.5 px-3 text-right">Unit Price</th>
                <th class="py-2.5 px-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              ${(order.items || [])
                .map(
                  (it) => `
                <tr>
                  <td class="py-2.5 px-3">
                    <div class="font-semibold">${escapeHTML(it.name)}</div>
                    ${it.variantText ? `<div class="text-[11px] text-slate-500">${escapeHTML(it.variantText)}</div>` : ''}
                  </td>
                  <td class="py-2.5 px-3 text-center">${it.quantity}</td>
                  <td class="py-2.5 px-3 text-right">${formatCurrency(it.price)}</td>
                  <td class="py-2.5 px-3 text-right font-bold">${formatCurrency(it.price * it.quantity)}</td>
                </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>

        <div class="mt-5 ml-auto max-w-xs space-y-1.5 text-sm">
          <div class="flex justify-between text-slate-500"><span>Subtotal</span><span>${formatCurrency(order.subtotal)}</span></div>
          ${order.discount > 0 ? `<div class="flex justify-between text-emerald-600"><span>Coupon (${escapeHTML(order.couponCode || '')})</span><span>−${formatCurrency(order.discount)}</span></div>` : ''}
          ${order.giftCardDiscount > 0 ? `<div class="flex justify-between text-emerald-600"><span>Gift Card (${escapeHTML(order.giftCardCode || '')})</span><span>−${formatCurrency(order.giftCardDiscount)}</span></div>` : ''}
          ${order.loyaltyDiscount > 0 ? `<div class="flex justify-between text-emerald-600"><span>Loyalty Points Redeemed</span><span>−${formatCurrency(order.loyaltyDiscount)}</span></div>` : ''}
          <div class="flex justify-between text-slate-500"><span>Delivery</span><span>${order.deliveryFee === 0 ? 'FREE' : formatCurrency(order.deliveryFee)}</span></div>
          <div class="flex justify-between font-extrabold text-base pt-2 border-t border-slate-200 dark:border-slate-800"><span>Grand Total</span><span>${formatCurrency(order.total)}</span></div>
        </div>

        <div class="mt-6 pt-4 border-t border-slate-200 dark:border-slate-800 flex justify-end gap-3 no-print">
          <button type="button" id="inv-close-btn" class="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold">Close</button>
          <button type="button" id="inv-print-btn" class="px-5 py-2 rounded-xl bg-slate-900 dark:bg-blue-600 text-white text-sm font-bold hover:opacity-90 transition">Print / Save PDF</button>
        </div>
      </div>
    `, 'max-w-3xl');

    document.getElementById('inv-close-btn')?.addEventListener('click', closeModal);
    document.getElementById('inv-print-btn')?.addEventListener('click', () => window.print());
  }

  SS.utils = {
    FALLBACK_IMAGE,
    formatCurrency,
    escapeHTML,
    safeImageSrc,
    getImgFallbackAttr,
    generateId,
    generateOrderId,
    formatDate,
    getEstimatedDelivery,
    getDiscountPercent,
    debounce,
    renderStars,
    getVariantDisplay,
    getCartLineKey,
    getProductVariantPricing,
    evaluateCoupon,
    calculateCartTotals,
    showToast,
    openModal,
    closeModal,
    openConfirmModal,
    exportToCsv,
    openInvoiceModal,
  };
})((window.ShopSphere = window.ShopSphere || {}));
