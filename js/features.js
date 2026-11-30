/**
 * ShopSphere — Digital Gift Cards & Customer Support Center (FAQ + Tickets)
 */
(function (SS) {
  'use strict';

  const FAQ_ITEMS = [
    {
      q: 'How does demo checkout and payment simulation work?',
      a: 'ShopSphere is a frontend demonstration platform using Browser LocalStorage. You can test UPI Demo, Card Simulation (no real card digits collected), and Cash on Delivery. Placing an order deducts demo inventory, generates an invoice, and awards Loyalty Points.',
    },
    {
      q: 'How do I cancel a demo order and restore stock?',
      a: 'Orders in "Order Confirmed" or "Packed" status can be cancelled from My Orders or the Order Tracking page. Cancelling immediately restores item quantities back into catalog stock.',
    },
    {
      q: 'How do Coupons, Gift Cards, and Loyalty Points combine?',
      a: 'In the Shopping Cart, you can apply one promo coupon (WELCOME10, SAVE200, or FREESHIP), redeem an active Gift Card code, and toggle your available Loyalty Points (1 pt = ₹1).',
    },
    {
      q: 'How does the Price Drop Watchlist and Back-in-Stock Alert work?',
      a: 'Click "Watch Price" on any product page to record its baseline price. If the product price is reduced in the Admin Product Manager, you receive an instant Price Drop notification. For out-of-stock products, subscribe to Back-in-Stock alerts to be notified when restocked.',
    },
    {
      q: 'Where is my data stored and how can I reset it?',
      a: 'All catalog items, carts, wishlists, orders, reviews, Q&As, gift cards, and tickets are stored locally in your browser LocalStorage. Click "Reset Demo Data" in the footer or Admin Dashboard anytime to restore defaults.',
    },
  ];

  function renderGiftCardsView(container) {
    const cards = SS.storage.getGiftCards();
    const user = SS.auth.getCurrentUser();
    const { escapeHTML, formatCurrency, formatDate } = SS.utils;

    container.innerHTML = `
      <section class="w-full px-4 sm:px-6 lg:px-10 xl:px-12 py-8 animate-view space-y-10">
        <div class="bg-slate-900 text-white rounded-3xl p-6 sm:p-10 flex flex-wrap items-center justify-between gap-6">
          <div class="max-w-xl">
            <span class="inline-flex px-3 py-1 rounded-full bg-blue-600/25 border border-blue-400/30 text-xs font-bold uppercase tracking-wider text-blue-200">ShopSphere Digital Gift Cards</span>
            <h1 class="mt-3 text-3xl font-extrabold">Share Curated Choice Instantly</h1>
            <p class="mt-2 text-sm text-slate-300 leading-relaxed">Create simulated ShopSphere Gift Cards with instant redeemable codes, or apply an existing card directly to your Shopping Cart.</p>
          </div>
          <div class="p-5 rounded-2xl bg-white/10 border border-white/15 min-w-[230px]">
            <div class="text-xs text-blue-200 font-bold uppercase">Try Sample Code in Cart</div>
            <div class="mt-1 font-mono text-xl font-extrabold tracking-wider">GIFT-SS-500</div>
            <button type="button" data-gc-apply="GIFT-SS-500" class="mt-3 w-full py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition">Apply to Cart</button>
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <!-- Create Gift Card Form -->
          <div class="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
            <h2 class="text-xl font-extrabold mb-4">Create Demo Gift Card</h2>
            <form id="gc-create-form" class="space-y-4">
              <div>
                <label class="block text-xs font-bold uppercase text-slate-500 mb-2">Select Value</label>
                <div class="grid grid-cols-4 gap-2 mb-2">
                  ${[500, 1000, 2500, 5000]
                    .map(
                      (amt, idx) => `<button type="button" data-gc-preset="${amt}" class="py-2 rounded-xl border text-xs font-bold transition ${idx === 1 ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/40 text-blue-600' : 'border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800'}">₹${amt}</button>`
                    )
                    .join('')}
                </div>
                <input id="gc-amount" type="number" min="100" max="50000" required value="1000" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold"/>
              </div>
              <div>
                <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Recipient Email *</label>
                <input id="gc-email" type="email" required value="${escapeHTML(user?.email || '')}" placeholder="recipient@example.com" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"/>
              </div>
              <div>
                <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Personal Message (Optional)</label>
                <textarea id="gc-msg" rows="2" placeholder="Enjoy your ShopSphere gift!" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"></textarea>
              </div>
              <button type="submit" class="w-full py-3 rounded-xl bg-slate-900 dark:bg-blue-600 hover:bg-blue-600 text-white font-bold text-sm transition">Generate Demo Gift Card</button>
            </form>
          </div>

          <!-- Active Gift Cards -->
          <div class="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
            <h2 class="text-xl font-extrabold mb-4">Available Demo Gift Cards (${cards.length})</h2>
            ${
              cards.length === 0
                ? `<p class="text-sm text-slate-500">No gift cards generated yet.</p>`
                : `<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    ${cards
                      .map(
                        (c) => `
                      <div class="p-4 rounded-2xl border ${c.balance > 0 ? 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-800/40' : 'border-slate-200 dark:border-slate-800 opacity-60'} flex flex-col justify-between gap-3">
                        <div>
                          <div class="flex items-center justify-between">
                            <code class="font-mono text-sm font-extrabold text-slate-900 dark:text-white">${escapeHTML(c.code)}</code>
                            <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${c.balance > 0 ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400' : 'bg-slate-200 text-slate-600'}">${c.balance > 0 ? 'Active' : 'Used'}</span>
                          </div>
                          <div class="mt-2 text-2xl font-extrabold text-blue-600 dark:text-blue-400">${formatCurrency(c.balance)}</div>
                          <div class="text-[11px] text-slate-500">Original value: ${formatCurrency(c.initialValue)} • ${formatDate(c.createdAt)}</div>
                          ${c.message ? `<p class="mt-1.5 text-xs text-slate-600 dark:text-slate-300 italic">"${escapeHTML(c.message)}"</p>` : ''}
                        </div>
                        <div class="flex gap-2">
                          <button type="button" data-gc-copy="${escapeHTML(c.code)}" class="flex-1 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold hover:bg-white dark:hover:bg-slate-800 transition">Copy</button>
                          ${c.balance > 0 ? `<button type="button" data-gc-apply="${escapeHTML(c.code)}" class="flex-1 py-2 rounded-xl bg-slate-900 dark:bg-blue-600 text-white text-xs font-bold hover:bg-blue-600 transition">Apply to Cart</button>` : ''}
                        </div>
                      </div>`
                      )
                      .join('')}
                  </div>`
            }
          </div>
        </div>
      </section>
    `;

    container.querySelectorAll('[data-gc-preset]').forEach((btn) =>
      btn.addEventListener('click', () => {
        document.getElementById('gc-amount').value = btn.dataset.gcPreset;
      })
    );

    container.querySelectorAll('[data-gc-copy]').forEach((btn) =>
      btn.addEventListener('click', () => {
        navigator.clipboard?.writeText(btn.dataset.gcCopy).catch(() => {});
        SS.utils.showToast(`Copied gift card code ${btn.dataset.gcCopy}`, 'success');
      })
    );

    container.querySelectorAll('[data-gc-apply]').forEach((btn) =>
      btn.addEventListener('click', () => {
        if (SS.cart.applyGiftCardCode(btn.dataset.gcApply)) {
          SS.app?.navigate('cart');
        }
      })
    );

    document.getElementById('gc-create-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const amt = Math.max(100, Math.min(50000, Number(document.getElementById('gc-amount').value) || 500));
      const email = document.getElementById('gc-email').value.trim();
      const message = document.getElementById('gc-msg').value.trim();
      const code = `GIFT-SS-${Math.floor(1000 + Math.random() * 9000)}`;
      const list = SS.storage.getGiftCards();
      list.unshift({
        code,
        balance: amt,
        initialValue: amt,
        recipientEmail: email,
        message: message || 'Enjoy shopping on ShopSphere!',
        createdAt: new Date().toISOString(),
        active: true,
      });
      SS.storage.saveGiftCards(list);
      SS.storage.addNotification('Gift Card Created', `Demo Gift Card ${code} (${formatCurrency(amt)}) is ready to redeem.`, 'success');
      SS.app?.updateHeaderBadges();
      SS.utils.showToast(`Created Gift Card ${code}!`, 'success');
      renderGiftCardsView(container);
    });
  }

  function renderSupportView(container) {
    const user = SS.auth.getCurrentUser();
    const tickets = SS.storage.getSupportTickets();
    const { escapeHTML, formatDate } = SS.utils;

    container.innerHTML = `
      <section class="w-full px-4 sm:px-6 lg:px-10 xl:px-12 py-8 animate-view space-y-10">
        <div class="bg-slate-900 text-white rounded-3xl p-6 sm:p-10 flex flex-wrap items-center justify-between gap-6">
          <div>
            <span class="inline-flex px-3 py-1 rounded-full bg-blue-600/25 border border-blue-400/30 text-xs font-bold uppercase tracking-wider text-blue-200">Help &amp; Customer Care</span>
            <h1 class="mt-3 text-3xl font-extrabold">How Can We Help You Today?</h1>
            <p class="mt-2 text-sm text-slate-300 max-w-xl">Browse answers to common questions or submit a demo support inquiry linked to your order ID.</p>
          </div>
          <div class="w-full sm:w-80">
            <input id="sup-faq-search" type="search" placeholder="Search FAQs (e.g. cancel, coupon, invoice)..." class="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-sm text-white placeholder-slate-400 outline-none focus:ring-2 focus:ring-blue-500"/>
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <!-- FAQ Accordion -->
          <div class="lg:col-span-7 space-y-3" id="sup-faq-list">
            <h2 class="text-xl font-extrabold mb-3">Frequently Asked Questions</h2>
            ${FAQ_ITEMS.map(
              (item, idx) => `
              <details class="group bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm" ${idx === 0 ? 'open' : ''} data-faq-item>
                <summary class="font-bold text-sm sm:text-base text-slate-900 dark:text-white cursor-pointer list-none flex items-center justify-between gap-3">
                  <span>${escapeHTML(item.q)}</span>
                  <span class="text-blue-600 font-extrabold group-open:rotate-45 transition-transform">+</span>
                </summary>
                <p class="mt-3 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">${escapeHTML(item.a)}</p>
              </details>`
            ).join('')}
          </div>

          <!-- Contact / Support Form -->
          <div class="lg:col-span-5 space-y-6">
            <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
              <h2 class="text-xl font-extrabold mb-4">Contact Customer Support</h2>
              <form id="sup-ticket-form" class="space-y-3.5">
                <div>
                  <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Your Name *</label>
                  <input id="sup-name" type="text" required value="${escapeHTML(user?.name || '')}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"/>
                </div>
                <div>
                  <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Email *</label>
                  <input id="sup-email" type="email" required value="${escapeHTML(user?.email || '')}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"/>
                </div>
                <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Topic *</label>
                    <select id="sup-subject" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                      <option>Order &amp; Delivery</option>
                      <option>Cancellation &amp; Refund</option>
                      <option>Product Question</option>
                      <option>Coupons &amp; Gift Cards</option>
                      <option>Account &amp; Loyalty</option>
                    </select>
                  </div>
                  <div>
                    <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Order ID (Optional)</label>
                    <input id="sup-order-id" type="text" placeholder="SS-2026..." class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"/>
                  </div>
                </div>
                <div>
                  <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Message *</label>
                  <textarea id="sup-msg" rows="3" required minlength="8" placeholder="Describe how we can help..." class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"></textarea>
                </div>
                <button type="submit" class="w-full py-3 rounded-xl bg-slate-900 dark:bg-blue-600 hover:bg-blue-600 text-white text-sm font-bold transition">Submit Support Ticket</button>
              </form>
            </div>

            <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
              <h3 class="text-base font-extrabold mb-3">Recent Support Tickets (${tickets.length})</h3>
              ${
                tickets.length === 0
                  ? `<p class="text-xs text-slate-500">No support requests submitted yet.</p>`
                  : `<div class="space-y-2.5 max-h-60 overflow-y-auto">
                      ${tickets
                        .map(
                          (t) => `
                        <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-100 dark:border-slate-800 text-xs">
                          <div class="flex items-center justify-between gap-2">
                            <span class="font-bold text-slate-900 dark:text-white">${escapeHTML(t.id)} • ${escapeHTML(t.subject)}</span>
                            <span class="px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-950 text-blue-700 dark:text-blue-300 font-bold text-[10px]">${escapeHTML(t.status)}</span>
                          </div>
                          <p class="text-slate-600 dark:text-slate-300 mt-1">${escapeHTML(t.message)}</p>
                          <div class="text-[10px] text-slate-400 mt-1">${formatDate(t.createdAt, true)}${t.orderId ? ` • Order ${escapeHTML(t.orderId)}` : ''}</div>
                        </div>`
                        )
                        .join('')}
                    </div>`
              }
            </div>
          </div>
        </div>
      </section>
    `;

    document.getElementById('sup-faq-search')?.addEventListener('input', (e) => {
      const q = e.target.value.trim().toLowerCase();
      container.querySelectorAll('[data-faq-item]').forEach((el) => {
        const text = el.textContent.toLowerCase();
        el.classList.toggle('hidden', q && !text.includes(q));
      });
    });

    document.getElementById('sup-ticket-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const ticket = {
        id: 'TKT-' + Math.floor(1000 + Math.random() * 9000),
        name: document.getElementById('sup-name').value.trim(),
        email: document.getElementById('sup-email').value.trim(),
        subject: document.getElementById('sup-subject').value,
        orderId: document.getElementById('sup-order-id').value.trim(),
        message: document.getElementById('sup-msg').value.trim(),
        status: 'Open (Demo)',
        createdAt: new Date().toISOString(),
      };
      const list = SS.storage.getSupportTickets();
      list.unshift(ticket);
      SS.storage.saveSupportTickets(list);
      SS.storage.addNotification('Support Ticket Submitted', `Ticket ${ticket.id} (${ticket.subject}) has been logged.`, 'info');
      SS.app?.updateHeaderBadges();
      SS.utils.showToast(`Support ticket ${ticket.id} created!`, 'success');
      renderSupportView(container);
    });
  }

  SS.features = {
    renderGiftCardsView,
    renderSupportView,
  };
})((window.ShopSphere = window.ShopSphere || {}));
