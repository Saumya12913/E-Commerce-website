/**
 * ShopSphere 2.0 — Main Application Controller, Hash Router, Intro Gate, Mega Menu, Multilingual & Shell UI
 */
(function (SS) {
  'use strict';

  function parseHash() {
    const rawHash = window.location.hash;
    // Root visit without hash displays the Intro / Welcome page
    if (!rawHash || rawHash === '#' || rawHash === '#/') {
      return { route: 'intro', params: {} };
    }
    const raw = rawHash.slice(1);
    const [routePart, queryPart] = raw.split('?');
    const route = routePart || 'intro';
    const params = {};
    if (queryPart) {
      new URLSearchParams(queryPart).forEach((val, key) => {
        params[key] = val;
      });
    }
    return { route, params };
  }

  function navigate(target) {
    const clean = target.startsWith('#') ? target : '#' + target;
    if (window.location.hash === clean) {
      renderRoute();
    } else {
      window.location.hash = clean;
    }
  }

  function applyTheme(theme) {
    const html = document.documentElement;
    if (theme === 'dark') {
      html.classList.add('dark');
    } else {
      html.classList.remove('dark');
    }
    const sun = document.getElementById('theme-icon-sun');
    const moon = document.getElementById('theme-icon-moon');
    if (sun && moon) {
      sun.classList.toggle('hidden', theme !== 'dark');
      moon.classList.toggle('hidden', theme === 'dark');
    }
  }

  function toggleTheme() {
    const prefs = SS.storage.getPreferences();
    prefs.theme = prefs.theme === 'dark' ? 'light' : 'dark';
    SS.storage.savePreferences(prefs);
    applyTheme(prefs.theme);
  }

  function updateHeaderBadges() {
    const cartCount = SS.cart.getCartCount();
    const wishlistCount = SS.wishlist.getWishlist().length;
    const compareCount = SS.comparison.getComparisonIds().length;
    const unreadNotifs = SS.storage.getNotifications().filter((n) => !n.read).length;

    const setBadge = (id, count) => {
      const el = document.getElementById(id);
      if (!el) return;
      el.textContent = String(count);
      el.classList.toggle('hidden', count <= 0);
    };

    setBadge('badge-cart', cartCount);
    setBadge('badge-wishlist', wishlistCount);
    setBadge('badge-compare', compareCount);
    setBadge('badge-notif', unreadNotifs);
  }

  function updateHeaderUser() {
    const user = SS.auth.getCurrentUser();
    const labelEl = document.getElementById('header-user-label');
    const avatarEl = document.getElementById('header-user-avatar');
    const menuEl = document.getElementById('user-dropdown-menu');
    const t = SS.i18n?.t || ((k, f) => f || k);

    if (labelEl) {
      labelEl.textContent = user ? user.name.split(' ')[0] : 'Sign In';
    }
    if (avatarEl) {
      avatarEl.textContent = user
        ? user.name
            .split(' ')
            .map((s) => s[0])
            .slice(0, 2)
            .join('')
            .toUpperCase()
        : '?';
    }

    if (menuEl) {
      if (user) {
        menuEl.innerHTML = `
          <div class="px-4 py-3 border-b border-slate-100 dark:border-slate-800">
            <div class="font-bold text-sm truncate">${SS.utils.escapeHTML(user.name)}</div>
            <div class="text-xs text-slate-500 truncate">${SS.utils.escapeHTML(user.email)}</div>
            <div class="mt-1 inline-flex items-center px-2 py-0.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-300 text-[10px] font-bold">${user.loyaltyPoints || 0} Loyalty Points</div>
          </div>
          <a href="#profile" class="block px-4 py-2.5 text-sm hover:bg-slate-50 dark:hover:bg-slate-800">Profile, Loyalty &amp; Referrals</a>
          <a href="#orders" class="block px-4 py-2.5 text-sm hover:bg-slate-50 dark:hover:bg-slate-800">${SS.utils.escapeHTML(t('nav_orders', 'My Orders'))}</a>
          <a href="#tracking" class="block px-4 py-2.5 text-sm hover:bg-slate-50 dark:hover:bg-slate-800">${SS.utils.escapeHTML(t('nav_tracking', 'Track Order'))}</a>
          <a href="#wishlist" class="block px-4 py-2.5 text-sm hover:bg-slate-50 dark:hover:bg-slate-800">${SS.utils.escapeHTML(t('nav_wishlist', 'Wishlist'))}</a>
          <a href="#gift-cards" class="block px-4 py-2.5 text-sm hover:bg-slate-50 dark:hover:bg-slate-800">${SS.utils.escapeHTML(t('nav_gift_cards', 'Gift Cards'))}</a>
          <a href="#support" class="block px-4 py-2.5 text-sm hover:bg-slate-50 dark:hover:bg-slate-800">${SS.utils.escapeHTML(t('nav_support', 'Help & Support'))}</a>
          <a href="#admin" class="block px-4 py-2.5 text-sm font-semibold text-blue-600 dark:text-blue-400 hover:bg-slate-50 dark:hover:bg-slate-800">${SS.utils.escapeHTML(t('nav_admin', 'Admin 2.0'))}</a>
          <button type="button" id="dropdown-logout-btn" class="w-full text-left px-4 py-2.5 text-sm text-rose-600 font-semibold border-t border-slate-100 dark:border-slate-800 hover:bg-rose-50 dark:hover:bg-rose-950/30">Sign Out</button>
        `;
        document.getElementById('dropdown-logout-btn')?.addEventListener('click', () => {
          menuEl.classList.add('hidden');
          SS.auth.logout();
        });
      } else {
        menuEl.innerHTML = `
          <div class="px-4 py-3 border-b border-slate-100 dark:border-slate-800 text-xs text-slate-500">Demo Guest Session</div>
          <a href="#intro" class="block px-4 py-2.5 text-sm font-bold text-blue-600 hover:bg-slate-50 dark:hover:bg-slate-800">${SS.utils.escapeHTML(t('nav_intro', 'Welcome'))} / ${SS.utils.escapeHTML(t('nav_auth', 'Sign In'))}</a>
          <a href="#orders" class="block px-4 py-2.5 text-sm hover:bg-slate-50 dark:hover:bg-slate-800">${SS.utils.escapeHTML(t('nav_orders', 'Demo Orders'))}</a>
          <a href="#gift-cards" class="block px-4 py-2.5 text-sm hover:bg-slate-50 dark:hover:bg-slate-800">${SS.utils.escapeHTML(t('nav_gift_cards', 'Gift Cards'))}</a>
          <a href="#support" class="block px-4 py-2.5 text-sm hover:bg-slate-50 dark:hover:bg-slate-800">${SS.utils.escapeHTML(t('nav_support', 'Help & Support'))}</a>
          <a href="#admin" class="block px-4 py-2.5 text-sm font-semibold text-blue-600 dark:text-blue-400 hover:bg-slate-50 dark:hover:bg-slate-800">${SS.utils.escapeHTML(t('nav_admin', 'Admin 2.0'))}</a>
        `;
      }
      SS.i18n?.translatePageContent(menuEl);
    }
  }

  let megaCloseTimer = null;

  function showMegaMenu(categoryName) {
    const panel = document.getElementById('mega-menu-dropdown');
    if (!panel) return;
    const categories = SS.storage.getCategories();
    const products = SS.storage.getProducts();
    const catObj = categories.find((c) => c.name === categoryName);
    if (!catObj) {
      panel.classList.add('hidden');
      return;
    }

    const catProducts = products.filter((p) => p.category === categoryName);
    const brands = Array.from(new Set(catProducts.map((p) => p.brand))).sort();
    const featured = [...catProducts].sort((a, b) => (b.soldCount || 0) - (a.soldCount || 0)).slice(0, 3);
    const { escapeHTML, formatCurrency, safeImageSrc, getImgFallbackAttr } = SS.utils;
    const catLabel = SS.i18n?.translateCategory(catObj.name) || catObj.name;

    panel.innerHTML = `
      <div class="grid grid-cols-12 gap-6 items-start">
        <div class="col-span-4 border-r border-slate-100 dark:border-slate-800 pr-6">
          <div class="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">Category Spotlight</div>
          <h3 class="text-lg font-extrabold text-slate-900 dark:text-white mt-1">${escapeHTML(catLabel)}</h3>
          <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">${escapeHTML(catObj.tagline || 'Explore curated products')}</p>

          <div class="mt-4">
            <div class="text-[11px] font-bold uppercase text-slate-400 mb-2">Featured Brands</div>
            <div class="flex flex-wrap gap-1.5">
              ${brands
                .map(
                  (b) => `<button type="button" data-mega-brand="${escapeHTML(b)}" data-mega-cat="${escapeHTML(catObj.name)}" class="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-blue-600 hover:text-white text-xs font-semibold transition">${escapeHTML(b)}</button>`
                )
                .join('')}
            </div>
          </div>

          <a href="#shop?category=${encodeURIComponent(catObj.name)}" data-mega-link class="mt-5 inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:underline">
            Shop all ${catProducts.length} ${escapeHTML(catLabel)} items →
          </a>
        </div>

        <div class="col-span-8">
          <div class="text-[11px] font-bold uppercase text-slate-400 mb-3">Popular in ${escapeHTML(catLabel)}</div>
          <div class="grid grid-cols-3 gap-4">
            ${featured
              .map(
                (p) => `
              <a href="#product?id=${encodeURIComponent(p.id)}" data-mega-link class="group flex items-center gap-3 p-3 rounded-xl border border-slate-100 dark:border-slate-800 hover:border-blue-500 hover:bg-slate-50 dark:hover:bg-slate-800/60 transition">
                <img src="${escapeHTML(safeImageSrc(p.images[0]))}" alt="${escapeHTML(p.name)}" ${getImgFallbackAttr()} class="w-14 h-14 rounded-lg bg-slate-50 dark:bg-slate-800 object-contain p-1 shrink-0"/>
                <div class="min-w-0">
                  <div class="text-xs font-bold text-slate-900 dark:text-white group-hover:text-blue-600 line-clamp-2">${escapeHTML(p.name)}</div>
                  <div class="text-xs font-extrabold text-blue-600 mt-1">${formatCurrency(p.price)}</div>
                </div>
              </a>`
              )
              .join('')}
          </div>
        </div>
      </div>
    `;

    panel.classList.remove('hidden');
    SS.i18n?.translatePageContent(panel);

    panel.querySelectorAll('[data-mega-link]').forEach((el) =>
      el.addEventListener('click', () => panel.classList.add('hidden'))
    );
    panel.querySelectorAll('[data-mega-brand]').forEach((btn) =>
      btn.addEventListener('click', () => {
        panel.classList.add('hidden');
        SS.products.setShopFilter({
          categories: [btn.dataset.megaCat],
          brand: btn.dataset.megaBrand,
          search: '',
        });
        navigate('shop');
      })
    );
  }

  function renderCategoryNavBar() {
    const bar = document.getElementById('category-nav-links');
    const wrapper = document.getElementById('nav-bar-wrapper');
    const panel = document.getElementById('mega-menu-dropdown');
    if (!bar) return;
    const categories = SS.storage.getCategories();
    const { escapeHTML } = SS.utils;
    const t = SS.i18n?.t || ((k, f) => f || k);

    bar.innerHTML = `
      <div class="flex items-center justify-center flex-wrap gap-1">
        <a href="#home" class="px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap transition">${escapeHTML(t('nav_home', 'Home'))}</a>
        <a href="#shop" class="px-3 py-1.5 rounded-lg text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap transition">${escapeHTML(t('nav_all_products', 'All Products'))}</a>
        ${categories
          .map(
            (c) => `<a href="#shop?category=${encodeURIComponent(c.name)}" data-mega-trigger="${escapeHTML(c.name)}" class="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:text-blue-600 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap transition">${escapeHTML(SS.i18n?.translateCategory(c.name) || c.name)}</a>`
          )
          .join('')}
        <span class="text-slate-200 dark:text-slate-800 px-1">|</span>
        <a href="#compare" class="px-3 py-1.5 rounded-lg text-xs font-bold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap transition">${escapeHTML(t('nav_compare', 'Compare'))}</a>
        <a href="#gift-cards" class="px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 whitespace-nowrap transition">${escapeHTML(t('nav_gift_cards', 'Gift Cards'))}</a>
        <a href="#admin" class="px-3 py-1.5 rounded-lg text-xs font-bold text-blue-600 dark:text-blue-400 hover:bg-blue-50 dark:hover:bg-blue-950/40 whitespace-nowrap transition">${escapeHTML(t('nav_admin', 'Admin 2.0'))}</a>
      </div>
    `;

    bar.querySelectorAll('[data-mega-trigger]').forEach((link) => {
      link.addEventListener('mouseenter', () => {
        clearTimeout(megaCloseTimer);
        showMegaMenu(link.dataset.megaTrigger);
      });
      link.addEventListener('focus', () => {
        clearTimeout(megaCloseTimer);
        showMegaMenu(link.dataset.megaTrigger);
      });
      link.addEventListener('click', () => panel?.classList.add('hidden'));
    });

    if (wrapper && panel && !wrapper.dataset.megaBound) {
      wrapper.dataset.megaBound = '1';
      wrapper.addEventListener('mouseleave', () => {
        megaCloseTimer = setTimeout(() => panel.classList.add('hidden'), 160);
      });
      panel.addEventListener('mouseenter', () => clearTimeout(megaCloseTimer));
    }
  }

  function renderNotificationsDropdown() {
    const panel = document.getElementById('notif-dropdown-menu');
    if (!panel) return;
    const list = SS.storage.getNotifications();
    const { escapeHTML, formatDate } = SS.utils;

    panel.innerHTML = `
      <div class="px-4 py-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
        <span class="font-extrabold text-sm">Notifications</span>
        <button type="button" id="notif-mark-read" class="text-xs font-bold text-blue-600 hover:underline">Mark all read</button>
      </div>
      <div class="max-h-72 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800">
        ${
          list.length === 0
            ? `<div class="p-6 text-center text-xs text-slate-500">You're all caught up!</div>`
            : list
                .map(
                  (n) => `
                <div class="px-4 py-3 ${n.read ? 'opacity-70' : 'bg-blue-50/40 dark:bg-blue-950/20'}">
                  <div class="flex items-center justify-between gap-2">
                    <span class="font-bold text-xs">${escapeHTML(n.title)}</span>
                    ${!n.read ? '<span class="w-2 h-2 rounded-full bg-blue-600"></span>' : ''}
                  </div>
                  <p class="text-xs text-slate-600 dark:text-slate-300 mt-0.5">${escapeHTML(n.message)}</p>
                  <div class="text-[10px] text-slate-400 mt-1">${formatDate(n.createdAt, true)}</div>
                </div>`
                )
                .join('')
        }
      </div>
    `;

    document.getElementById('notif-mark-read')?.addEventListener('click', () => {
      const updated = SS.storage.getNotifications().map((n) => ({ ...n, read: true }));
      SS.storage.saveNotifications(updated);
      updateHeaderBadges();
      renderNotificationsDropdown();
    });
  }

  function setupGlobalSearch() {
    const input = document.getElementById('global-search-input');
    const suggestBox = document.getElementById('search-suggestions');
    const form = document.getElementById('global-search-form');
    if (!input || !suggestBox || !form) return;

    const { escapeHTML, formatCurrency, safeImageSrc, getImgFallbackAttr } = SS.utils;

    const showSuggestions = () => {
      const rawQ = input.value.trim();
      const q = rawQ.toLowerCase();

      if (!q) {
        const history = SS.storage.getSearchHistory();
        const popular = ['Headphones', 'Smartwatch', 'Sneakers', 'Charger', 'Leather Wallet'];
        suggestBox.innerHTML = `
          <div class="p-4 space-y-4">
            ${
              history.length > 0
                ? `<div>
                    <div class="flex items-center justify-between mb-2">
                      <span class="text-[11px] font-bold uppercase tracking-wider text-slate-400">Recent Searches</span>
                      <button type="button" id="search-clear-history" class="text-[11px] font-bold text-rose-600 hover:underline">Clear History</button>
                    </div>
                    <div class="flex flex-wrap gap-1.5">
                      ${history
                        .map(
                          (term) => `<button type="button" data-search-chip="${escapeHTML(term)}" class="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-blue-600 hover:text-white text-xs font-semibold transition">${escapeHTML(term)}</button>`
                        )
                        .join('')}
                    </div>
                  </div>`
                : ''
            }
            <div>
              <div class="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">Popular Searches</div>
              <div class="flex flex-wrap gap-1.5">
                ${popular
                  .map(
                    (term) => `<button type="button" data-search-chip="${escapeHTML(term)}" class="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 hover:border-blue-500 text-xs font-semibold transition">${escapeHTML(term)}</button>`
                  )
                  .join('')}
              </div>
            </div>
          </div>
        `;
        suggestBox.classList.remove('hidden');

        suggestBox.querySelectorAll('[data-search-chip]').forEach((btn) =>
          btn.addEventListener('click', () => {
            const term = btn.dataset.searchChip;
            input.value = term;
            suggestBox.classList.add('hidden');
            SS.storage.addSearchHistory(term);
            SS.products.setShopFilter({ search: term, categories: [] });
            navigate('shop');
          })
        );
        document.getElementById('search-clear-history')?.addEventListener('click', (e) => {
          e.stopPropagation();
          SS.storage.saveSearchHistory([]);
          showSuggestions();
        });
        return;
      }

      const matches = SS.storage
        .getProducts()
        .filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            p.brand.toLowerCase().includes(q) ||
            p.category.toLowerCase().includes(q)
        )
        .slice(0, 6);

      if (matches.length === 0) {
        const categories = SS.storage.getCategories().slice(0, 4);
        suggestBox.innerHTML = `
          <div class="p-4 space-y-3">
            <div class="text-xs text-slate-500">No direct matches for "<strong>${escapeHTML(rawQ)}</strong>". Try one of our curated categories:</div>
            <div class="flex flex-wrap gap-1.5">
              ${categories.map((c) => `<a href="#shop?category=${encodeURIComponent(c.name)}" data-suggest-link class="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold hover:bg-blue-600 hover:text-white transition">${escapeHTML(c.name)}</a>`).join('')}
            </div>
          </div>
        `;
      } else {
        suggestBox.innerHTML = `
          <div class="divide-y divide-slate-100 dark:divide-slate-800">
            ${matches
              .map(
                (p) => `
              <a href="#product?id=${encodeURIComponent(p.id)}" data-suggest-link class="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 dark:hover:bg-slate-800 transition">
                <img src="${escapeHTML(safeImageSrc(p.images[0]))}" alt="${escapeHTML(p.name)}" ${getImgFallbackAttr()} class="w-10 h-10 object-contain bg-slate-50 dark:bg-slate-800 rounded-lg p-1"/>
                <div class="flex-1 min-w-0">
                  <div class="text-sm font-bold truncate text-slate-900 dark:text-white">${escapeHTML(p.name)}</div>
                  <div class="text-xs text-slate-500">${escapeHTML(p.brand)} • ${escapeHTML(p.category)}</div>
                </div>
                <span class="text-xs font-extrabold text-slate-900 dark:text-blue-400 shrink-0">${formatCurrency(p.price)}</span>
              </a>`
              )
              .join('')}
          </div>
          <button type="button" id="suggest-view-all" class="w-full py-2.5 text-xs font-bold text-blue-600 bg-slate-50 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 border-t border-slate-100 dark:border-slate-800">See all results in Shop →</button>
        `;
      }

      suggestBox.classList.remove('hidden');
      suggestBox.querySelectorAll('[data-suggest-link]').forEach((a) =>
        a.addEventListener('click', () => {
          SS.storage.addSearchHistory(rawQ);
          suggestBox.classList.add('hidden');
        })
      );
      document.getElementById('suggest-view-all')?.addEventListener('click', () => {
        suggestBox.classList.add('hidden');
        SS.storage.addSearchHistory(rawQ);
        SS.products.setShopFilter({ search: rawQ, categories: [] });
        navigate('shop');
      });
    };

    input.addEventListener('input', SS.utils.debounce(showSuggestions, 150));
    input.addEventListener('focus', showSuggestions);

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      suggestBox.classList.add('hidden');
      const term = input.value.trim();
      if (term) SS.storage.addSearchHistory(term);
      SS.products.setShopFilter({ search: term, categories: [] });
      navigate('shop');
    });

    const mobileForm = document.getElementById('mobile-search-form');
    const mobileInput = document.getElementById('mobile-search-input');
    mobileForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      document.getElementById('mobile-drawer')?.classList.add('hidden');
      const term = (mobileInput?.value || '').trim();
      if (term) SS.storage.addSearchHistory(term);
      SS.products.setShopFilter({ search: term, categories: [] });
      navigate('shop');
    });

    document.addEventListener('click', (e) => {
      if (!form.contains(e.target)) {
        suggestBox.classList.add('hidden');
      }
    });
  }

  function renderRoute() {
    const main = document.getElementById('app-main');
    if (!main) return;

    const { route, params } = parseHash();
    document.getElementById('mega-menu-dropdown')?.classList.add('hidden');
    SS.i18n?.applyStaticTranslations();
    renderCategoryNavBar();
    updateHeaderBadges();
    updateHeaderUser();

    switch (route) {
      case 'intro':
        SS.products.renderIntroView(main);
        break;
      case 'home':
        SS.products.renderHomeView(main);
        break;
      case 'shop':
        SS.products.renderShopView(main, params);
        break;
      case 'product':
        SS.products.renderProductDetailView(main, params.id);
        break;
      case 'cart':
        SS.cart.renderCartView(main);
        break;
      case 'wishlist':
        SS.wishlist.renderWishlistView(main);
        break;
      case 'compare':
        SS.comparison.renderComparisonView(main);
        break;
      case 'checkout':
        SS.checkout.renderCheckoutView(main);
        break;
      case 'orders':
        SS.orders.renderOrdersView(main);
        break;
      case 'tracking':
        SS.orders.renderTrackingView(main, params);
        break;
      case 'profile':
        SS.auth.renderProfileView(main);
        break;
      case 'auth':
        SS.auth.renderAuthView(main);
        break;
      case 'gift-cards':
        SS.features.renderGiftCardsView(main);
        break;
      case 'support':
        SS.features.renderSupportView(main);
        break;
      case 'admin':
        SS.admin.renderOverview(main);
        break;
      case 'admin-product-analytics':
        SS.admin.renderProductAnalytics(main, params);
        break;
      case 'admin-products':
        SS.admin.renderAdminProducts(main);
        break;
      case 'admin-inventory':
        SS.admin.renderInventoryIntelligence(main);
        break;
      case 'admin-orders':
        SS.admin.renderAdminOrders(main);
        break;
      case 'admin-customers':
        SS.admin.renderAdminCustomers(main);
        break;
      case 'admin-reports':
        SS.admin.renderSalesReports(main);
        break;
      case 'admin-promotions':
        SS.admin.renderPromotions(main);
        break;
      case 'admin-settings':
        SS.admin.renderSettings(main);
        break;
      default:
        SS.products.renderIntroView(main);
    }

    SS.comparison.renderFloatingCompareBar();
    SS.i18n?.translatePageContent();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function refreshCurrentView() {
    renderRoute();
  }

  function init() {
    SS.storage.ensureInitialized();
    const prefs = SS.storage.getPreferences();
    applyTheme(prefs.theme || 'light');
    SS.i18n?.applyStaticTranslations();

    // Language switcher
    const langSel = document.getElementById('lang-selector');
    if (langSel) {
      langSel.value = SS.i18n?.getLang() || 'en';
      langSel.addEventListener('change', (e) => {
        SS.i18n?.setLang(e.target.value);
        SS.utils.showToast(`Language changed to ${e.target.options[e.target.selectedIndex].text}`, 'info');
      });
    }

    // Global data-nav click delegation
    document.addEventListener('click', (e) => {
      const navTrigger = e.target.closest('[data-nav]');
      if (navTrigger) {
        e.preventDefault();
        const dest = navTrigger.dataset.nav;
        document.getElementById('mobile-drawer')?.classList.add('hidden');
        navigate(dest);
      }
    });

    // Global Escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        SS.utils.closeModal();
        SS.cart.closeCartDrawer?.();
        SS.chatbot?.toggleChat(false);
        document.getElementById('mega-menu-dropdown')?.classList.add('hidden');
        document.getElementById('search-suggestions')?.classList.add('hidden');
        document.getElementById('user-dropdown-menu')?.classList.add('hidden');
        document.getElementById('notif-dropdown-menu')?.classList.add('hidden');
        document.getElementById('mobile-drawer')?.classList.add('hidden');
      }
    });

    // Theme toggle
    document.getElementById('theme-toggle-btn')?.addEventListener('click', toggleTheme);

    // Sliding Cart Drawer triggers
    document.getElementById('header-cart-link')?.addEventListener('click', () => SS.cart.openCartDrawer());
    document.getElementById('cart-drawer-close')?.addEventListener('click', () => SS.cart.closeCartDrawer());
    document.getElementById('cart-drawer')?.addEventListener('click', (e) => {
      if (e.target === e.currentTarget) SS.cart.closeCartDrawer();
    });

    // User & Notification dropdown toggles
    const userBtn = document.getElementById('header-user-btn');
    const userMenu = document.getElementById('user-dropdown-menu');
    const notifBtn = document.getElementById('header-notif-btn');
    const notifMenu = document.getElementById('notif-dropdown-menu');

    userBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      notifMenu?.classList.add('hidden');
      userMenu?.classList.toggle('hidden');
    });

    notifBtn?.addEventListener('click', (e) => {
      e.stopPropagation();
      userMenu?.classList.add('hidden');
      renderNotificationsDropdown();
      notifMenu?.classList.toggle('hidden');
    });

    document.addEventListener('click', (e) => {
      if (!userBtn?.contains(e.target) && !userMenu?.contains(e.target)) userMenu?.classList.add('hidden');
      if (!notifBtn?.contains(e.target) && !notifMenu?.contains(e.target)) notifMenu?.classList.add('hidden');
    });

    // Mobile drawer
    const drawer = document.getElementById('mobile-drawer');
    document.getElementById('mobile-menu-open')?.addEventListener('click', () => drawer?.classList.remove('hidden'));
    document.getElementById('mobile-menu-close')?.addEventListener('click', () => drawer?.classList.add('hidden'));
    drawer?.addEventListener('click', (e) => {
      if (e.target === drawer) drawer.classList.add('hidden');
    });
    drawer?.querySelectorAll('a').forEach((a) =>
      a.addEventListener('click', () => drawer.classList.add('hidden'))
    );

    // Back-to-Top button
    const topBtn = document.getElementById('back-to-top-btn');
    window.addEventListener('scroll', () => {
      if (!topBtn) return;
      const show = window.scrollY > 360;
      topBtn.classList.toggle('hidden', !show);
      const compareVisible = !document.getElementById('compare-floating-bar')?.classList.contains('hidden');
      topBtn.style.bottom = compareVisible ? '5.25rem' : '1.5rem';
    }, { passive: true });
    topBtn?.addEventListener('click', () => window.scrollTo({ top: 0, behavior: 'smooth' }));

    // Footer Newsletter form
    document.getElementById('footer-newsletter-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const input = document.getElementById('footer-newsletter-email');
      const email = (input?.value || '').trim().toLowerCase();
      if (!email) return;
      const p = SS.storage.getPreferences();
      p.newsletterEmails = p.newsletterEmails || [];
      if (!p.newsletterEmails.includes(email)) {
        p.newsletterEmails.push(email);
        SS.storage.savePreferences(p);
      }
      input.value = '';
      SS.utils.showToast(`Subscribed ${email} to ShopSphere drops!`, 'success');
    });

    // Footer Reset Demo Data button
    document.getElementById('footer-reset-demo')?.addEventListener('click', () => {
      SS.utils.openConfirmModal({
        title: 'Reset ShopSphere Demo Data?',
        message: 'Restores catalog products, orders, demo accounts, cart, and wishlist to defaults.',
        confirmLabel: 'Reset Demo Data',
        onConfirm: () => {
          SS.storage.resetDemoData();
          updateHeaderUser();
          updateHeaderBadges();
          SS.i18n?.applyStaticTranslations();
          SS.utils.showToast('Demo data reset successfully.', 'success');
          navigate('intro');
        },
      });
    });

    setupGlobalSearch();
    SS.chatbot?.init();
    window.addEventListener('hashchange', renderRoute);
    renderRoute();
  }

  SS.app = {
    init,
    navigate,
    refreshCurrentView,
    updateHeaderBadges,
    updateHeaderUser,
    applyTheme,
    toggleTheme,
  };

  document.addEventListener('DOMContentLoaded', init);
})((window.ShopSphere = window.ShopSphere || {}));
