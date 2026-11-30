/**
 * ShopSphere — Centralized LocalStorage Data Persistence Layer
 * Handles initialization, safe parsing, schema migration (v1->v2->v3), corruption recovery, and reset.
 */
(function (SS) {
  'use strict';

  const PREFIX = 'shopsphere_v1_';

  const KEYS = {
    initialized: PREFIX + 'initialized',
    schemaVersion: PREFIX + 'schema_version',
    users: PREFIX + 'users',
    currentUserId: PREFIX + 'current_user_id',
    products: PREFIX + 'products',
    categories: PREFIX + 'categories',
    cart: PREFIX + 'cart',
    appliedCoupon: PREFIX + 'applied_coupon',
    appliedGiftCard: PREFIX + 'applied_gift_card',
    redeemPoints: PREFIX + 'redeem_points',
    wishlist: PREFIX + 'wishlist',
    orders: PREFIX + 'orders',
    coupons: PREFIX + 'coupons',
    preferences: PREFIX + 'preferences',
    recentlyViewed: PREFIX + 'recently_viewed',
    comparison: PREFIX + 'comparison',
    comparisonHistory: PREFIX + 'comparison_history',
    activity: PREFIX + 'activity',
    notifications: PREFIX + 'notifications',
    searchHistory: PREFIX + 'search_history',
    priceWatchlist: PREFIX + 'price_watchlist',
    stockAlerts: PREFIX + 'stock_alerts',
    productQA: PREFIX + 'product_qa',
    giftCards: PREFIX + 'gift_cards',
    supportTickets: PREFIX + 'support_tickets',
    referrals: PREFIX + 'referrals',
    analyticsEvents: PREFIX + 'analytics_events',
  };

  const CURRENT_SCHEMA_VERSION = 5;

  function safeRead(key, fallback, validator) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return clone(fallback);
      const parsed = JSON.parse(raw);
      if (validator && !validator(parsed)) {
        safeWrite(key, fallback);
        return clone(fallback);
      }
      return parsed;
    } catch (err) {
      console.warn(`[ShopSphere Storage] Recovering corrupted key "${key}":`, err);
      safeWrite(key, fallback);
      return clone(fallback);
    }
  }

  function safeWrite(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
      return true;
    } catch (err) {
      console.error(`[ShopSphere Storage] Failed to write "${key}":`, err);
      return false;
    }
  }

  function clone(val) {
    return val === undefined ? undefined : JSON.parse(JSON.stringify(val));
  }

  function migrateToLatest(seed, fromVer) {
    const seedProductMap = new Map((seed.products || []).map((p) => [p.id, p]));
    const products = safeRead(KEYS.products, seed.products, Array.isArray);
    const updatedProducts = products.map((p) => {
      const sp = seedProductMap.get(p.id);
      const hasLegacySvg = Array.isArray(p.images) && p.images.some((img) => /\.svg$/i.test(img));
      return {
        ...p,
        images: sp && hasLegacySvg ? clone(sp.images) : p.images,
        imageAlts: p.imageAlts || (sp ? clone(sp.imageAlts) : undefined),
        variants: p.variants || (sp ? clone(sp.variants) : undefined),
      };
    });

    // Append new seed products (e.g. p22..p350) if missing in older local sessions
    if (fromVer < 5) {
      const existingIds = new Set(updatedProducts.map((p) => p.id));
      (seed.products || []).forEach((sp) => {
        if (!existingIds.has(sp.id)) updatedProducts.push(clone(sp));
      });
      // Ensure opening the website starts cleanly on the Intro page without forcing Aarav demo auto-login
      if (safeRead(KEYS.currentUserId, null) === 'u1') {
        safeWrite(KEYS.currentUserId, null);
      }
    }
    safeWrite(KEYS.products, updatedProducts);

    const orders = safeRead(KEYS.orders, seed.orders, Array.isArray);
    const updatedOrders = orders.map((o) => ({
      ...o,
      items: (o.items || []).map((it) => {
        const sp = seedProductMap.get(it.productId);
        if (sp && /\.svg$/i.test(it.image || '')) {
          return { ...it, image: sp.images[0] };
        }
        return it;
      }),
    }));
    safeWrite(KEYS.orders, updatedOrders);

    const users = safeRead(KEYS.users, seed.users, Array.isArray);
    const seedUserMap = new Map((seed.users || []).map((u) => [u.id, u]));
    const updatedUsers = users.map((u) => {
      const su = seedUserMap.get(u.id);
      return {
        ...u,
        loyaltyPoints: typeof u.loyaltyPoints === 'number' ? u.loyaltyPoints : su?.loyaltyPoints ?? 250,
        referralCode: u.referralCode || su?.referralCode || `SS-${(u.name || 'USER').replace(/[^A-Z0-9]/gi, '').slice(0, 4).toUpperCase()}-${String(u.id).slice(-3).toUpperCase()}`,
      };
    });
    safeWrite(KEYS.users, updatedUsers);

    const prefs = safeRead(KEYS.preferences, seed.defaultPreferences, (v) => v && typeof v === 'object');
    if (!prefs.lang) {
      prefs.lang = 'en';
      safeWrite(KEYS.preferences, prefs);
    }

    if (localStorage.getItem(KEYS.productQA) === null) safeWrite(KEYS.productQA, seed.productQA || {});
    if (localStorage.getItem(KEYS.giftCards) === null) safeWrite(KEYS.giftCards, seed.giftCards || []);
    if (localStorage.getItem(KEYS.priceWatchlist) === null) safeWrite(KEYS.priceWatchlist, seed.initialPriceWatchlist || []);
    if (localStorage.getItem(KEYS.comparisonHistory) === null) safeWrite(KEYS.comparisonHistory, []);
    if (localStorage.getItem(KEYS.stockAlerts) === null) safeWrite(KEYS.stockAlerts, []);
    if (localStorage.getItem(KEYS.searchHistory) === null) safeWrite(KEYS.searchHistory, []);
    if (localStorage.getItem(KEYS.supportTickets) === null) safeWrite(KEYS.supportTickets, seed.supportTickets || []);
    if (localStorage.getItem(KEYS.referrals) === null) safeWrite(KEYS.referrals, seed.referrals || []);
    if (localStorage.getItem(KEYS.analyticsEvents) === null) {
      safeWrite(KEYS.analyticsEvents, seed.analyticsEvents || []);
    } else if (fromVer < 5) {
      const evts = safeRead(KEYS.analyticsEvents, [], Array.isArray);
      const existingIds = new Set(evts.map((e) => e.id));
      (seed.analyticsEvents || []).forEach((se) => {
        if (!existingIds.has(se.id)) evts.push(clone(se));
      });
      safeWrite(KEYS.analyticsEvents, evts);
    }

    safeWrite(KEYS.schemaVersion, CURRENT_SCHEMA_VERSION);
  }

  function ensureInitialized() {
    const seed = SS.seedData;
    if (!seed) return;

    const already = localStorage.getItem(KEYS.initialized);
    if (!already) {
      seedAll();
      return;
    }

    const ver = safeRead(KEYS.schemaVersion, 1);
    if (ver < CURRENT_SCHEMA_VERSION) {
      migrateToLatest(seed, ver);
    }

    safeRead(KEYS.products, seed.products, Array.isArray);
    safeRead(KEYS.categories, seed.categories, Array.isArray);
    safeRead(KEYS.users, seed.users, Array.isArray);
    safeRead(KEYS.orders, seed.orders, Array.isArray);
    safeRead(KEYS.coupons, seed.coupons, Array.isArray);
    safeRead(KEYS.cart, [], Array.isArray);
    safeRead(KEYS.wishlist, [], Array.isArray);
    safeRead(KEYS.comparison, [], Array.isArray);
    safeRead(KEYS.comparisonHistory, [], Array.isArray);
    safeRead(KEYS.recentlyViewed, [], Array.isArray);
    safeRead(KEYS.notifications, seed.notifications, Array.isArray);
    safeRead(KEYS.preferences, seed.defaultPreferences, (v) => v && typeof v === 'object');
    safeRead(KEYS.activity, { visitedCategories: {}, cartCounts: {} }, (v) => v && typeof v === 'object');
    safeRead(KEYS.searchHistory, [], Array.isArray);
    safeRead(KEYS.priceWatchlist, [], Array.isArray);
    safeRead(KEYS.stockAlerts, [], Array.isArray);
    safeRead(KEYS.productQA, seed.productQA || {}, (v) => v && typeof v === 'object');
    safeRead(KEYS.giftCards, seed.giftCards || [], Array.isArray);
    safeRead(KEYS.supportTickets, seed.supportTickets || [], Array.isArray);
    safeRead(KEYS.referrals, seed.referrals || [], Array.isArray);
    safeRead(KEYS.analyticsEvents, seed.analyticsEvents || [], Array.isArray);
  }

  function seedAll() {
    const seed = SS.seedData;
    safeWrite(KEYS.products, seed.products);
    safeWrite(KEYS.categories, seed.categories);
    safeWrite(KEYS.users, seed.users);
    safeWrite(KEYS.currentUserId, null);
    safeWrite(KEYS.orders, seed.orders);
    safeWrite(KEYS.coupons, seed.coupons);
    safeWrite(KEYS.cart, seed.initialCart || []);
    safeWrite(KEYS.appliedCoupon, null);
    safeWrite(KEYS.appliedGiftCard, null);
    safeWrite(KEYS.redeemPoints, false);
    safeWrite(KEYS.wishlist, seed.initialWishlist || []);
    safeWrite(KEYS.comparison, []);
    safeWrite(KEYS.comparisonHistory, seed.initialComparisonHistory || []);
    safeWrite(KEYS.recentlyViewed, ['p1', 'p5']);
    safeWrite(KEYS.preferences, seed.defaultPreferences);
    safeWrite(KEYS.activity, { visitedCategories: { Electronics: 2, Fashion: 1 }, cartCounts: { p1: 1 } });
    safeWrite(KEYS.notifications, seed.notifications);
    safeWrite(KEYS.searchHistory, ['ANC Headphones', 'Denim Jacket', 'Vitamin C Serum']);
    safeWrite(KEYS.priceWatchlist, seed.initialPriceWatchlist || []);
    safeWrite(KEYS.stockAlerts, []);
    safeWrite(KEYS.productQA, seed.productQA || {});
    safeWrite(KEYS.giftCards, seed.giftCards || []);
    safeWrite(KEYS.supportTickets, seed.supportTickets || []);
    safeWrite(KEYS.referrals, seed.referrals || []);
    safeWrite(KEYS.analyticsEvents, seed.analyticsEvents || []);
    safeWrite(KEYS.schemaVersion, CURRENT_SCHEMA_VERSION);
    localStorage.setItem(KEYS.initialized, 'true');
  }

  function resetDemoData() {
    Object.values(KEYS).forEach((k) => localStorage.removeItem(k));
    seedAll();
  }

  const storage = {
    KEYS,
    ensureInitialized,
    resetDemoData,

    getProducts: () => safeRead(KEYS.products, SS.seedData.products, Array.isArray),
    saveProducts: (list) => safeWrite(KEYS.products, list),

    getCategories: () => safeRead(KEYS.categories, SS.seedData.categories, Array.isArray),
    saveCategories: (list) => safeWrite(KEYS.categories, list),

    getUsers: () => safeRead(KEYS.users, SS.seedData.users, Array.isArray),
    saveUsers: (list) => safeWrite(KEYS.users, list),

    getCurrentUserId: () => safeRead(KEYS.currentUserId, null),
    setCurrentUserId: (id) => safeWrite(KEYS.currentUserId, id),

    getCart: () => safeRead(KEYS.cart, [], Array.isArray),
    saveCart: (cart) => safeWrite(KEYS.cart, cart),

    getAppliedCoupon: () => safeRead(KEYS.appliedCoupon, null),
    setAppliedCoupon: (code) => safeWrite(KEYS.appliedCoupon, code),

    getAppliedGiftCard: () => safeRead(KEYS.appliedGiftCard, null),
    setAppliedGiftCard: (code) => safeWrite(KEYS.appliedGiftCard, code),

    getRedeemPoints: () => Boolean(safeRead(KEYS.redeemPoints, false)),
    setRedeemPoints: (flag) => safeWrite(KEYS.redeemPoints, Boolean(flag)),

    getWishlist: () => safeRead(KEYS.wishlist, [], Array.isArray),
    saveWishlist: (list) => safeWrite(KEYS.wishlist, list),

    getOrders: () => safeRead(KEYS.orders, SS.seedData.orders, Array.isArray),
    saveOrders: (list) => safeWrite(KEYS.orders, list),

    getCoupons: () => safeRead(KEYS.coupons, SS.seedData.coupons, Array.isArray),
    saveCoupons: (list) => safeWrite(KEYS.coupons, list),

    getRecentlyViewed: () => safeRead(KEYS.recentlyViewed, [], Array.isArray),
    saveRecentlyViewed: (list) => safeWrite(KEYS.recentlyViewed, list),

    getComparison: () => safeRead(KEYS.comparison, [], Array.isArray),
    saveComparison: (list) => safeWrite(KEYS.comparison, list),

    getComparisonHistory: () => safeRead(KEYS.comparisonHistory, [], Array.isArray),
    saveComparisonHistory: (list) => safeWrite(KEYS.comparisonHistory, list),

    getPreferences: () => safeRead(KEYS.preferences, SS.seedData.defaultPreferences, (v) => v && typeof v === 'object'),
    savePreferences: (prefs) => safeWrite(KEYS.preferences, prefs),

    getActivity: () => safeRead(KEYS.activity, { visitedCategories: {}, cartCounts: {} }, (v) => v && typeof v === 'object'),
    saveActivity: (act) => safeWrite(KEYS.activity, act),

    getNotifications: () => safeRead(KEYS.notifications, SS.seedData.notifications, Array.isArray),
    saveNotifications: (list) => safeWrite(KEYS.notifications, list),

    getSearchHistory: () => safeRead(KEYS.searchHistory, [], Array.isArray),
    saveSearchHistory: (list) => safeWrite(KEYS.searchHistory, list),

    getPriceWatchlist: () => safeRead(KEYS.priceWatchlist, [], Array.isArray),
    savePriceWatchlist: (list) => safeWrite(KEYS.priceWatchlist, list),

    getStockAlerts: () => safeRead(KEYS.stockAlerts, [], Array.isArray),
    saveStockAlerts: (list) => safeWrite(KEYS.stockAlerts, list),

    getProductQA: () => safeRead(KEYS.productQA, SS.seedData.productQA || {}, (v) => v && typeof v === 'object'),
    saveProductQA: (obj) => safeWrite(KEYS.productQA, obj),

    getGiftCards: () => safeRead(KEYS.giftCards, SS.seedData.giftCards || [], Array.isArray),
    saveGiftCards: (list) => safeWrite(KEYS.giftCards, list),

    getSupportTickets: () => safeRead(KEYS.supportTickets, SS.seedData.supportTickets || [], Array.isArray),
    saveSupportTickets: (list) => safeWrite(KEYS.supportTickets, list),

    getReferrals: () => safeRead(KEYS.referrals, SS.seedData.referrals || [], Array.isArray),
    saveReferrals: (list) => safeWrite(KEYS.referrals, list),

    getAnalyticsEvents: () => safeRead(KEYS.analyticsEvents, SS.seedData.analyticsEvents || [], Array.isArray),
    saveAnalyticsEvents: (list) => safeWrite(KEYS.analyticsEvents, list),

    addNotification(title, message, type = 'info') {
      const list = storage.getNotifications();
      list.unshift({
        id: SS.utils.generateId('notif'),
        title,
        message,
        type,
        read: false,
        createdAt: new Date().toISOString(),
      });
      storage.saveNotifications(list.slice(0, 30));
    },

    addSearchHistory(term) {
      const clean = (term || '').trim();
      if (!clean || clean.length < 2) return;
      const list = storage.getSearchHistory().filter((t) => t.toLowerCase() !== clean.toLowerCase());
      list.unshift(clean);
      storage.saveSearchHistory(list.slice(0, 8));
    },

    awardLoyaltyPoints(userId, points, reason) {
      if (!userId || userId === 'guest' || points <= 0) return;
      const users = storage.getUsers();
      const idx = users.findIndex((u) => u.id === userId);
      if (idx === -1) return;
      users[idx].loyaltyPoints = Math.max(0, (Number(users[idx].loyaltyPoints) || 0) + Math.round(points));
      users[idx].loyaltyHistory = users[idx].loyaltyHistory || [];
      users[idx].loyaltyHistory.unshift({
        id: SS.utils.generateId('pts'),
        points: Math.round(points),
        reason,
        date: new Date().toISOString(),
      });
      storage.saveUsers(users);
    },

    redeemLoyaltyPoints(userId, points, reason) {
      if (!userId || userId === 'guest' || points <= 0) return false;
      const users = storage.getUsers();
      const idx = users.findIndex((u) => u.id === userId);
      if (idx === -1) return false;
      const current = Number(users[idx].loyaltyPoints) || 0;
      if (current < points) return false;
      users[idx].loyaltyPoints = current - Math.round(points);
      users[idx].loyaltyHistory = users[idx].loyaltyHistory || [];
      users[idx].loyaltyHistory.unshift({
        id: SS.utils.generateId('pts'),
        points: -Math.round(points),
        reason,
        date: new Date().toISOString(),
      });
      storage.saveUsers(users);
      return true;
    },
  };

  SS.storage = storage;
})((window.ShopSphere = window.ShopSphere || {}));
