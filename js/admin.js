/**
 * ShopSphere 2.0 — Advanced Admin Analytics Dashboard & Store Operations
 * Features collapsible dark navy sidebar, 9 operational sections, real LocalStorage
 * event analytics (demo_seed vs session), 5-chart Product Detail Analytics,
 * Inventory Intelligence, Customer Insights, Sales Reports, Promotions & CSV exports.
 */
(function (SS) {
  'use strict';

  const adminState = {
    sidebarCollapsed: false,
    mobileSidebarOpen: false,
    dateRange: 'all', // '7d' | '30d' | '90d' | 'all'
    topSearch: '',
    // Product Analytics
    paSearch: '',
    paCategory: 'All',
    paStockFilter: 'all', // 'all' | 'healthy' | 'low' | 'out'
    paSortBy: 'revenue', // 'revenue' | 'units' | 'views' | 'conversion' | 'wishlist'
    selectedProductId: null,
    // Product Management
    productSearch: '',
    productCategory: 'All',
    // Inventory Intelligence
    invFilter: 'all', // 'all' | 'low' | 'out' | 'fast'
    // Orders
    orderSearch: '',
    orderStatus: 'All',
    // Customers
    customerSearch: '',
    // Sales Reports
    reportPeriod: 'monthly', // 'daily' | 'weekly' | 'monthly'
  };

  const NAV_ITEMS = [
    {
      route: 'admin',
      label: 'Overview',
      icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z"/>',
    },
    {
      route: 'admin-product-analytics',
      label: 'Product Analytics',
      icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"/>',
    },
    {
      route: 'admin-products',
      label: 'Product Management',
      icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4"/>',
    },
    {
      route: 'admin-inventory',
      label: 'Inventory Management',
      icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4"/>',
    },
    {
      route: 'admin-orders',
      label: 'Order Management',
      icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"/>',
    },
    {
      route: 'admin-customers',
      label: 'Customer Analytics',
      icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0z"/>',
    },
    {
      route: 'admin-reports',
      label: 'Sales Reports',
      icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/>',
    },
    {
      route: 'admin-promotions',
      label: 'Promotions',
      icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z"/>',
    },
    {
      route: 'admin-settings',
      label: 'Settings',
      icon: '<path stroke-linecap="round" stroke-linejoin="round" d="M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z"/><path stroke-linecap="round" stroke-linejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"/>',
    },
  ];

  function getRangeLabel(range) {
    if (range === '7d') return 'Last 7 Days';
    if (range === '30d') return 'Last 30 Days';
    if (range === '90d') return 'Last 90 Days';
    return 'All Time';
  }

  function renderSidebarNavLinks(activeRoute, collapsed) {
    const { escapeHTML } = SS.utils;
    return NAV_ITEMS.map((item) => {
      const isActive = activeRoute === item.route;
      return `
        <button type="button" data-nav="${item.route}" title="${escapeHTML(item.label)}" class="w-full flex items-center ${collapsed ? 'justify-center px-2' : 'gap-3 px-3.5'} py-2.5 rounded-xl text-sm font-semibold transition-all ${
          isActive
            ? 'bg-blue-600 text-white shadow-md shadow-blue-900/40'
            : 'text-slate-300 hover:bg-slate-800/80 hover:text-white'
        }">
          <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" stroke-width="1.9" viewBox="0 0 24 24">${item.icon}</svg>
          <span class="${collapsed ? 'hidden' : 'truncate'}">${escapeHTML(item.label)}</span>
        </button>
      `;
    }).join('');
  }

  function renderAdminShell(activeRoute, pageTitle, subtitle, bodyHtml) {
    const { escapeHTML } = SS.utils;
    const collapsed = adminState.sidebarCollapsed;
    const currentUser = SS.auth?.getCurrentUser();
    const unreadNotifs = SS.storage.getNotifications().filter((n) => !n.read).length;
    const lowStockCount = SS.storage.getProducts().filter((p) => p.stock <= 5).length;
    const alertBadge = unreadNotifs + (lowStockCount > 0 ? 1 : 0);
    const isDark = document.documentElement.classList.contains('dark');

    return `
      <section class="w-full px-3 sm:px-6 lg:px-8 py-5 animate-view">
        <div class="flex flex-col lg:flex-row gap-5 items-start">
          <!-- Collapsible Dark Navy Desktop Sidebar -->
          <aside id="admin-desktop-sidebar" class="hidden lg:flex flex-col ${collapsed ? 'w-20' : 'w-64'} shrink-0 bg-[#0F172A] text-slate-100 rounded-2xl border border-slate-800 shadow-lg transition-all duration-300 sticky top-20 overflow-hidden">
            <div class="flex items-center ${collapsed ? 'justify-center px-2' : 'justify-between px-4'} py-4 border-b border-slate-800/90">
              ${
                collapsed
                  ? `<div class="w-9 h-9 rounded-xl bg-blue-600 text-white font-extrabold flex items-center justify-center text-sm">S2</div>`
                  : `<div class="flex items-center gap-2.5 min-w-0">
                      <div class="w-9 h-9 rounded-xl bg-blue-600 text-white font-extrabold flex items-center justify-center text-sm shrink-0">SS</div>
                      <div class="min-w-0">
                        <div class="text-sm font-extrabold tracking-tight truncate text-white">ShopSphere 2.0</div>
                        <div class="text-[11px] font-semibold text-blue-400">Admin Console</div>
                      </div>
                    </div>`
              }
              <button type="button" id="admin-sidebar-collapse" aria-label="Toggle sidebar" title="${collapsed ? 'Expand sidebar' : 'Collapse sidebar'}" class="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition ${collapsed ? 'mt-2' : ''}">
                <svg class="w-4 h-4 transition-transform ${collapsed ? 'rotate-180' : ''}" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M11 19l-7-7 7-7m8 14l-7-7 7-7"/></svg>
              </button>
            </div>

            <nav class="p-3 space-y-1.5 flex-1">
              ${renderSidebarNavLinks(activeRoute, collapsed)}
            </nav>

            <div class="p-3 border-t border-slate-800/90 space-y-2">
              <button type="button" data-nav="shop" title="View Storefront" class="w-full flex items-center ${collapsed ? 'justify-center px-2' : 'gap-2.5 px-3.5'} py-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-700 text-slate-200 text-xs font-bold transition">
                <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6"/></svg>
                <span class="${collapsed ? 'hidden' : ''}">Storefront ↗</span>
              </button>
              <button type="button" id="admin-reset-demo-side" title="Reset Demo Data" class="w-full flex items-center ${collapsed ? 'justify-center px-2' : 'gap-2.5 px-3.5'} py-2 rounded-xl text-rose-400 hover:bg-rose-950/60 text-xs font-bold transition">
                <svg class="w-4 h-4 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15"/></svg>
                <span class="${collapsed ? 'hidden' : ''}">Reset Demo Data</span>
              </button>
            </div>
          </aside>

          <!-- Mobile Slide-Out Sidebar Drawer -->
          <div id="admin-mobile-sidebar" class="${adminState.mobileSidebarOpen ? '' : 'hidden'} fixed inset-0 z-50 bg-slate-950/65 backdrop-blur-sm lg:hidden">
            <div class="w-72 max-w-[85vw] h-full bg-[#0F172A] text-slate-100 p-4 flex flex-col shadow-2xl">
              <div class="flex items-center justify-between pb-4 border-b border-slate-800">
                <div>
                  <div class="text-base font-extrabold text-white">ShopSphere 2.0</div>
                  <div class="text-xs text-blue-400 font-semibold">Admin Console</div>
                </div>
                <button type="button" id="admin-mobile-sidebar-close" class="p-2 rounded-lg text-slate-300 hover:bg-slate-800">✕</button>
              </div>
              <nav class="py-4 space-y-1.5 flex-1 overflow-y-auto">
                ${renderSidebarNavLinks(activeRoute, false)}
              </nav>
              <div class="pt-3 border-t border-slate-800 flex gap-2">
                <button type="button" data-nav="shop" class="flex-1 py-2 rounded-xl bg-slate-800 text-xs font-bold text-slate-200">Storefront ↗</button>
                <button type="button" id="admin-reset-demo-mob" class="px-3 py-2 rounded-xl bg-rose-950/70 text-xs font-bold text-rose-300">Reset</button>
              </div>
            </div>
          </div>

          <!-- Main Content Area -->
          <div class="flex-1 min-w-0 w-full space-y-5">
            <!-- Admin Top Bar -->
            <header class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 px-4 sm:px-6 py-4 shadow-sm flex flex-wrap items-center justify-between gap-4">
              <div class="flex items-center gap-3 min-w-0">
                <button type="button" id="admin-mobile-menu-btn" aria-label="Open admin menu" class="lg:hidden p-2 rounded-xl bg-slate-900 text-white hover:bg-blue-600 transition shrink-0">
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h16"/></svg>
                </button>
                <div class="min-w-0">
                  <div class="flex items-center gap-2">
                    <span class="inline-flex px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold">Admin 2.0</span>
                    <span class="text-xs text-slate-400 font-semibold hidden sm:inline">${escapeHTML(getRangeLabel(adminState.dateRange))}</span>
                  </div>
                  <h1 class="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white truncate mt-0.5">${escapeHTML(pageTitle)}</h1>
                  <p class="text-xs text-slate-500 dark:text-slate-400 truncate">${escapeHTML(subtitle)}</p>
                </div>
              </div>

              <div class="flex flex-wrap items-center gap-2.5 w-full xl:w-auto justify-end">
                <form id="admin-top-search-form" class="relative flex-1 sm:flex-initial">
                  <input id="admin-top-search" type="search" value="${escapeHTML(adminState.topSearch)}" placeholder="Search admin catalog or orders..." class="w-full sm:w-56 pl-9 pr-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm focus:outline-none focus:border-blue-600"/>
                  <svg class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><circle cx="11" cy="11" r="8"/><path d="M21 21l-4.35-4.35"/></svg>
                </form>

                <select id="admin-global-range" aria-label="Analytics date range" class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm font-bold text-slate-700 dark:text-slate-200">
                  <option value="7d" ${adminState.dateRange === '7d' ? 'selected' : ''}>Last 7 Days</option>
                  <option value="30d" ${adminState.dateRange === '30d' ? 'selected' : ''}>Last 30 Days</option>
                  <option value="90d" ${adminState.dateRange === '90d' ? 'selected' : ''}>Last 90 Days</option>
                  <option value="all" ${adminState.dateRange === 'all' ? 'selected' : ''}>All Time</option>
                </select>

                <button type="button" id="admin-top-notif-btn" aria-label="Admin notifications" class="relative p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition">
                  <svg class="w-4 h-4 text-slate-700 dark:text-slate-200" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/></svg>
                  ${alertBadge > 0 ? `<span class="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-600 text-white text-[10px] font-bold flex items-center justify-center">${alertBadge}</span>` : ''}
                </button>

                <button type="button" id="admin-top-theme-btn" aria-label="Toggle color theme" title="Toggle theme" class="p-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 transition text-xs font-bold">
                  ${isDark ? '☀️' : '🌙'}
                </button>

                <div class="hidden sm:flex items-center gap-2 pl-2 border-l border-slate-200 dark:border-slate-700">
                  <div class="w-8 h-8 rounded-full bg-[#0F172A] dark:bg-blue-600 text-white text-xs font-extrabold flex items-center justify-center">
                    ${escapeHTML((currentUser?.name || 'AD').split(' ').map((s) => s[0]).slice(0, 2).join('').toUpperCase())}
                  </div>
                  <div class="text-xs leading-tight">
                    <div class="font-bold text-slate-900 dark:text-white">${escapeHTML(currentUser?.name || 'Admin Demo')}</div>
                    <div class="text-[10px] text-slate-500">${currentUser?.role === 'admin' ? 'Administrator' : 'Store Inspector'}</div>
                  </div>
                </div>
              </div>
            </header>

            <!-- Active Section Content -->
            ${bodyHtml}
          </div>
        </div>
      </section>
    `;
  }

  function animateCounters(root) {
    if (!root) return;
    const els = root.querySelectorAll('[data-count-target]');
    const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const formatValue = (num, fmt) => {
      if (fmt === 'currency') return SS.utils.formatCurrency(Math.round(num));
      if (fmt === 'percent') return `${Number(num).toFixed(1)}%`;
      return Math.round(num).toLocaleString('en-IN');
    };

    els.forEach((el) => {
      const target = Number(el.dataset.countTarget);
      const fmt = el.dataset.countFormat || 'int';
      if (!Number.isFinite(target)) return;
      if (reduced || target === 0) {
        el.textContent = formatValue(target, fmt);
        return;
      }
      const duration = 420;
      const start = performance.now();
      const tick = (now) => {
        const progress = Math.min(1, (now - start) / duration);
        const eased = 1 - Math.pow(1 - progress, 3);
        el.textContent = formatValue(target * eased, fmt);
        if (progress < 1) requestAnimationFrame(tick);
        else el.textContent = formatValue(target, fmt);
      };
      requestAnimationFrame(tick);
    });
  }

  function bindAdminShellActions(container, rerenderFn) {
    document.getElementById('admin-sidebar-collapse')?.addEventListener('click', () => {
      adminState.sidebarCollapsed = !adminState.sidebarCollapsed;
      rerenderFn(container);
    });

    document.getElementById('admin-mobile-menu-btn')?.addEventListener('click', () => {
      adminState.mobileSidebarOpen = true;
      rerenderFn(container);
    });

    document.getElementById('admin-mobile-sidebar-close')?.addEventListener('click', () => {
      adminState.mobileSidebarOpen = false;
      rerenderFn(container);
    });

    document.getElementById('admin-mobile-sidebar')?.addEventListener('click', (e) => {
      if (e.target.id === 'admin-mobile-sidebar') {
        adminState.mobileSidebarOpen = false;
        rerenderFn(container);
      }
    });

    container.querySelectorAll('#admin-mobile-sidebar [data-nav]').forEach((btn) =>
      btn.addEventListener('click', () => {
        adminState.mobileSidebarOpen = false;
      })
    );

    document.getElementById('admin-global-range')?.addEventListener('change', (e) => {
      adminState.dateRange = e.target.value;
      rerenderFn(container);
    });

    document.getElementById('admin-top-theme-btn')?.addEventListener('click', () => {
      SS.app?.toggleTheme();
      rerenderFn(container);
    });

    document.getElementById('admin-top-search-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = (document.getElementById('admin-top-search')?.value || '').trim();
      adminState.topSearch = val;
      if (!val) return;
      if (val.toUpperCase().startsWith('SS-')) {
        adminState.orderSearch = val;
        SS.app.navigate('admin-orders');
      } else {
        adminState.paSearch = val;
        adminState.productSearch = val;
        SS.app.navigate('admin-product-analytics');
      }
    });

    document.getElementById('admin-top-notif-btn')?.addEventListener('click', () => {
      const notifs = SS.storage.getNotifications();
      const lowStock = SS.storage.getProducts().filter((p) => p.stock <= 5);
      const { escapeHTML, openModal, closeModal, formatDate } = SS.utils;
      openModal(`
        <div class="p-6">
          <div class="flex items-center justify-between mb-4">
            <h2 class="text-lg font-extrabold">Admin Alerts &amp; Activity</h2>
            <button type="button" id="an-close" class="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">✕</button>
          </div>
          ${
            lowStock.length > 0
              ? `<div class="mb-4 p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800 text-xs">
                  <div class="font-extrabold text-rose-700 dark:text-rose-300 mb-1">Inventory Alert (${lowStock.length} product(s) ≤ 5 units)</div>
                  <div class="text-rose-600 dark:text-rose-400">${lowStock.map((p) => `${escapeHTML(p.name)} (${p.stock})`).join(' • ')}</div>
                </div>`
              : ''
          }
          <div class="space-y-2 max-h-72 overflow-y-auto">
            ${
              notifs.length === 0
                ? '<p class="text-sm text-slate-500">No recent alerts.</p>'
                : notifs
                    .slice(0, 10)
                    .map(
                      (n) => `
                  <div class="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-100 dark:border-slate-700 text-xs">
                    <div class="font-bold text-slate-900 dark:text-white">${escapeHTML(n.title)}</div>
                    <div class="text-slate-600 dark:text-slate-300 mt-0.5">${escapeHTML(n.message)}</div>
                    <div class="text-[10px] text-slate-400 mt-1">${formatDate(n.createdAt, true)}</div>
                  </div>`
                    )
                    .join('')
            }
          </div>
        </div>
      `, 'max-w-lg');
      document.getElementById('an-close')?.addEventListener('click', closeModal);
    });

    const resetHandler = () => {
      SS.utils.openConfirmModal({
        title: 'Reset All Demo Data?',
        message: 'Restores catalog products, orders, demo users, cart, wishlist, and analytics seed baseline to initial defaults.',
        confirmLabel: 'Reset Demo Data',
        onConfirm: () => {
          SS.storage.resetDemoData();
          SS.app?.updateHeaderUser();
          SS.app?.updateHeaderBadges();
          SS.utils.showToast('Demo data restored to initial state.', 'success');
          rerenderFn(container);
        },
      });
    };

    document.getElementById('admin-reset-demo-side')?.addEventListener('click', resetHandler);
    document.getElementById('admin-reset-demo-mob')?.addEventListener('click', resetHandler);
    animateCounters(container);
    SS.i18n?.translatePageContent(container);
  }

  // ---- SVG CHART BUILDERS (Zero external dependencies) ----
  function buildSeriesChartSvg(series, opts = {}) {
    const {
      valueKey = 'value',
      labelKey = 'label',
      mode = 'bar', // 'bar' | 'line'
      prefix = '',
      suffix = '',
      color = '#2563EB',
      emptyText = 'No recorded events in selected range',
    } = opts;

    if (!Array.isArray(series) || series.length === 0) {
      return `<div class="h-44 flex items-center justify-center text-xs text-slate-400 text-center px-4">${SS.utils.escapeHTML(emptyText)}</div>`;
    }

    const values = series.map((d) => Number(d[valueKey]) || 0);
    const maxVal = Math.max(1, ...values);
    const width = 440;
    const height = 180;
    const padX = 28;
    const baseY = 148;
    const chartH = 112;
    const slotW = (width - padX * 2) / Math.max(1, series.length);
    const uid = SS.utils.generateId('g');

    const formatVal = (v) => {
      if (prefix === '₹' && v >= 1000) return `₹${(v / 1000).toFixed(1)}k`;
      return `${prefix}${Number.isInteger(v) ? v : v.toFixed(1)}${suffix}`;
    };

    if (mode === 'line') {
      const stepX = series.length > 1 ? (width - padX * 2) / (series.length - 1) : 0;
      const pts = series.map((d, i) => {
        const val = Number(d[valueKey]) || 0;
        const x = series.length === 1 ? width / 2 : Math.round(padX + i * stepX);
        const y = Math.round(baseY - (val / maxVal) * chartH);
        return { x, y, val, label: String(d[labelKey] || '') };
      });
      const poly = pts.map((p) => `${p.x},${p.y}`).join(' ');
      const area = `${pts[0].x},${baseY} ${poly} ${pts[pts.length - 1].x},${baseY}`;

      return `
        <svg viewBox="0 0 ${width} ${height}" class="w-full h-44 overflow-visible" role="img" aria-label="Trend line chart">
          <defs>
            <linearGradient id="${uid}" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="${color}" stop-opacity="0.28"/>
              <stop offset="100%" stop-color="${color}" stop-opacity="0.02"/>
            </linearGradient>
          </defs>
          <line x1="${padX}" y1="${baseY}" x2="${width - padX}" y2="${baseY}" stroke="#CBD5E1" stroke-dasharray="3 3" stroke-width="1"/>
          <polygon points="${area}" fill="url(#${uid})"/>
          <polyline fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" points="${poly}"/>
          ${pts
            .map(
              (p) => `
            <g>
              <circle cx="${p.x}" cy="${p.y}" r="4.5" fill="#FFFFFF" stroke="${color}" stroke-width="2.5">
                <title>${SS.utils.escapeHTML(p.label)}: ${SS.utils.escapeHTML(formatVal(p.val))}</title>
              </circle>
              <text x="${p.x}" y="${p.y - 9}" text-anchor="middle" fill="${color}" font-size="9.5" font-weight="700">${formatVal(p.val)}</text>
              <text x="${p.x}" y="169" text-anchor="middle" fill="#64748B" font-size="10" font-weight="600">${SS.utils.escapeHTML(p.label.slice(0, 8))}</text>
            </g>`
            )
            .join('')}
        </svg>
      `;
    }

    const barW = Math.min(36, Math.max(14, Math.floor(slotW * 0.56)));
    return `
      <svg viewBox="0 0 ${width} ${height}" class="w-full h-44 overflow-visible" role="img" aria-label="Bar chart">
        <defs>
          <linearGradient id="${uid}" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="${color}"/>
            <stop offset="100%" stop-color="#0F172A"/>
          </linearGradient>
        </defs>
        <line x1="${padX}" y1="${baseY}" x2="${width - padX}" y2="${baseY}" stroke="#CBD5E1" stroke-dasharray="3 3" stroke-width="1"/>
        ${series
          .map((d, i) => {
            const val = Number(d[valueKey]) || 0;
            const barH = Math.max(val > 0 ? 8 : 3, Math.round((val / maxVal) * chartH));
            const x = Math.round(padX + i * slotW + (slotW - barW) / 2);
            const y = baseY - barH;
            const lbl = String(d[labelKey] || '').slice(0, 8);
            return `
              <g>
                <rect x="${x}" y="${y}" width="${barW}" height="${barH}" rx="5" fill="url(#${uid})" class="chart-bar-rise">
                  <title>${SS.utils.escapeHTML(lbl)}: ${SS.utils.escapeHTML(formatVal(val))}</title>
                </rect>
                <text x="${x + barW / 2}" y="${y - 6}" text-anchor="middle" fill="${color}" font-size="9.5" font-weight="700">${formatVal(val)}</text>
                <text x="${x + barW / 2}" y="169" text-anchor="middle" fill="#64748B" font-size="10" font-weight="600">${SS.utils.escapeHTML(lbl)}</text>
              </g>`;
          })
          .join('')}
      </svg>
    `;
  }

  function buildOrderStatusDonutSvg(orders) {
    if (!orders || orders.length === 0) {
      return `<div class="h-44 flex items-center justify-center text-xs text-slate-400">No orders in selected range</div>`;
    }
    const counts = {};
    orders.forEach((o) => {
      counts[o.status] = (counts[o.status] || 0) + 1;
    });
    const colorMap = {
      Delivered: '#059669',
      Shipped: '#2563EB',
      'Out for Delivery': '#0284C7',
      Packed: '#D97706',
      'Order Confirmed': '#4F46E5',
      Cancelled: '#E11D48',
    };

    const total = orders.length;
    const radius = 52;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;

    const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    const slices = entries
      .map(([status, count]) => {
        const seg = (count / total) * circumference;
        const dash = `${seg} ${circumference - seg}`;
        const curOffset = offset;
        offset += seg;
        return `<circle cx="70" cy="70" r="${radius}" fill="transparent" stroke="${colorMap[status] || '#64748B'}" stroke-width="18" stroke-dasharray="${dash}" stroke-dashoffset="${-curOffset}" transform="rotate(-90 70 70)"/>`;
      })
      .join('');

    return `
      <div class="flex flex-col sm:flex-row items-center gap-6">
        <svg viewBox="0 0 140 140" class="w-36 h-36 shrink-0">
          <circle cx="70" cy="70" r="${radius}" fill="transparent" stroke="#E2E8F0" stroke-width="18"/>
          ${slices}
          <text x="70" y="67" text-anchor="middle" fill="#0F172A" font-size="18" font-weight="800" class="dark:fill-white">${total}</text>
          <text x="70" y="83" text-anchor="middle" fill="#64748B" font-size="10" font-weight="600">Orders</text>
        </svg>
        <div class="flex-1 w-full space-y-2">
          ${entries
            .map(([status, count]) => {
              const pct = Math.round((count / total) * 100);
              return `
                <div class="flex items-center justify-between text-xs">
                  <div class="flex items-center gap-2">
                    <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${colorMap[status] || '#64748B'}"></span>
                    <span class="font-semibold text-slate-700 dark:text-slate-200">${SS.utils.escapeHTML(status)}</span>
                  </div>
                  <span class="font-bold text-slate-500">${count} (${pct}%)</span>
                </div>`;
            })
            .join('')}
        </div>
      </div>
    `;
  }

  function buildCategoryDistributionHtml(orders) {
    const counts = {};
    const revByCat = {};
    orders
      .filter((o) => o.status !== 'Cancelled')
      .forEach((o) => {
        (o.items || []).forEach((it) => {
          counts[it.category] = (counts[it.category] || 0) + (Number(it.quantity) || 1);
          revByCat[it.category] = (revByCat[it.category] || 0) + (Number(it.price) || 0) * (Number(it.quantity) || 1);
        });
      });
    const entries = Object.entries(revByCat).sort((a, b) => b[1] - a[1]);
    const totalRev = Math.max(1, entries.reduce((s, [, r]) => s + r, 0));

    return entries.length === 0
      ? '<p class="text-sm text-slate-500">No category sales data in selected range.</p>'
      : `<div class="space-y-3">
          ${entries
            .map(([cat, rev]) => {
              const pct = Math.round((rev / totalRev) * 100);
              return `
                <div>
                  <div class="flex justify-between text-xs font-bold mb-1">
                    <span>${SS.utils.escapeHTML(cat)} (${counts[cat] || 0} units)</span>
                    <span class="text-slate-600 dark:text-slate-300">${SS.utils.formatCurrency(rev)} (${pct}%)</span>
                  </div>
                  <div class="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                    <div class="h-full bg-indigo-600 rounded-full transition-all duration-500" style="width:${pct}%"></div>
                  </div>
                </div>`;
            })
            .join('')}
        </div>`;
  }

  function aggregateRevenueBuckets(orders, period = 'monthly') {
    const completed = orders.filter((o) => o.status !== 'Cancelled');
    const map = {};
    completed.forEach((o) => {
      const dt = new Date(o.createdAt);
      if (Number.isNaN(dt.getTime())) return;
      let key;
      let label;
      if (period === 'daily') {
        key = dt.toISOString().slice(0, 10);
        label = dt.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
      } else if (period === 'weekly') {
        const d = new Date(dt);
        d.setDate(d.getDate() - d.getDay());
        key = d.toISOString().slice(0, 10);
        label = 'Wk ' + d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' });
      } else {
        key = dt.toISOString().slice(0, 7);
        label = dt.toLocaleDateString('en-IN', { month: 'short', year: '2-digit' });
      }
      if (!map[key]) map[key] = { key, label, value: 0, orders: 0 };
      map[key].value += Number(o.total) || 0;
      map[key].orders += 1;
    });
    return Object.values(map).sort((a, b) => a.key.localeCompare(b.key)).slice(-8);
  }

  // ---- 1. OVERVIEW DASHBOARD ----
  function renderOverview(container) {
    const metrics = SS.analytics.getOverviewMetrics(adminState.dateRange);
    const orders = SS.analytics.getOrdersInRange(adminState.dateRange);
    const table = SS.analytics.getProductAnalyticsTable(adminState.dateRange);
    const summary = SS.analytics.getPerformanceSummary(table);
    const lowStock = SS.storage.getProducts().filter((p) => p.stock > 0 && p.stock <= 5);
    const outStock = SS.storage.getProducts().filter((p) => p.stock === 0);
    const revSeries = aggregateRevenueBuckets(orders, 'monthly');
    const { escapeHTML, formatCurrency, formatDate, safeImageSrc, getImgFallbackAttr } = SS.utils;

    const kpiCards = [
      { label: 'Total Revenue', raw: metrics.totalRevenue, fmt: 'currency', sub: `${metrics.completedOrdersCount} active/completed orders`, accent: 'text-emerald-600' },
      { label: 'Total Orders', raw: metrics.totalOrders, fmt: 'int', sub: `${metrics.cancelledOrdersCount} cancelled`, accent: 'text-blue-600' },
      { label: 'Average Order Value', raw: metrics.avgOrderValue, fmt: 'currency', sub: 'Excludes cancelled orders', accent: 'text-indigo-600' },
      { label: 'Total Products', raw: metrics.totalProducts, fmt: 'int', sub: `${metrics.totalViews} views in range`, accent: 'text-slate-900 dark:text-white' },
      { label: 'Total Customers', raw: metrics.totalCustomers, fmt: 'int', sub: 'Registered customer profiles', accent: 'text-blue-600' },
      { label: 'Units Sold', raw: metrics.unitsSold, fmt: 'int', sub: 'Across non-cancelled orders', accent: 'text-emerald-600' },
      { label: 'Low Stock Products', raw: metrics.lowStockCount, fmt: 'int', sub: 'Stock ≤ 5 units', accent: 'text-amber-600' },
      { label: 'Out-of-Stock Products', raw: metrics.outOfStockCount, fmt: 'int', sub: 'Needs urgent restock', accent: 'text-rose-600' },
    ];

    const body = `
      <!-- Event Integrity Notice (Demo Baseline vs Live Session) -->
      <div class="rounded-2xl bg-gradient-to-r from-[#0F172A] via-[#1E293B] to-[#312E81] text-white p-4 sm:p-5 flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div>
          <div class="text-xs font-bold uppercase tracking-wider text-blue-300">Live LocalStorage Event Telemetry</div>
          <p class="text-xs sm:text-sm text-slate-200 mt-0.5">
            Metrics below combine <strong>${metrics.sources.demoSeedCount} historical demo baseline events</strong> with <strong>${metrics.sources.sessionCount} live session interactions</strong> recorded from real clicks, cart additions, wishlists, and orders.
          </p>
        </div>
        <button type="button" data-nav="admin-product-analytics" class="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold shadow transition shrink-0">
          Open Product Analytics →
        </button>
      </div>

      <!-- 8 KPI Cards -->
      <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        ${kpiCards
          .map(
            (k) => `
          <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm hover:shadow-md transition">
            <div class="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">${escapeHTML(k.label)}</div>
            <div class="text-2xl sm:text-3xl font-extrabold mt-2 ${k.accent}" data-count-target="${k.raw}" data-count-format="${k.fmt}">${k.fmt === 'currency' ? formatCurrency(k.raw) : k.raw}</div>
            <div class="text-xs text-slate-500 mt-1">${escapeHTML(k.sub)}</div>
          </div>`
          )
          .join('')}
      </div>

      <!-- Revenue & Order Status Charts -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div class="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
          <div class="flex items-center justify-between mb-4">
            <div>
              <h2 class="text-base font-extrabold">Revenue Performance</h2>
              <p class="text-xs text-slate-500">Completed &amp; active order value over time</p>
            </div>
            <button type="button" data-nav="admin-reports" class="text-xs font-bold text-blue-600 hover:underline">Full Sales Reports →</button>
          </div>
          ${buildSeriesChartSvg(revSeries, { valueKey: 'value', labelKey: 'label', mode: 'bar', prefix: '₹', color: '#2563EB' })}
        </div>

        <div class="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
          <div class="flex items-center justify-between mb-4">
            <div>
              <h2 class="text-base font-extrabold">Order Fulfillment Breakdown</h2>
              <p class="text-xs text-slate-500">Live status mix across ${orders.length} order(s)</p>
            </div>
          </div>
          ${buildOrderStatusDonutSvg(orders)}
        </div>
      </div>

      <!-- Category Revenue + Top Performers -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div class="lg:col-span-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
          <h2 class="text-base font-extrabold mb-4">Category Revenue Distribution</h2>
          ${buildCategoryDistributionHtml(orders)}
        </div>

        <div class="lg:col-span-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
          <div class="flex items-center justify-between mb-4">
            <h2 class="text-base font-extrabold">Top Revenue Products</h2>
            <button type="button" data-nav="admin-product-analytics" class="text-xs font-bold text-blue-600 hover:underline">All ${table.length} Products →</button>
          </div>
          <div class="space-y-3">
            ${[...table]
              .sort((a, b) => b.revenue - a.revenue)
              .slice(0, 4)
              .map(
                (row) => `
              <div class="flex items-center justify-between gap-3 p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/50">
                <div class="flex items-center gap-3 min-w-0">
                  <img src="${escapeHTML(safeImageSrc(row.product.images[0]))}" alt="${escapeHTML(row.product.name)}" ${getImgFallbackAttr()} class="w-10 h-10 rounded-lg object-contain bg-white p-1 shrink-0"/>
                  <div class="min-w-0">
                    <button type="button" data-open-prod-detail="${escapeHTML(row.product.id)}" class="text-xs sm:text-sm font-bold text-left hover:text-blue-600 truncate block">${escapeHTML(row.product.name)}</button>
                    <div class="text-[11px] text-slate-500">${row.unitsSold} sold • ${row.views} views • ${row.conversionRate}% conv</div>
                  </div>
                </div>
                <span class="font-extrabold text-sm text-emerald-600 shrink-0">${formatCurrency(row.revenue)}</span>
              </div>`
              )
              .join('')}
          </div>
        </div>
      </div>

      <!-- Recent Orders & Low-Stock Watchlist -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div class="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
          <div class="flex items-center justify-between mb-4">
            <h2 class="text-base font-extrabold">Recent Orders</h2>
            <button type="button" data-nav="admin-orders" class="text-xs font-bold text-blue-600 hover:underline">Manage Orders →</button>
          </div>
          ${
            orders.length === 0
              ? '<p class="text-sm text-slate-400">No orders in selected range.</p>'
              : `<div class="divide-y divide-slate-100 dark:divide-slate-800">
                  ${orders
                    .slice(0, 5)
                    .map(
                      (o) => `
                    <div class="py-3 flex flex-wrap items-center justify-between gap-3 text-xs sm:text-sm">
                      <div>
                        <div class="font-bold">${escapeHTML(o.id)} <span class="text-slate-400 font-normal">• ${escapeHTML(o.customerName)}</span></div>
                        <div class="text-xs text-slate-500">${formatDate(o.createdAt, true)}</div>
                      </div>
                      <div class="flex items-center gap-3">
                        <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold ${SS.orders.getStatusBadgeClass(o.status)}">${escapeHTML(o.status)}</span>
                        <span class="font-extrabold">${formatCurrency(o.total)}</span>
                      </div>
                    </div>`
                    )
                    .join('')}
                </div>`
          }
        </div>

        <div class="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
          <div class="flex items-center justify-between mb-4">
            <h2 class="text-base font-extrabold text-rose-600 dark:text-rose-400">Inventory Risk (${lowStock.length + outStock.length})</h2>
            <button type="button" data-nav="admin-inventory" class="text-xs font-bold text-blue-600 hover:underline">Inventory Console →</button>
          </div>
          ${
            lowStock.length + outStock.length === 0
              ? '<p class="text-sm text-emerald-600 font-semibold">All catalog items have healthy stock levels.</p>'
              : `<div class="space-y-2.5 max-h-64 overflow-y-auto">
                  ${[...outStock, ...lowStock]
                    .map(
                      (p) => `
                    <div class="p-3 rounded-xl ${p.stock === 0 ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900' : 'bg-amber-50/70 dark:bg-amber-950/20 border-amber-200 dark:border-amber-900'} border flex items-center justify-between gap-3">
                      <div class="min-w-0">
                        <div class="font-bold text-xs sm:text-sm truncate">${escapeHTML(p.name)}</div>
                        <div class="text-[11px] text-slate-500">${escapeHTML(p.category)} • ${formatCurrency(p.price)}</div>
                      </div>
                      <span class="px-2.5 py-1 rounded-full ${p.stock === 0 ? 'bg-rose-600' : 'bg-amber-600'} text-white text-xs font-bold shrink-0">${p.stock === 0 ? 'Out of stock' : `${p.stock} left`}</span>
                    </div>`
                    )
                    .join('')}
                </div>`
          }
        </div>
      </div>

      ${
        summary.highestConversion
          ? `<div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm flex flex-wrap items-center justify-between gap-4">
              <div class="text-xs sm:text-sm">
                <span class="font-bold text-indigo-600">Conversion Spotlight:</span>
                <strong>${escapeHTML(summary.highestConversion.product.name)}</strong> converts at <strong>${summary.highestConversion.conversionRate}%</strong> (${summary.highestConversion.unitsSold} units from ${summary.highestConversion.views} views).
              </div>
              <button type="button" data-open-prod-detail="${escapeHTML(summary.highestConversion.product.id)}" class="px-4 py-2 rounded-xl bg-slate-900 dark:bg-blue-600 text-white text-xs font-bold hover:bg-blue-600 transition">Inspect 5-Chart Analytics</button>
            </div>`
          : ''
      }
    `;

    container.innerHTML = renderAdminShell('admin', 'Store Overview & Analytics', 'Real-time store revenue, fulfillment & inventory telemetry', body);
    bindAdminShellActions(container, renderOverview);

    container.querySelectorAll('[data-open-prod-detail]').forEach((btn) =>
      btn.addEventListener('click', () => {
        adminState.selectedProductId = btn.dataset.openProdDetail;
        SS.app.navigate(`admin-product-analytics?id=${encodeURIComponent(btn.dataset.openProdDetail)}`);
      })
    );
  }

  // ---- 2. INDIVIDUAL PRODUCT ANALYTICS + PRODUCT DETAIL ANALYTICS (5 CHARTS) ----
  function renderProductDetailCardHtml(detail) {
    if (!detail) return '';
    const { product, timeline } = detail;
    const { escapeHTML, formatCurrency, safeImageSrc, getImgFallbackAttr } = SS.utils;

    return `
      <div id="product-detail-analytics-panel" class="bg-white dark:bg-slate-900 rounded-2xl border-2 border-indigo-500/40 dark:border-indigo-500/50 p-6 shadow-md space-y-6">
        <div class="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
          <div class="flex items-center gap-4">
            <img src="${escapeHTML(safeImageSrc(product.images[0]))}" alt="${escapeHTML(product.name)}" ${getImgFallbackAttr()} class="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-slate-50 dark:bg-slate-800 object-contain p-2 border border-slate-200 dark:border-slate-700"/>
            <div>
              <div class="flex flex-wrap items-center gap-2">
                <span class="px-2.5 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 text-[11px] font-bold">Product Detail Analytics</span>
                <span class="text-xs font-semibold text-slate-500">${escapeHTML(product.brand)} • ${escapeHTML(product.category)}</span>
              </div>
              <h2 class="text-xl sm:text-2xl font-extrabold text-slate-900 dark:text-white mt-1">${escapeHTML(product.name)}</h2>
              <div class="text-xs text-slate-500 mt-0.5">SKU ID: <strong>${escapeHTML(product.id)}</strong> • Performance Status: <strong class="text-blue-600">${escapeHTML(detail.status)}</strong></div>
            </div>
          </div>
          <div class="flex gap-2">
            <a href="#product?id=${encodeURIComponent(product.id)}" class="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition">View Product Page ↗</a>
            <button type="button" id="close-prod-detail-panel" class="px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-slate-800 text-white text-xs font-bold hover:bg-rose-600 transition">Close Details</button>
          </div>
        </div>

        <!-- 11 Numerical Product KPIs (Item 1 is details above, Item 12 is timeline charts below) -->
        <div class="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70">
            <div class="text-[11px] font-bold text-slate-500 uppercase">Total Views</div>
            <div class="text-xl font-extrabold text-slate-900 dark:text-white mt-1">${detail.views}</div>
          </div>
          <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70">
            <div class="text-[11px] font-bold text-slate-500 uppercase">Units Sold</div>
            <div class="text-xl font-extrabold text-emerald-600 mt-1">${detail.unitsSold}</div>
          </div>
          <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70">
            <div class="text-[11px] font-bold text-slate-500 uppercase">Revenue Generated</div>
            <div class="text-xl font-extrabold text-blue-600 mt-1">${formatCurrency(detail.revenue)}</div>
          </div>
          <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70">
            <div class="text-[11px] font-bold text-slate-500 uppercase">Avg Selling Price</div>
            <div class="text-xl font-extrabold text-slate-900 dark:text-white mt-1">${formatCurrency(detail.avgSellingPrice)}</div>
          </div>
          <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70">
            <div class="text-[11px] font-bold text-slate-500 uppercase">Add-to-Cart</div>
            <div class="text-xl font-extrabold text-indigo-600 mt-1">${detail.addToCartCount}</div>
          </div>
          <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70">
            <div class="text-[11px] font-bold text-slate-500 uppercase">Wishlist Adds</div>
            <div class="text-xl font-extrabold text-rose-600 mt-1">${detail.wishlistCount}</div>
          </div>
          <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70">
            <div class="text-[11px] font-bold text-slate-500 uppercase">Conversion Rate</div>
            <div class="text-xl font-extrabold text-emerald-600 mt-1">${detail.conversionRate}%</div>
          </div>
          <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70">
            <div class="text-[11px] font-bold text-slate-500 uppercase">Current Stock</div>
            <div class="text-xl font-extrabold ${detail.stock <= 5 ? 'text-rose-600' : 'text-slate-900 dark:text-white'} mt-1">${detail.stock}</div>
          </div>
          <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70">
            <div class="text-[11px] font-bold text-slate-500 uppercase">Avg Rating</div>
            <div class="text-xl font-extrabold text-amber-500 mt-1">${detail.rating} ★</div>
          </div>
          <div class="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70">
            <div class="text-[11px] font-bold text-slate-500 uppercase">Customer Reviews</div>
            <div class="text-xl font-extrabold text-slate-900 dark:text-white mt-1">${detail.reviewsCount}</div>
          </div>
        </div>

        <!-- 5 Dedicated Trend Charts -->
        <div class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          <div class="p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
            <h3 class="text-xs font-extrabold uppercase text-slate-500 mb-2">1. Product Views Over Time</h3>
            ${buildSeriesChartSvg(timeline, { valueKey: 'views', labelKey: 'label', mode: 'line', color: '#2563EB' })}
          </div>
          <div class="p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
            <h3 class="text-xs font-extrabold uppercase text-slate-500 mb-2">2. Sales Units Over Time</h3>
            ${buildSeriesChartSvg(timeline, { valueKey: 'sales', labelKey: 'label', mode: 'bar', color: '#059669' })}
          </div>
          <div class="p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
            <h3 class="text-xs font-extrabold uppercase text-slate-500 mb-2">3. Revenue Over Time</h3>
            ${buildSeriesChartSvg(timeline, { valueKey: 'revenue', labelKey: 'label', mode: 'bar', prefix: '₹', color: '#4F46E5' })}
          </div>
          <div class="p-4 rounded-2xl border border-slate-200 dark:border-slate-800">
            <h3 class="text-xs font-extrabold uppercase text-slate-500 mb-2">4. Add-to-Cart Activity</h3>
            ${buildSeriesChartSvg(timeline, { valueKey: 'addToCart', labelKey: 'label', mode: 'bar', color: '#0284C7' })}
          </div>
          <div class="p-4 rounded-2xl border border-slate-200 dark:border-slate-800 md:col-span-2 xl:col-span-2">
            <h3 class="text-xs font-extrabold uppercase text-slate-500 mb-2">5. Conversion Rate Trends (%)</h3>
            ${buildSeriesChartSvg(timeline, { valueKey: 'conversionRate', labelKey: 'label', mode: 'line', suffix: '%', color: '#D97706' })}
          </div>
        </div>
      </div>
    `;
  }

  function renderProductAnalytics(container, params = {}) {
    if (params && params.id) {
      adminState.selectedProductId = params.id;
    }

    const categories = SS.storage.getCategories();
    const table = SS.analytics.getProductAnalyticsTable(adminState.dateRange);
    const summary = SS.analytics.getPerformanceSummary(table);
    const { escapeHTML, formatCurrency, safeImageSrc, getImgFallbackAttr } = SS.utils;
    const q = adminState.paSearch.trim().toLowerCase();

    let filtered = table.filter((row) => {
      const p = row.product;
      if (adminState.paCategory !== 'All' && p.category !== adminState.paCategory) return false;
      if (adminState.paStockFilter === 'healthy' && p.stock <= 5) return false;
      if (adminState.paStockFilter === 'low' && (p.stock === 0 || p.stock > 5)) return false;
      if (adminState.paStockFilter === 'out' && p.stock !== 0) return false;
      if (q) {
        return p.name.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
      }
      return true;
    });

    const sortMap = {
      revenue: (a, b) => b.revenue - a.revenue,
      units: (a, b) => b.unitsSold - a.unitsSold,
      views: (a, b) => b.views - a.views,
      conversion: (a, b) => b.conversionRate - a.conversionRate,
      wishlist: (a, b) => b.wishlistCount - a.wishlistCount,
    };
    filtered = filtered.sort(sortMap[adminState.paSortBy] || sortMap.revenue);

    const detail = adminState.selectedProductId
      ? SS.analytics.getProductDetailAnalytics(adminState.selectedProductId, adminState.dateRange)
      : null;

    const statusBadgeClass = (st) => {
      if (st === 'Top Performer') return 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300';
      if (st === 'Low Stock') return 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300';
      if (st === 'Out of Stock') return 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300';
      if (st === 'Needs Attention') return 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300';
      return 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300';
    };

    const body = `
      ${detail ? renderProductDetailCardHtml(detail) : ''}

      <!-- Performance Summary Showcase -->
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
        ${[
          { title: 'Best-Selling', row: summary.bestSelling, metric: summary.bestSelling ? `${summary.bestSelling.unitsSold} units` : '—', color: 'text-emerald-600' },
          { title: 'Highest Revenue', row: summary.highestRevenue, metric: summary.highestRevenue ? formatCurrency(summary.highestRevenue.revenue) : '—', color: 'text-blue-600' },
          { title: 'Most Viewed', row: summary.mostViewed, metric: summary.mostViewed ? `${summary.mostViewed.views} views` : '—', color: 'text-indigo-600' },
          { title: 'Most Wishlisted', row: summary.mostWishlisted, metric: summary.mostWishlisted ? `${summary.mostWishlisted.wishlistCount} saves` : '—', color: 'text-rose-600' },
          { title: 'Top Conversion', row: summary.highestConversion, metric: summary.highestConversion ? `${summary.highestConversion.conversionRate}%` : '—', color: 'text-emerald-600' },
          {
            title: 'Underperforming',
            row: summary.underperforming[0] || null,
            metric: summary.underperforming.length > 0 ? `${summary.underperforming.length} item(s)` : '0 items',
            color: 'text-amber-600',
          },
        ]
          .map(
            (card) => `
          <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm">
            <div class="text-[11px] font-bold uppercase text-slate-400">${escapeHTML(card.title)}</div>
            <div class="text-sm font-extrabold mt-1 truncate text-slate-900 dark:text-white">${card.row ? escapeHTML(card.row.product.name) : 'None in range'}</div>
            <div class="text-xs font-bold mt-1 ${card.color}">${escapeHTML(card.metric)}</div>
          </div>`
          )
          .join('')}
      </div>

      <!-- Product Analytics Table -->
      <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm">
        <div class="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div class="flex flex-wrap items-center gap-2.5 flex-1">
            <input id="pa-search" type="search" value="${escapeHTML(adminState.paSearch)}" placeholder="Search product, brand, category..." class="w-full sm:w-64 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm"/>
            <select id="pa-category" class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm font-semibold">
              <option value="All">All Categories</option>
              ${categories.map((c) => `<option value="${escapeHTML(c.name)}" ${adminState.paCategory === c.name ? 'selected' : ''}>${escapeHTML(c.name)}</option>`).join('')}
            </select>
            <select id="pa-stock-filter" class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm font-semibold">
              <option value="all" ${adminState.paStockFilter === 'all' ? 'selected' : ''}>All Stock</option>
              <option value="healthy" ${adminState.paStockFilter === 'healthy' ? 'selected' : ''}>Healthy (&gt;5)</option>
              <option value="low" ${adminState.paStockFilter === 'low' ? 'selected' : ''}>Low Stock (1–5)</option>
              <option value="out" ${adminState.paStockFilter === 'out' ? 'selected' : ''}>Out of Stock (0)</option>
            </select>
            <select id="pa-sort" class="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs sm:text-sm font-semibold">
              <option value="revenue" ${adminState.paSortBy === 'revenue' ? 'selected' : ''}>Sort: Revenue</option>
              <option value="units" ${adminState.paSortBy === 'units' ? 'selected' : ''}>Sort: Units Sold</option>
              <option value="views" ${adminState.paSortBy === 'views' ? 'selected' : ''}>Sort: Views</option>
              <option value="conversion" ${adminState.paSortBy === 'conversion' ? 'selected' : ''}>Sort: Conversion Rate</option>
              <option value="wishlist" ${adminState.paSortBy === 'wishlist' ? 'selected' : ''}>Sort: Wishlist Count</option>
            </select>
          </div>
          <button type="button" id="pa-export-csv" class="px-4 py-2 rounded-xl bg-slate-900 dark:bg-blue-600 hover:bg-blue-600 text-white text-xs font-bold transition flex items-center gap-2 shrink-0">
            Export CSV (${filtered.length})
          </button>
        </div>

        <p class="text-xs text-slate-500 mb-3">Click any product row to open its full 5-chart Detail Analytics dashboard. Conversion Rate = (Units Sold / Product Views) × 100.</p>

        <div class="overflow-x-auto">
          <table class="w-full min-w-[1100px] text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr class="border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase text-slate-500">
                <th class="py-3 pr-3">Image</th>
                <th class="py-3 px-2">Product Name</th>
                <th class="py-3 px-2">Category</th>
                <th class="py-3 px-2">Price</th>
                <th class="py-3 px-2 text-right">Views</th>
                <th class="py-3 px-2 text-right">Units Sold</th>
                <th class="py-3 px-2 text-right">Revenue</th>
                <th class="py-3 px-2 text-right">Wishlist</th>
                <th class="py-3 px-2 text-right">Cart Adds</th>
                <th class="py-3 px-2 text-right">Conv. Rate</th>
                <th class="py-3 px-2 text-right">Stock</th>
                <th class="py-3 px-2 text-right">Rating</th>
                <th class="py-3 pl-2 text-right">Status</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              ${filtered
                .map(
                  (r) => `
                <tr data-pa-row="${escapeHTML(r.product.id)}" class="cursor-pointer hover:bg-blue-50/50 dark:hover:bg-slate-800/70 transition ${adminState.selectedProductId === r.product.id ? 'bg-indigo-50/70 dark:bg-indigo-950/30' : ''}">
                  <td class="py-3 pr-3">
                    <img src="${escapeHTML(safeImageSrc(r.product.images[0]))}" alt="${escapeHTML(r.product.name)}" ${getImgFallbackAttr()} class="w-10 h-10 rounded-lg object-contain bg-slate-50 dark:bg-slate-800 p-1"/>
                  </td>
                  <td class="py-3 px-2">
                    <div class="font-bold text-slate-900 dark:text-white">${escapeHTML(r.product.name)}</div>
                    <div class="text-[11px] text-slate-500">${escapeHTML(r.product.brand)}</div>
                  </td>
                  <td class="py-3 px-2 text-slate-600 dark:text-slate-300">${escapeHTML(r.product.category)}</td>
                  <td class="py-3 px-2 font-semibold">${formatCurrency(r.sellingPrice)}</td>
                  <td class="py-3 px-2 text-right font-semibold">${r.views}</td>
                  <td class="py-3 px-2 text-right font-bold text-emerald-600">${r.unitsSold}</td>
                  <td class="py-3 px-2 text-right font-extrabold">${formatCurrency(r.revenue)}</td>
                  <td class="py-3 px-2 text-right font-semibold">${r.wishlistCount}</td>
                  <td class="py-3 px-2 text-right font-semibold">${r.addToCartCount}</td>
                  <td class="py-3 px-2 text-right font-bold text-blue-600">${r.conversionRate}%</td>
                  <td class="py-3 px-2 text-right font-bold ${r.stock <= 5 ? 'text-rose-600' : ''}">${r.stock}</td>
                  <td class="py-3 px-2 text-right font-semibold">${r.rating} ★</td>
                  <td class="py-3 pl-2 text-right">
                    <span class="inline-flex px-2.5 py-0.5 rounded-full text-[11px] font-bold ${statusBadgeClass(r.status)}">${escapeHTML(r.status)}</span>
                  </td>
                </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.innerHTML = renderAdminShell(
      'admin-product-analytics',
      'Individual Product Analytics',
      'Per-SKU conversion funnel, engagement counts & 5-chart drilldown',
      body
    );
    bindAdminShellActions(container, (c) => renderProductAnalytics(c, {}));

    document.getElementById('close-prod-detail-panel')?.addEventListener('click', () => {
      adminState.selectedProductId = null;
      renderProductAnalytics(container, {});
    });
    document.getElementById('pa-search')?.addEventListener('input', (e) => {
      adminState.paSearch = e.target.value;
      renderProductAnalytics(container, {});
    });
    document.getElementById('pa-category')?.addEventListener('change', (e) => {
      adminState.paCategory = e.target.value;
      renderProductAnalytics(container, {});
    });
    document.getElementById('pa-stock-filter')?.addEventListener('change', (e) => {
      adminState.paStockFilter = e.target.value;
      renderProductAnalytics(container, {});
    });
    document.getElementById('pa-sort')?.addEventListener('change', (e) => {
      adminState.paSortBy = e.target.value;
      renderProductAnalytics(container, {});
    });

    container.querySelectorAll('[data-pa-row]').forEach((rowEl) =>
      rowEl.addEventListener('click', () => {
        adminState.selectedProductId = rowEl.dataset.paRow;
        renderProductAnalytics(container, {});
        window.scrollTo({ top: 0, behavior: 'smooth' });
      })
    );

    document.getElementById('pa-export-csv')?.addEventListener('click', () => {
      const rows = [
        ['Product ID', 'Product Name', 'Brand', 'Category', 'Price (INR)', 'Views', 'Units Sold', 'Revenue (INR)', 'Wishlist Adds', 'Add-to-Cart', 'Conversion Rate (%)', 'Stock', 'Avg Rating', 'Status'],
        ...filtered.map((r) => [
          r.product.id,
          r.product.name,
          r.product.brand,
          r.product.category,
          r.sellingPrice,
          r.views,
          r.unitsSold,
          r.revenue,
          r.wishlistCount,
          r.addToCartCount,
          r.conversionRate,
          r.stock,
          r.rating,
          r.status,
        ]),
      ];
      SS.utils.exportToCsv(`shopsphere-product-analytics-${adminState.dateRange}-${new Date().toISOString().slice(0, 10)}.csv`, rows);
    });
  }

  // ---- ALERT HELPERS FOR PRODUCT UPDATES ----
  function triggerWatchAndStockAlerts(oldProduct, nextProduct) {
    if (!oldProduct || !nextProduct) return;
    if (nextProduct.price < oldProduct.price) {
      const watch = SS.storage.getPriceWatchlist();
      const watched = watch.find((w) => w.productId === nextProduct.id);
      if (watched) {
        SS.storage.addNotification(
          'Price Drop Alert!',
          `"${nextProduct.name}" dropped from ${SS.utils.formatCurrency(oldProduct.price)} to ${SS.utils.formatCurrency(nextProduct.price)}!`,
          'success'
        );
      }
    }
    if (oldProduct.stock <= 0 && nextProduct.stock > 0) {
      const alerts = SS.storage.getStockAlerts();
      const matching = alerts.filter((a) => a.productId === nextProduct.id);
      if (matching.length > 0) {
        SS.storage.addNotification(
          'Back in Stock!',
          `"${nextProduct.name}" is now back in stock (${nextProduct.stock} units available).`,
          'success'
        );
        SS.storage.saveStockAlerts(alerts.filter((a) => a.productId !== nextProduct.id));
      }
    }
    SS.app?.updateHeaderBadges();
  }

  function openProductFormModal(existing = null) {
    const categories = SS.storage.getCategories();
    const { escapeHTML, openModal, closeModal, safeImageSrc, getImgFallbackAttr } = SS.utils;
    const defaultImg = existing?.images?.[0] || 'assets/images/products/aether-pro-anc-headphones-1-front.jpg';

    openModal(`
      <div class="p-6 sm:p-8">
        <div class="flex items-center justify-between mb-5">
          <h2 class="text-xl font-extrabold">${existing ? 'Edit Product' : 'Add New Product'}</h2>
          <button type="button" id="ap-close" class="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">✕</button>
        </div>
        <form id="ap-form" class="space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Product Name *</label>
              <input id="ap-name" type="text" required minlength="2" value="${escapeHTML(existing?.name || '')}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"/>
            </div>
            <div>
              <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Brand *</label>
              <input id="ap-brand" type="text" required minlength="2" value="${escapeHTML(existing?.brand || '')}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"/>
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Category *</label>
              <select id="ap-category" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                ${categories.map((c) => `<option value="${escapeHTML(c.name)}" ${existing?.category === c.name ? 'selected' : ''}>${escapeHTML(c.name)}</option>`).join('')}
              </select>
            </div>
            <div>
              <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Image Path or Upload *</label>
              <div class="flex gap-2 items-center">
                <img id="ap-img-preview" src="${escapeHTML(safeImageSrc(defaultImg))}" alt="Preview" ${getImgFallbackAttr()} class="w-10 h-10 rounded-lg object-contain bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 shrink-0"/>
                <input id="ap-image" type="text" required value="${escapeHTML(defaultImg)}" class="flex-1 min-w-0 px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs"/>
                <label class="px-3 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0">
                  Upload
                  <input id="ap-file-upload" type="file" accept="image/*" class="hidden"/>
                </label>
              </div>
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Selling Price (₹) *</label>
              <input id="ap-price" type="number" min="1" required value="${existing?.price || 1999}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"/>
            </div>
            <div>
              <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Original MRP (₹) *</label>
              <input id="ap-orig" type="number" min="1" required value="${existing?.originalPrice || 2499}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"/>
            </div>
            <div>
              <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Stock *</label>
              <input id="ap-stock" type="number" min="0" required value="${existing?.stock ?? 15}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"/>
            </div>
          </div>
          <div>
            <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Description *</label>
            <textarea id="ap-desc" rows="3" required minlength="10" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">${escapeHTML(existing?.description || '')}</textarea>
          </div>
          <div class="flex flex-wrap gap-4 text-sm">
            <label class="inline-flex items-center gap-2"><input id="ap-trending" type="checkbox" ${existing?.isTrending ? 'checked' : ''} class="accent-blue-600"/><span>Trending</span></label>
            <label class="inline-flex items-center gap-2"><input id="ap-bestseller" type="checkbox" ${existing?.isBestSeller ? 'checked' : ''} class="accent-blue-600"/><span>Best Seller</span></label>
            <label class="inline-flex items-center gap-2"><input id="ap-new" type="checkbox" ${existing?.isNewArrival ?? true ? 'checked' : ''} class="accent-blue-600"/><span>New Arrival</span></label>
          </div>
          <div class="pt-3 flex justify-end gap-3">
            <button type="button" id="ap-cancel" class="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold">Cancel</button>
            <button type="submit" class="px-6 py-2.5 rounded-xl bg-slate-900 dark:bg-blue-600 hover:bg-blue-600 text-white text-sm font-bold transition">${existing ? 'Save Product Changes' : 'Create Product'}</button>
          </div>
        </form>
      </div>
    `, 'max-w-2xl');

    const imgInput = document.getElementById('ap-image');
    const preview = document.getElementById('ap-img-preview');
    imgInput?.addEventListener('input', () => {
      if (preview) preview.src = safeImageSrc(imgInput.value);
    });
    document.getElementById('ap-file-upload')?.addEventListener('change', (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (file.size > 1500000) {
        SS.utils.showToast('Please choose an image under 1.5MB for LocalStorage.', 'warning');
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          imgInput.value = reader.result;
          if (preview) preview.src = reader.result;
        }
      };
      reader.readAsDataURL(file);
    });

    document.getElementById('ap-close')?.addEventListener('click', closeModal);
    document.getElementById('ap-cancel')?.addEventListener('click', closeModal);
    document.getElementById('ap-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('ap-name').value.trim();
      const brand = document.getElementById('ap-brand').value.trim();
      const price = Math.max(1, Number(document.getElementById('ap-price').value));
      const originalPrice = Math.max(price, Number(document.getElementById('ap-orig').value));
      const stock = Math.max(0, parseInt(document.getElementById('ap-stock').value, 10) || 0);
      const imgUrl = document.getElementById('ap-image').value.trim() || SS.utils.FALLBACK_IMAGE;

      if (name.length < 2 || brand.length < 2) {
        SS.utils.showToast('Please provide a valid product name and brand.', 'error');
        return;
      }

      const products = SS.storage.getProducts();
      if (existing) {
        const idx = products.findIndex((p) => p.id === existing.id);
        if (idx !== -1) {
          const oldProd = products[idx];
          const updated = {
            ...oldProd,
            name,
            brand,
            category: document.getElementById('ap-category').value,
            price,
            originalPrice,
            stock,
            description: document.getElementById('ap-desc').value.trim(),
            images: [imgUrl, ...(oldProd.images?.slice(1) || [imgUrl, imgUrl])],
            isTrending: document.getElementById('ap-trending').checked,
            isBestSeller: document.getElementById('ap-bestseller').checked,
            isNewArrival: document.getElementById('ap-new').checked,
          };
          products[idx] = updated;
          SS.storage.saveProducts(products);
          triggerWatchAndStockAlerts(oldProd, updated);
        }
        SS.utils.showToast('Product updated.', 'success');
      } else {
        products.unshift({
          id: SS.utils.generateId('p'),
          name,
          brand,
          category: document.getElementById('ap-category').value,
          price,
          originalPrice,
          stock,
          rating: 4.8,
          reviewsCount: 1,
          soldCount: 0,
          isTrending: document.getElementById('ap-trending').checked,
          isBestSeller: document.getElementById('ap-bestseller').checked,
          isNewArrival: document.getElementById('ap-new').checked,
          createdAt: new Date().toISOString(),
          images: [imgUrl, imgUrl, imgUrl],
          imageAlts: [name, `${name} alternate view`, `${name} detail view`],
          description: document.getElementById('ap-desc').value.trim(),
          specs: { Warranty: '1 Year Official Warranty', Origin: 'ShopSphere Curated' },
          reviews: [],
        });
        SS.storage.saveProducts(products);
        SS.utils.showToast('New product added to catalog.', 'success');
      }

      closeModal();
      SS.app?.refreshCurrentView();
    });
  }

  function openCategoryManagerModal() {
    const categories = SS.storage.getCategories();
    const { escapeHTML, openModal, closeModal } = SS.utils;

    openModal(`
      <div class="p-6">
        <div class="flex items-center justify-between mb-4">
          <h2 class="text-lg font-extrabold">Manage Product Categories</h2>
          <button type="button" id="cm-close" class="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">✕</button>
        </div>
        <form id="cm-add-form" class="flex gap-2 mb-5">
          <input id="cm-new-name" type="text" required minlength="2" placeholder="New category name..." class="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"/>
          <button type="submit" class="px-4 py-2 rounded-xl bg-blue-600 text-white text-sm font-bold">Add</button>
        </form>
        <div class="space-y-2 max-h-64 overflow-y-auto">
          ${categories
            .map(
              (c) => `
            <div class="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60">
              <span class="font-bold text-sm">${escapeHTML(c.name)}</span>
              <button type="button" data-cm-del="${escapeHTML(c.id)}" class="text-xs font-bold text-rose-600 hover:underline">Delete</button>
            </div>`
            )
            .join('')}
        </div>
      </div>
    `, 'max-w-md');

    document.getElementById('cm-close')?.addEventListener('click', closeModal);
    document.getElementById('cm-add-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('cm-new-name').value.trim();
      if (!name) return;
      const list = SS.storage.getCategories();
      if (list.some((c) => c.name.toLowerCase() === name.toLowerCase())) {
        SS.utils.showToast('Category already exists.', 'warning');
        return;
      }
      list.push({
        id: SS.utils.generateId('cat'),
        name,
        icon: 'sparkles',
        tagline: 'Custom category',
        color: 'from-slate-800 to-blue-600',
      });
      SS.storage.saveCategories(list);
      SS.utils.showToast(`Category "${name}" added.`, 'success');
      openCategoryManagerModal();
    });

    document.querySelectorAll('[data-cm-del]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const list = SS.storage.getCategories().filter((c) => c.id !== btn.dataset.cmDel);
        SS.storage.saveCategories(list);
        SS.utils.showToast('Category removed.', 'info');
        openCategoryManagerModal();
      })
    );
  }

  // ---- 3. PRODUCT MANAGEMENT ----
  function renderAdminProducts(container) {
    const products = SS.storage.getProducts();
    const categories = SS.storage.getCategories();
    const { escapeHTML, formatCurrency, safeImageSrc, getImgFallbackAttr } = SS.utils;
    const q = adminState.productSearch.trim().toLowerCase();

    const filtered = products.filter((p) => {
      if (adminState.productCategory !== 'All' && p.category !== adminState.productCategory) return false;
      if (q) {
        return p.name.toLowerCase().includes(q) || p.brand.toLowerCase().includes(q) || p.category.toLowerCase().includes(q);
      }
      return true;
    });

    const body = `
      <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm">
        <div class="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div class="flex flex-wrap items-center gap-3 flex-1">
            <input id="admin-prod-search" type="search" value="${escapeHTML(adminState.productSearch)}" placeholder="Search products by name, brand, category..." class="w-full sm:w-72 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"/>
            <select id="admin-prod-cat" class="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-semibold">
              <option value="All">All Categories</option>
              ${categories.map((c) => `<option value="${escapeHTML(c.name)}" ${adminState.productCategory === c.name ? 'selected' : ''}>${escapeHTML(c.name)}</option>`).join('')}
            </select>
          </div>
          <div class="flex flex-wrap gap-3">
            <button type="button" id="admin-manage-cats" class="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition">Manage Categories</button>
            <button type="button" id="admin-add-prod" class="px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-blue-600 hover:bg-blue-600 text-white text-sm font-bold shadow transition">+ Add Product</button>
          </div>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full min-w-[780px] text-left text-sm border-collapse">
            <thead>
              <tr class="border-b border-slate-200 dark:border-slate-800 text-xs uppercase text-slate-500">
                <th class="py-3 pr-4">Product</th>
                <th class="py-3 px-3">Category</th>
                <th class="py-3 px-3">Price (₹)</th>
                <th class="py-3 px-3">Stock</th>
                <th class="py-3 px-3">Sold</th>
                <th class="py-3 pl-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              ${filtered
                .map(
                  (p) => `
                <tr>
                  <td class="py-3 pr-4">
                    <div class="flex items-center gap-3">
                      <img src="${escapeHTML(safeImageSrc(p.images[0]))}" alt="${escapeHTML(p.name)}" ${getImgFallbackAttr()} class="w-11 h-11 rounded-xl bg-slate-50 dark:bg-slate-800 object-contain p-1"/>
                      <div>
                        <div class="font-bold text-slate-900 dark:text-white">${escapeHTML(p.name)}</div>
                        <div class="text-xs text-slate-500">${escapeHTML(p.brand)}</div>
                      </div>
                    </div>
                  </td>
                  <td class="py-3 px-3 font-medium">${escapeHTML(p.category)}</td>
                  <td class="py-3 px-3">
                    <input type="number" min="1" data-quick-price="${escapeHTML(p.id)}" value="${p.price}" aria-label="Price for ${escapeHTML(p.name)}" class="w-24 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold text-xs"/>
                  </td>
                  <td class="py-3 px-3">
                    <input type="number" min="0" data-quick-stock="${escapeHTML(p.id)}" value="${p.stock}" aria-label="Stock for ${escapeHTML(p.name)}" class="w-20 px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 font-bold text-xs ${p.stock <= 5 ? 'text-rose-600' : ''}"/>
                  </td>
                  <td class="py-3 px-3 text-slate-500 font-semibold">${p.soldCount || 0}</td>
                  <td class="py-3 pl-3 text-right space-x-1.5">
                    <button type="button" data-prod-stats="${escapeHTML(p.id)}" class="px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold hover:border-indigo-500 transition">Stats</button>
                    <button type="button" data-edit-prod="${escapeHTML(p.id)}" class="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-bold hover:bg-blue-600 hover:text-white transition">Edit</button>
                    <button type="button" data-del-prod="${escapeHTML(p.id)}" class="px-3 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 text-xs font-bold hover:bg-rose-600 hover:text-white transition">Delete</button>
                  </td>
                </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.innerHTML = renderAdminShell('admin-products', 'Product & Catalog Management', `Manage all ${products.length} catalog SKUs, pricing, stock & categories`, body);
    bindAdminShellActions(container, renderAdminProducts);

    document.getElementById('admin-prod-search')?.addEventListener('input', (e) => {
      adminState.productSearch = e.target.value;
      renderAdminProducts(container);
    });
    document.getElementById('admin-prod-cat')?.addEventListener('change', (e) => {
      adminState.productCategory = e.target.value;
      renderAdminProducts(container);
    });
    document.getElementById('admin-add-prod')?.addEventListener('click', () => openProductFormModal(null));
    document.getElementById('admin-manage-cats')?.addEventListener('click', openCategoryManagerModal);

    container.querySelectorAll('[data-prod-stats]').forEach((btn) =>
      btn.addEventListener('click', () => {
        adminState.selectedProductId = btn.dataset.prodStats;
        SS.app.navigate(`admin-product-analytics?id=${encodeURIComponent(btn.dataset.prodStats)}`);
      })
    );

    container.querySelectorAll('[data-edit-prod]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const p = SS.storage.getProducts().find((x) => x.id === btn.dataset.editProd);
        if (p) openProductFormModal(p);
      })
    );

    container.querySelectorAll('[data-del-prod]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const pid = btn.dataset.delProd;
        const p = SS.storage.getProducts().find((x) => x.id === pid);
        SS.utils.openConfirmModal({
          title: 'Delete Product?',
          message: `Permanently delete "${p?.name || pid}" from the catalog?`,
          confirmLabel: 'Delete Product',
          onConfirm: () => {
            SS.storage.saveProducts(SS.storage.getProducts().filter((x) => x.id !== pid));
            SS.utils.showToast('Product deleted.', 'info');
            renderAdminProducts(container);
          },
        });
      })
    );

    container.querySelectorAll('[data-quick-price]').forEach((input) =>
      input.addEventListener('change', () => {
        const val = Math.max(1, Number(input.value) || 1);
        const list = SS.storage.getProducts();
        const oldProd = list.find((p) => p.id === input.dataset.quickPrice);
        const updatedList = list.map((p) => (p.id === input.dataset.quickPrice ? { ...p, price: val } : p));
        SS.storage.saveProducts(updatedList);
        if (oldProd) triggerWatchAndStockAlerts(oldProd, { ...oldProd, price: val });
        SS.utils.showToast(`Updated price to ${formatCurrency(val)}.`, 'success');
      })
    );

    container.querySelectorAll('[data-quick-stock]').forEach((input) =>
      input.addEventListener('change', () => {
        const val = Math.max(0, parseInt(input.value, 10) || 0);
        const list = SS.storage.getProducts();
        const oldProd = list.find((p) => p.id === input.dataset.quickStock);
        const updatedList = list.map((p) => (p.id === input.dataset.quickStock ? { ...p, stock: val } : p));
        SS.storage.saveProducts(updatedList);
        if (oldProd) triggerWatchAndStockAlerts(oldProd, { ...oldProd, stock: val });
        SS.utils.showToast(`Updated stock to ${val}.`, 'success');
      })
    );
  }

  // ---- 4. INVENTORY INTELLIGENCE ----
  function renderInventoryIntelligence(container) {
    const inv = SS.analytics.getInventoryIntelligence(adminState.dateRange);
    const { escapeHTML, safeImageSrc, getImgFallbackAttr } = SS.utils;

    const healthyCount = inv.filter((i) => !i.isLowStock && !i.isOutOfStock).length;
    const lowCount = inv.filter((i) => i.isLowStock).length;
    const outCount = inv.filter((i) => i.isOutOfStock).length;
    const totalUnits = inv.reduce((s, i) => s + i.stock, 0);

    const filtered = inv.filter((i) => {
      if (adminState.invFilter === 'low') return i.isLowStock;
      if (adminState.invFilter === 'out') return i.isOutOfStock;
      if (adminState.invFilter === 'fast') return i.velocityLabel === 'Fast-Moving';
      return true;
    });

    const body = `
      <div class="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <div class="text-xs font-bold uppercase text-slate-400">Healthy Stock SKUs</div>
          <div class="text-2xl font-extrabold text-emerald-600 mt-1" data-count-target="${healthyCount}">${healthyCount}</div>
        </div>
        <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <div class="text-xs font-bold uppercase text-slate-400">Low Stock (&le;5)</div>
          <div class="text-2xl font-extrabold text-amber-600 mt-1" data-count-target="${lowCount}">${lowCount}</div>
        </div>
        <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <div class="text-xs font-bold uppercase text-slate-400">Out of Stock</div>
          <div class="text-2xl font-extrabold text-rose-600 mt-1" data-count-target="${outCount}">${outCount}</div>
        </div>
        <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <div class="text-xs font-bold uppercase text-slate-400">Total Inventory Units</div>
          <div class="text-2xl font-extrabold text-blue-600 mt-1" data-count-target="${totalUnits}">${totalUnits}</div>
        </div>
      </div>

      <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm">
        <div class="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div class="flex flex-wrap gap-2">
            ${[
              ['all', `All SKUs (${inv.length})`],
              ['low', `Low Stock (${lowCount})`],
              ['out', `Out of Stock (${outCount})`],
              ['fast', 'Fast-Moving'],
            ]
              .map(
                ([k, lbl]) => `
              <button type="button" data-inv-filter="${k}" class="px-3.5 py-2 rounded-xl text-xs font-bold transition ${adminState.invFilter === k ? 'bg-slate-900 dark:bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'}">${lbl}</button>`
              )
              .join('')}
          </div>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full min-w-[820px] text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr class="border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase text-slate-500">
                <th class="py-3 pr-3">Product</th>
                <th class="py-3 px-2">Current Stock</th>
                <th class="py-3 px-2 w-40">Health Bar</th>
                <th class="py-3 px-2">Status</th>
                <th class="py-3 px-2">Sales Velocity</th>
                <th class="py-3 px-2 text-right">Suggested Restock</th>
                <th class="py-3 pl-2 text-right">Quick Restock</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              ${filtered
                .map((i) => {
                  const pct = Math.min(100, Math.round((i.stock / 35) * 100));
                  const barColor = i.isOutOfStock ? 'bg-rose-600' : i.isLowStock ? 'bg-amber-500' : 'bg-emerald-500';
                  return `
                    <tr>
                      <td class="py-3 pr-3">
                        <div class="flex items-center gap-3">
                          <img src="${escapeHTML(safeImageSrc(i.product.images[0]))}" alt="${escapeHTML(i.product.name)}" ${getImgFallbackAttr()} class="w-10 h-10 rounded-lg object-contain bg-slate-50 dark:bg-slate-800 p-1"/>
                          <div>
                            <div class="font-bold text-slate-900 dark:text-white">${escapeHTML(i.product.name)}</div>
                            <div class="text-[11px] text-slate-500">${escapeHTML(i.product.category)}</div>
                          </div>
                        </div>
                      </td>
                      <td class="py-3 px-2 font-extrabold">${i.stock} units</td>
                      <td class="py-3 px-2">
                        <div class="h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                          <div class="h-full ${barColor} rounded-full" style="width:${pct}%"></div>
                        </div>
                      </td>
                      <td class="py-3 px-2">
                        <span class="px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                          i.isOutOfStock
                            ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300'
                            : i.isLowStock
                              ? 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300'
                              : 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                        }">${escapeHTML(i.stockStatus)}</span>
                      </td>
                      <td class="py-3 px-2">
                        <span class="font-bold text-xs ${i.velocityLabel === 'Fast-Moving' ? 'text-blue-600' : 'text-slate-600 dark:text-slate-300'}">${escapeHTML(i.velocityLabel)}</span>
                        <div class="text-[11px] text-slate-400">${i.unitsSold} range • ${i.historicalSold} lifetime</div>
                      </td>
                      <td class="py-3 px-2 text-right font-bold text-indigo-600">${i.suggestedRestock > 0 ? `+${i.suggestedRestock} units` : 'Optimal'}</td>
                      <td class="py-3 pl-2 text-right">
                        <button type="button" data-quick-restock="${escapeHTML(i.product.id)}" data-restock-qty="${i.suggestedRestock > 0 ? i.suggestedRestock : 10}" class="px-3 py-1.5 rounded-lg bg-slate-900 dark:bg-blue-600 hover:bg-blue-600 text-white text-xs font-bold transition">
                          + Add ${i.suggestedRestock > 0 ? i.suggestedRestock : 10} Units
                        </button>
                      </td>
                    </tr>`;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.innerHTML = renderAdminShell('admin-inventory', 'Inventory Intelligence', 'Stock health monitoring, demand velocity & automated restock prompts', body);
    bindAdminShellActions(container, renderInventoryIntelligence);

    container.querySelectorAll('[data-inv-filter]').forEach((btn) =>
      btn.addEventListener('click', () => {
        adminState.invFilter = btn.dataset.invFilter;
        renderInventoryIntelligence(container);
      })
    );

    container.querySelectorAll('[data-quick-restock]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const pid = btn.dataset.quickRestock;
        const addQty = Math.max(1, parseInt(btn.dataset.restockQty, 10) || 10);
        const list = SS.storage.getProducts();
        const prod = list.find((p) => p.id === pid);
        if (!prod) return;
        SS.utils.openConfirmModal({
          title: 'Confirm Inventory Restock',
          message: `Add +${addQty} units to "${prod.name}" (current stock: ${prod.stock})?`,
          confirmLabel: `Restock +${addQty}`,
          onConfirm: () => {
            const updatedList = list.map((p) => (p.id === pid ? { ...p, stock: p.stock + addQty } : p));
            SS.storage.saveProducts(updatedList);
            triggerWatchAndStockAlerts(prod, { ...prod, stock: prod.stock + addQty });
            SS.utils.showToast(`Restocked "${prod.name}" (+${addQty} units).`, 'success');
            renderInventoryIntelligence(container);
          },
        });
      })
    );
  }

  // ---- 5. ORDER MANAGEMENT ----
  function renderAdminOrders(container) {
    const ordersInRange = SS.analytics.getOrdersInRange(adminState.dateRange);
    const totalRevenue = Math.max(
      1,
      ordersInRange.filter((o) => o.status !== 'Cancelled').reduce((s, o) => s + (o.total || 0), 0)
    );
    const { escapeHTML, formatCurrency, formatDate } = SS.utils;
    const q = adminState.orderSearch.trim().toLowerCase();

    const filtered = ordersInRange.filter((o) => {
      if (adminState.orderStatus !== 'All' && o.status !== adminState.orderStatus) return false;
      if (q) {
        return (
          o.id.toLowerCase().includes(q) ||
          (o.customerName || '').toLowerCase().includes(q) ||
          (o.customerEmail || '').toLowerCase().includes(q)
        );
      }
      return true;
    });

    const body = `
      <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm">
        <div class="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div class="flex flex-wrap items-center gap-3">
            <input id="admin-ord-search" type="search" value="${escapeHTML(adminState.orderSearch)}" placeholder="Search by Order ID or customer..." class="w-full sm:w-72 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"/>
            <select id="admin-ord-status" class="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-semibold">
              <option value="All">All Statuses</option>
              ${SS.orders.ALL_ORDER_STATUSES.map((st) => `<option value="${st}" ${adminState.orderStatus === st ? 'selected' : ''}>${st}</option>`).join('')}
            </select>
          </div>
          <button type="button" id="admin-export-csv" class="px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-blue-600 hover:bg-blue-600 text-white text-xs font-bold transition flex items-center gap-2">
            Export Orders CSV (${filtered.length})
          </button>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full min-w-[920px] text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr class="border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase text-slate-500">
                <th class="py-3 pr-3">Order ID</th>
                <th class="py-3 px-2">Customer</th>
                <th class="py-3 px-2">Items Breakdown</th>
                <th class="py-3 px-2">Date</th>
                <th class="py-3 px-2">Amount (Rev Share)</th>
                <th class="py-3 px-2">Status</th>
                <th class="py-3 pl-2 text-right">Actions</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              ${filtered
                .map((o) => {
                  const revShare = o.status === 'Cancelled' ? 0 : (((o.total || 0) / totalRevenue) * 100).toFixed(1);
                  const itemsSummary = (o.items || []).map((it) => `${it.quantity}× ${it.name}`).join(', ');
                  return `
                    <tr>
                      <td class="py-3 pr-3 font-extrabold">${escapeHTML(o.id)}</td>
                      <td class="py-3 px-2">
                        <div class="font-semibold">${escapeHTML(o.customerName)}</div>
                        <div class="text-xs text-slate-500">${escapeHTML(o.customerEmail)}</div>
                      </td>
                      <td class="py-3 px-2 max-w-[230px]">
                        <div class="text-xs text-slate-600 dark:text-slate-300 truncate" title="${escapeHTML(itemsSummary)}">${escapeHTML(itemsSummary || '—')}</div>
                      </td>
                      <td class="py-3 px-2 text-slate-500">${formatDate(o.createdAt)}</td>
                      <td class="py-3 px-2">
                        <div class="font-bold">${formatCurrency(o.total)}</div>
                        <div class="text-[11px] text-slate-400">${o.status === 'Cancelled' ? 'Excluded' : `${revShare}% share`}</div>
                      </td>
                      <td class="py-3 px-2">
                        <select data-admin-ord-status="${escapeHTML(o.id)}" class="px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-xs font-bold">
                          ${SS.orders.ALL_ORDER_STATUSES.map((st) => `<option value="${st}" ${o.status === st ? 'selected' : ''}>${st}</option>`).join('')}
                        </select>
                      </td>
                      <td class="py-3 pl-2 text-right space-x-1.5">
                        <button type="button" data-admin-ord-inv="${escapeHTML(o.id)}" class="px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition">Invoice</button>
                        <button type="button" data-admin-ord-view="${escapeHTML(o.id)}" class="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-bold hover:bg-blue-600 hover:text-white transition">View</button>
                      </td>
                    </tr>`;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.innerHTML = renderAdminShell('admin-orders', 'Order Management', 'Track customer purchases, item breakdown, fulfillment & CSV exports', body);
    bindAdminShellActions(container, renderAdminOrders);

    document.getElementById('admin-ord-search')?.addEventListener('input', (e) => {
      adminState.orderSearch = e.target.value;
      renderAdminOrders(container);
    });
    document.getElementById('admin-ord-status')?.addEventListener('change', (e) => {
      adminState.orderStatus = e.target.value;
      renderAdminOrders(container);
    });
    document.getElementById('admin-export-csv')?.addEventListener('click', () => {
      const rows = [
        ['Order ID', 'Customer Name', 'Customer Email', 'Date', 'Items Count', 'Payment Method', 'Subtotal (INR)', 'Discount (INR)', 'Delivery Fee (INR)', 'Total (INR)', 'Status'],
        ...filtered.map((o) => [
          o.id,
          o.customerName,
          o.customerEmail,
          o.createdAt,
          (o.items || []).reduce((s, it) => s + it.quantity, 0),
          o.paymentMethod,
          o.subtotal,
          o.discount || 0,
          o.deliveryFee || 0,
          o.total,
          o.status,
        ]),
      ];
      SS.utils.exportToCsv(`shopsphere-orders-${new Date().toISOString().slice(0, 10)}.csv`, rows);
    });
    container.querySelectorAll('[data-admin-ord-status]').forEach((sel) =>
      sel.addEventListener('change', () => {
        SS.orders.updateOrderStatus(sel.dataset.adminOrdStatus, sel.value);
        SS.utils.showToast(`Order ${sel.dataset.adminOrdStatus} set to "${sel.value}".`, 'success');
        renderAdminOrders(container);
      })
    );
    container.querySelectorAll('[data-admin-ord-view]').forEach((btn) =>
      btn.addEventListener('click', () => SS.orders.openOrderDetailsModal(btn.dataset.adminOrdView))
    );
    container.querySelectorAll('[data-admin-ord-inv]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const ord = ordersInRange.find((o) => o.id === btn.dataset.adminOrdInv);
        if (ord) SS.utils.openInvoiceModal(ord);
      })
    );
  }

  // ---- 6. CUSTOMER ANALYTICS ----
  function renderAdminCustomers(container) {
    const ca = SS.analytics.getCustomerAnalytics(adminState.dateRange);
    const allOrders = SS.storage.getOrders();
    const { escapeHTML, formatCurrency, formatDate, openModal, closeModal } = SS.utils;
    const q = adminState.customerSearch.trim().toLowerCase();

    const filtered = ca.customerRows.filter(
      (r) => !q || r.user.name.toLowerCase().includes(q) || r.user.email.toLowerCase().includes(q)
    );
    const totalCatUnits = Math.max(1, ca.topCategories.reduce((s, [, qty]) => s + qty, 0));

    const body = `
      <!-- Customer Analytics KPIs -->
      <div class="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <div class="text-xs font-bold uppercase text-slate-400">Total Customers</div>
          <div class="text-2xl font-extrabold mt-1" data-count-target="${ca.totalCustomers}">${ca.totalCustomers}</div>
        </div>
        <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <div class="text-xs font-bold uppercase text-slate-400">New Customers</div>
          <div class="text-2xl font-extrabold text-blue-600 mt-1" data-count-target="${ca.newCustomers}">${ca.newCustomers}</div>
        </div>
        <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <div class="text-xs font-bold uppercase text-slate-400">Returning (2+ Orders)</div>
          <div class="text-2xl font-extrabold text-emerald-600 mt-1" data-count-target="${ca.returningCustomers}">${ca.returningCustomers}</div>
        </div>
        <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm">
          <div class="text-xs font-bold uppercase text-slate-400">Customer Spend</div>
          <div class="text-2xl font-extrabold text-indigo-600 mt-1" data-count-target="${ca.totalSpending}" data-count-format="currency">${formatCurrency(ca.totalSpending)}</div>
        </div>
        <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm col-span-2 lg:col-span-1">
          <div class="text-xs font-bold uppercase text-slate-400">Avg Customer Order</div>
          <div class="text-2xl font-extrabold mt-1" data-count-target="${ca.avgCustomerOrderValue}" data-count-format="currency">${formatCurrency(ca.avgCustomerOrderValue)}</div>
        </div>
      </div>

      <!-- Most Purchased Categories & Recent Activity -->
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div class="lg:col-span-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
          <h2 class="text-base font-extrabold mb-4">Most Purchased Categories</h2>
          ${
            ca.topCategories.length === 0
              ? '<p class="text-sm text-slate-400">No category purchases recorded in range.</p>'
              : `<div class="space-y-3">
                  ${ca.topCategories
                    .map(([cat, qty]) => {
                      const pct = Math.round((qty / totalCatUnits) * 100);
                      return `
                        <div>
                          <div class="flex justify-between text-xs font-bold mb-1">
                            <span>${escapeHTML(cat)}</span>
                            <span>${qty} units (${pct}%)</span>
                          </div>
                          <div class="h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                            <div class="h-full bg-blue-600 rounded-full" style="width:${pct}%"></div>
                          </div>
                        </div>`;
                    })
                    .join('')}
                </div>`
          }
        </div>
        <div class="lg:col-span-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
          <h2 class="text-base font-extrabold mb-4">Recent Customer Activity</h2>
          <div class="space-y-2.5">
            ${[...ca.customerRows]
              .sort((a, b) => new Date(b.lastOrderAt) - new Date(a.lastOrderAt))
              .slice(0, 5)
              .map(
                (r) => `
              <div class="flex items-center justify-between p-3 rounded-xl bg-slate-50 dark:bg-slate-800/50 text-xs">
                <div>
                  <span class="font-bold text-slate-900 dark:text-white">${escapeHTML(r.user.name)}</span>
                  <span class="text-slate-500"> • ${r.lifetimeOrders} lifetime orders</span>
                </div>
                <span class="font-semibold text-slate-500">${formatDate(r.lastOrderAt)}</span>
              </div>`
              )
              .join('')}
          </div>
        </div>
      </div>

      <!-- Customer Directory Table -->
      <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm">
        <div class="flex flex-wrap items-center justify-between gap-4 mb-5">
          <input id="admin-cust-search" type="search" value="${escapeHTML(adminState.customerSearch)}" placeholder="Search customers by name or email..." class="w-full sm:w-80 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"/>
          <span class="text-xs font-bold text-slate-500">${filtered.length} customer(s)</span>
        </div>

        <div class="overflow-x-auto">
          <table class="w-full min-w-[780px] text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr class="border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase text-slate-500">
                <th class="py-3 pr-3">Customer</th>
                <th class="py-3 px-2">Joined</th>
                <th class="py-3 px-2">Loyalty</th>
                <th class="py-3 px-2">Orders (Range)</th>
                <th class="py-3 px-2">Avg Order Value</th>
                <th class="py-3 px-2">Total Spent</th>
                <th class="py-3 pl-2 text-right">Details</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              ${filtered
                .map(
                  (r) => `
                <tr>
                  <td class="py-3 pr-3">
                    <div class="font-bold text-slate-900 dark:text-white">${escapeHTML(r.user.name)}</div>
                    <div class="text-xs text-slate-500">${escapeHTML(r.user.email)}</div>
                  </td>
                  <td class="py-3 px-2 text-slate-500">${formatDate(r.user.joinedAt)}</td>
                  <td class="py-3 px-2 font-semibold text-blue-600">${r.user.loyaltyPoints || 0} pts</td>
                  <td class="py-3 px-2 font-bold">${r.ordersCount}</td>
                  <td class="py-3 px-2 font-semibold">${formatCurrency(r.avgOrderValue)}</td>
                  <td class="py-3 px-2 font-extrabold">${formatCurrency(r.totalSpending)}</td>
                  <td class="py-3 pl-2 text-right">
                    <button type="button" data-cust-view="${escapeHTML(r.user.id)}" class="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-bold hover:bg-blue-600 hover:text-white transition">View</button>
                  </td>
                </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.innerHTML = renderAdminShell('admin-customers', 'Customer Analytics', 'Retention, spend velocity, loyalty standing & customer directory', body);
    bindAdminShellActions(container, renderAdminCustomers);

    document.getElementById('admin-cust-search')?.addEventListener('input', (e) => {
      adminState.customerSearch = e.target.value;
      renderAdminCustomers(container);
    });

    container.querySelectorAll('[data-cust-view]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const u = ca.customerRows.find((x) => x.user.id === btn.dataset.custView)?.user;
        if (!u) return;
        const custOrders = allOrders.filter((o) => o.userId === u.id || o.customerEmail === u.email);
        const totalSpent = custOrders.filter((o) => o.status !== 'Cancelled').reduce((s, o) => s + (o.total || 0), 0);
        openModal(`
          <div class="p-6 sm:p-7">
            <div class="flex items-center justify-between mb-4">
              <h2 class="text-lg font-extrabold">${escapeHTML(u.name)}</h2>
              <button type="button" id="cust-modal-close" class="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">✕</button>
            </div>
            <div class="grid grid-cols-2 gap-3 text-xs sm:text-sm bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl">
              <div><strong>Email:</strong> ${escapeHTML(u.email)}</div>
              <div><strong>Phone:</strong> ${escapeHTML(u.phone || '—')}</div>
              <div><strong>Joined:</strong> ${formatDate(u.joinedAt)}</div>
              <div><strong>Loyalty:</strong> ${u.loyaltyPoints || 0} pts</div>
              <div><strong>Orders:</strong> ${custOrders.length}</div>
              <div><strong>Total Spent:</strong> ${formatCurrency(totalSpent)}</div>
            </div>
            ${
              (u.addresses || []).length > 0
                ? `<div class="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
                    <div class="text-xs font-bold uppercase text-slate-500">Saved Addresses</div>
                    ${u.addresses.map((a) => `<div class="text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800">${escapeHTML(a.label)}: ${escapeHTML(a.address)}, ${escapeHTML(a.city)}, ${escapeHTML(a.state)} (${escapeHTML(a.pinCode)})</div>`).join('')}
                  </div>`
                : ''
            }
            ${
              custOrders.length > 0
                ? `<div class="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800 space-y-2">
                    <div class="text-xs font-bold uppercase text-slate-500">Order History</div>
                    <div class="space-y-1.5 max-h-40 overflow-y-auto">
                      ${custOrders.map((o) => `<div class="flex justify-between text-xs p-2 rounded-lg bg-slate-50 dark:bg-slate-800"><span><strong>${escapeHTML(o.id)}</strong> (${escapeHTML(o.status)})</span><span class="font-bold">${formatCurrency(o.total)}</span></div>`).join('')}
                    </div>
                  </div>`
                : ''
            }
          </div>
        `, 'max-w-lg');
        document.getElementById('cust-modal-close')?.addEventListener('click', closeModal);
      })
    );
  }

  // ---- 7. SALES REPORTS ----
  function renderSalesReports(container) {
    const orders = SS.analytics.getOrdersInRange(adminState.dateRange);
    const table = SS.analytics.getProductAnalyticsTable(adminState.dateRange);
    const buckets = aggregateRevenueBuckets(orders, adminState.reportPeriod);
    const { escapeHTML, formatCurrency } = SS.utils;

    const completedRevenue = orders.filter((o) => o.status !== 'Cancelled').reduce((s, o) => s + (o.total || 0), 0);
    const topProducts = [...table].sort((a, b) => b.revenue - a.revenue).slice(0, 8);

    const body = `
      <div class="flex flex-wrap items-center justify-between gap-3 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 shadow-sm">
        <div class="flex flex-wrap gap-2">
          ${[
            ['daily', 'Daily Revenue'],
            ['weekly', 'Weekly Revenue'],
            ['monthly', 'Monthly Revenue'],
          ]
            .map(
              ([k, lbl]) => `
            <button type="button" data-report-period="${k}" class="px-4 py-2 rounded-xl text-xs font-bold transition ${adminState.reportPeriod === k ? 'bg-slate-900 dark:bg-blue-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'}">${lbl}</button>`
            )
            .join('')}
        </div>
        <div class="flex flex-wrap gap-2">
          <button type="button" id="rep-export-sales" class="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition">Export Sales Summary CSV</button>
          <button type="button" id="rep-export-prod" class="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition">Export Product CSV</button>
          <button type="button" id="rep-export-ord" class="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold hover:bg-slate-100 dark:hover:bg-slate-800 transition">Export Orders CSV</button>
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div class="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
          <div class="flex items-center justify-between mb-4">
            <div>
              <h2 class="text-base font-extrabold capitalize">${adminState.reportPeriod} Revenue Report</h2>
              <p class="text-xs text-slate-500">Total Net Revenue: <strong>${formatCurrency(completedRevenue)}</strong></p>
            </div>
          </div>
          ${buildSeriesChartSvg(buckets, { valueKey: 'value', labelKey: 'label', mode: 'bar', prefix: '₹', color: '#4F46E5' })}
        </div>

        <div class="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
          <h2 class="text-base font-extrabold mb-4">Order Status Distribution</h2>
          ${buildOrderStatusDonutSvg(orders)}
        </div>
      </div>

      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div class="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
          <h2 class="text-base font-extrabold mb-4">Category-Wise Revenue</h2>
          ${buildCategoryDistributionHtml(orders)}
        </div>

        <div class="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
          <h2 class="text-base font-extrabold mb-4">Product-Wise Revenue Leaderboard</h2>
          <div class="overflow-x-auto">
            <table class="w-full text-left text-xs sm:text-sm border-collapse">
              <thead>
                <tr class="border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase text-slate-500">
                  <th class="py-2 pr-2">Product</th>
                  <th class="py-2 px-2 text-right">Units Sold</th>
                  <th class="py-2 px-2 text-right">Conv. Rate</th>
                  <th class="py-2 pl-2 text-right">Revenue</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                ${topProducts
                  .map(
                    (r) => `
                  <tr>
                    <td class="py-2.5 pr-2 font-bold">${escapeHTML(r.product.name)}</td>
                    <td class="py-2.5 px-2 text-right">${r.unitsSold}</td>
                    <td class="py-2.5 px-2 text-right text-blue-600 font-semibold">${r.conversionRate}%</td>
                    <td class="py-2.5 pl-2 text-right font-extrabold text-emerald-600">${formatCurrency(r.revenue)}</td>
                  </tr>`
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    container.innerHTML = renderAdminShell('admin-reports', 'Sales Reports & Exports', 'Daily, weekly & monthly revenue analysis with one-click CSV exports', body);
    bindAdminShellActions(container, renderSalesReports);

    container.querySelectorAll('[data-report-period]').forEach((btn) =>
      btn.addEventListener('click', () => {
        adminState.reportPeriod = btn.dataset.reportPeriod;
        renderSalesReports(container);
      })
    );

    document.getElementById('rep-export-sales')?.addEventListener('click', () => {
      const rows = [
        ['Period Bucket', 'Label', 'Orders Count', 'Net Revenue (INR)'],
        ...buckets.map((b) => [b.key, b.label, b.orders, b.value]),
      ];
      SS.utils.exportToCsv(`shopsphere-sales-${adminState.reportPeriod}-${new Date().toISOString().slice(0, 10)}.csv`, rows);
    });
    document.getElementById('rep-export-prod')?.addEventListener('click', () => {
      const rows = [
        ['Product ID', 'Name', 'Category', 'Views', 'Units Sold', 'Revenue (INR)', 'Conversion Rate (%)'],
        ...table.map((r) => [r.product.id, r.product.name, r.product.category, r.views, r.unitsSold, r.revenue, r.conversionRate]),
      ];
      SS.utils.exportToCsv(`shopsphere-product-sales-${new Date().toISOString().slice(0, 10)}.csv`, rows);
    });
    document.getElementById('rep-export-ord')?.addEventListener('click', () => {
      const rows = [
        ['Order ID', 'Customer', 'Date', 'Total (INR)', 'Status'],
        ...orders.map((o) => [o.id, o.customerName, o.createdAt, o.total, o.status]),
      ];
      SS.utils.exportToCsv(`shopsphere-orders-report-${new Date().toISOString().slice(0, 10)}.csv`, rows);
    });
  }

  // ---- 8. PROMOTIONS (COUPONS & GIFT CARDS) ----
  function renderPromotions(container) {
    const coupons = SS.storage.getCoupons();
    const giftCards = SS.storage.getGiftCards();
    const { escapeHTML, formatCurrency, formatDate } = SS.utils;

    const body = `
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div class="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
          <h2 class="text-base font-extrabold mb-4">Active Promo Codes (${coupons.length})</h2>
          <div class="space-y-3">
            ${coupons
              .map(
                (c) => `
              <div class="p-4 rounded-xl border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div class="flex items-center gap-2">
                    <span class="px-2.5 py-0.5 rounded-lg bg-[#0F172A] text-white font-mono text-xs font-bold">${escapeHTML(c.code)}</span>
                    <span class="px-2 py-0.5 rounded-full text-[11px] font-bold ${c.active ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}">${c.active ? 'Active' : 'Paused'}</span>
                  </div>
                  <div class="text-xs text-slate-600 dark:text-slate-300 mt-1">${escapeHTML(c.description || '')} (Min order: ${formatCurrency(c.minOrder || 0)})</div>
                </div>
                <button type="button" data-toggle-coupon="${escapeHTML(c.code)}" class="px-3.5 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-bold hover:bg-blue-600 hover:text-white transition">
                  ${c.active ? 'Pause' : 'Activate'}
                </button>
              </div>`
              )
              .join('')}
          </div>
        </div>

        <div class="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
          <h2 class="text-base font-extrabold mb-4">Create Promo Coupon</h2>
          <form id="admin-coupon-form" class="space-y-3">
            <div>
              <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Coupon Code *</label>
              <input id="cp-code" type="text" required minlength="3" placeholder="e.g. FESTIVE15" class="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm uppercase"/>
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Type</label>
                <select id="cp-type" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">
                  <option value="percent">Percentage (%)</option>
                  <option value="flat">Flat Amount (₹)</option>
                </select>
              </div>
              <div>
                <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Value *</label>
                <input id="cp-val" type="number" min="1" required value="15" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"/>
              </div>
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Min Order (₹)</label>
                <input id="cp-min" type="number" min="0" value="1500" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"/>
              </div>
              <div>
                <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Description *</label>
                <input id="cp-desc" type="text" required placeholder="15% off festive collection" class="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"/>
              </div>
            </div>
            <button type="submit" class="w-full py-2.5 rounded-xl bg-slate-900 dark:bg-blue-600 hover:bg-blue-600 text-white text-xs sm:text-sm font-bold transition">Publish Coupon</button>
          </form>
        </div>
      </div>

      <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
        <h2 class="text-base font-extrabold mb-4">Issued Gift Cards (${giftCards.length})</h2>
        <div class="overflow-x-auto">
          <table class="w-full min-w-[640px] text-left text-xs sm:text-sm border-collapse">
            <thead>
              <tr class="border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase text-slate-500">
                <th class="py-2.5 pr-3">Code</th>
                <th class="py-2.5 px-2">Recipient</th>
                <th class="py-2.5 px-2">Initial Amount</th>
                <th class="py-2.5 px-2">Remaining Balance</th>
                <th class="py-2.5 pl-2">Expiry</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
              ${giftCards
                .map(
                  (g) => `
                <tr>
                  <td class="py-2.5 pr-3 font-mono font-bold">${escapeHTML(g.code)}</td>
                  <td class="py-2.5 px-2">${escapeHTML(g.recipientEmail || 'General')}</td>
                  <td class="py-2.5 px-2">${formatCurrency(g.initialAmount)}</td>
                  <td class="py-2.5 px-2 font-extrabold text-emerald-600">${formatCurrency(g.balance)}</td>
                  <td class="py-2.5 pl-2 text-slate-500">${formatDate(g.expiresAt)}</td>
                </tr>`
                )
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.innerHTML = renderAdminShell('admin-promotions', 'Promotions & Gift Cards', 'Manage discount codes and inspect active customer gift balances', body);
    bindAdminShellActions(container, renderPromotions);

    container.querySelectorAll('[data-toggle-coupon]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const list = SS.storage.getCoupons().map((c) =>
          c.code === btn.dataset.toggleCoupon ? { ...c, active: !c.active } : c
        );
        SS.storage.saveCoupons(list);
        SS.utils.showToast(`Updated coupon "${btn.dataset.toggleCoupon}".`, 'success');
        renderPromotions(container);
      })
    );

    document.getElementById('admin-coupon-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      const code = document.getElementById('cp-code').value.trim().toUpperCase();
      const type = document.getElementById('cp-type').value;
      const value = Math.max(1, Number(document.getElementById('cp-val').value));
      const minOrder = Math.max(0, Number(document.getElementById('cp-min').value) || 0);
      const description = document.getElementById('cp-desc').value.trim();

      const list = SS.storage.getCoupons();
      if (list.some((c) => c.code === code)) {
        SS.utils.showToast('A coupon with that code already exists.', 'warning');
        return;
      }
      list.unshift({
        code,
        type,
        value,
        maxDiscount: type === 'percent' ? 5000 : value,
        minOrder,
        description,
        active: true,
      });
      SS.storage.saveCoupons(list);
      SS.utils.showToast(`Coupon "${code}" published.`, 'success');
      renderPromotions(container);
    });
  }

  // ---- 9. SETTINGS & ANALYTICS EVENT LOG ----
  function renderSettings(container) {
    const prefs = SS.storage.getPreferences();
    const events = SS.analytics.getEvents('all');
    const breakdown = SS.analytics.getEventSourceBreakdown('all');
    const currentLang = SS.i18n?.getLang() || 'en';
    const { escapeHTML, formatDate } = SS.utils;

    const body = `
      <div class="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <div class="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-5">
          <h2 class="text-base font-extrabold">Storefront Localization &amp; Appearance</h2>
          <div>
            <label class="block text-xs font-bold uppercase text-slate-500 mb-1.5">Active Storefront Language</label>
            <select id="admin-lang-select" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm font-bold">
              <option value="en" ${currentLang === 'en' ? 'selected' : ''}>English (EN)</option>
              <option value="hi" ${currentLang === 'hi' ? 'selected' : ''}>हिन्दी / Hindi (HI)</option>
              <option value="ta" ${currentLang === 'ta' ? 'selected' : ''}>தமிழ் / Tamil (TA)</option>
              <option value="ml" ${currentLang === 'ml' ? 'selected' : ''}>മലയാളം / Malayalam (ML)</option>
              <option value="te" ${currentLang === 'te' ? 'selected' : ''}>తెలుగు / Telugu (TE)</option>
              <option value="ur" ${currentLang === 'ur' ? 'selected' : ''}>اردو / Urdu (UR)</option>
              <option value="es" ${currentLang === 'es' ? 'selected' : ''}>Español / Spanish (ES)</option>
              <option value="fr" ${currentLang === 'fr' ? 'selected' : ''}>Français / French (FR)</option>
            </select>
          </div>
          <div class="flex items-center justify-between p-3.5 rounded-xl bg-slate-50 dark:bg-slate-800/70">
            <div>
              <div class="text-sm font-bold">Dark Mode Theme</div>
              <div class="text-xs text-slate-500">Current: ${prefs.theme === 'dark' ? 'Dark' : 'Light'}</div>
            </div>
            <button type="button" id="admin-settings-theme" class="px-4 py-2 rounded-xl bg-slate-900 dark:bg-blue-600 text-white text-xs font-bold">Toggle Theme</button>
          </div>
          <div class="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <div class="text-xs font-bold uppercase text-slate-500">Newsletter Subscribers (${(prefs.newsletterEmails || []).length})</div>
            <div class="text-xs text-slate-600 dark:text-slate-300">
              ${(prefs.newsletterEmails || []).length > 0 ? prefs.newsletterEmails.map(escapeHTML).join(', ') : 'No subscribers recorded yet.'}
            </div>
          </div>
          <div class="pt-3 border-t border-slate-100 dark:border-slate-800 flex flex-wrap gap-2">
            <button type="button" id="admin-clear-session-events" class="px-4 py-2 rounded-xl border border-amber-300 text-amber-700 dark:text-amber-300 text-xs font-bold hover:bg-amber-50 dark:hover:bg-amber-950/30 transition">Clear Session Events Only</button>
            <button type="button" id="admin-settings-reset" class="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold transition">Reset All Demo Data</button>
          </div>
        </div>

        <div class="lg:col-span-7 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
          <div class="flex flex-wrap items-center justify-between gap-2 mb-4">
            <div>
              <h2 class="text-base font-extrabold">Analytics Event Log (${events.length})</h2>
              <p class="text-xs text-slate-500">Demo Seed: ${breakdown.demoSeedCount} • Live Session: ${breakdown.sessionCount}</p>
            </div>
          </div>
          <div class="overflow-x-auto max-h-80 overflow-y-auto">
            <table class="w-full text-left text-xs border-collapse">
              <thead>
                <tr class="border-b border-slate-200 dark:border-slate-800 text-[11px] uppercase text-slate-500">
                  <th class="py-2 pr-2">Event</th>
                  <th class="py-2 px-2">Product ID</th>
                  <th class="py-2 px-2">Qty</th>
                  <th class="py-2 px-2">Source</th>
                  <th class="py-2 pl-2">Timestamp</th>
                </tr>
              </thead>
              <tbody class="divide-y divide-slate-100 dark:divide-slate-800">
                ${[...events]
                  .reverse()
                  .slice(0, 35)
                  .map(
                    (e) => `
                  <tr>
                    <td class="py-2 pr-2 font-bold">${escapeHTML(e.eventType)}</td>
                    <td class="py-2 px-2 font-mono">${escapeHTML(e.productId)}</td>
                    <td class="py-2 px-2">${e.quantity || 1}</td>
                    <td class="py-2 px-2">
                      <span class="px-2 py-0.5 rounded-full text-[10px] font-bold ${e.source === 'session' ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300'}">${e.source === 'session' ? 'LIVE SESSION' : 'DEMO_SEED'}</span>
                    </td>
                    <td class="py-2 pl-2 text-slate-500">${formatDate(e.timestamp, true)}</td>
                  </tr>`
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    container.innerHTML = renderAdminShell('admin-settings', 'Store Settings & Telemetry Log', 'Language, theme preferences, and transparent demo vs session event audit log', body);
    bindAdminShellActions(container, renderSettings);

    document.getElementById('admin-lang-select')?.addEventListener('change', (e) => {
      SS.i18n?.setLang(e.target.value);
      SS.utils.showToast('Language updated across ShopSphere.', 'success');
      renderSettings(container);
    });

    document.getElementById('admin-settings-theme')?.addEventListener('click', () => {
      SS.app?.toggleTheme();
      renderSettings(container);
    });

    document.getElementById('admin-clear-session-events')?.addEventListener('click', () => {
      const seededOnly = SS.storage.getAnalyticsEvents().filter((e) => e.source === 'demo_seed');
      SS.storage.saveAnalyticsEvents(seededOnly);
      SS.utils.showToast('Cleared live session telemetry events (retained demo baseline).', 'info');
      renderSettings(container);
    });

    document.getElementById('admin-settings-reset')?.addEventListener('click', () => {
      SS.utils.openConfirmModal({
        title: 'Reset All Demo Data?',
        message: 'Restores catalog products, orders, users, cart, wishlist, and analytics seed baseline.',
        confirmLabel: 'Reset Demo Data',
        onConfirm: () => {
          SS.storage.resetDemoData();
          SS.app?.updateHeaderUser();
          SS.app?.updateHeaderBadges();
          SS.utils.showToast('Demo data restored.', 'success');
          renderSettings(container);
        },
      });
    });
  }

  SS.admin = {
    renderOverview,
    renderProductAnalytics,
    renderAdminProducts,
    renderInventoryIntelligence,
    renderAdminOrders,
    renderAdminCustomers,
    renderSalesReports,
    renderPromotions,
    renderSettings,
  };
})((window.ShopSphere = window.ShopSphere || {}));
