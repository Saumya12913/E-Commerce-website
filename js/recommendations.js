/**
 * ShopSphere — Rule-Based Personalized Recommendation Engine
 * Uses deterministic JavaScript scoring (no AI/ML predictions) based on:
 * 1. Recently viewed products
 * 2. Product categories visited
 * 3. Wishlist categories
 * 4. Products frequently added to cart
 */
(function (SS) {
  'use strict';

  function trackProductView(productId) {
    const products = SS.storage.getProducts();
    const product = products.find((p) => p.id === productId);
    if (!product) return;

    const recent = SS.storage.getRecentlyViewed().filter((id) => id !== productId);
    recent.unshift(productId);
    SS.storage.saveRecentlyViewed(recent.slice(0, 10));

    trackCategoryVisit(product.category);
    SS.analytics?.recordEvent(productId, 'view', 1);
  }

  function trackCategoryVisit(category) {
    if (!category || category === 'All') return;
    const activity = SS.storage.getActivity();
    activity.visitedCategories = activity.visitedCategories || {};
    activity.visitedCategories[category] = (activity.visitedCategories[category] || 0) + 1;
    SS.storage.saveActivity(activity);
  }

  function trackCartAddition(productId) {
    const activity = SS.storage.getActivity();
    activity.cartCounts = activity.cartCounts || {};
    activity.cartCounts[productId] = (activity.cartCounts[productId] || 0) + 1;
    SS.storage.saveActivity(activity);
  }

  function getRecommendedForYou(limit = 4) {
    const products = SS.storage.getProducts();
    const wishlistIds = new Set(SS.storage.getWishlist());
    const recentIds = SS.storage.getRecentlyViewed();
    const activity = SS.storage.getActivity();
    const visitedCats = activity.visitedCategories || {};
    const cartCounts = activity.cartCounts || {};

    const wishlistCategories = {};
    const productMap = new Map(products.map((p) => [p.id, p]));
    wishlistIds.forEach((id) => {
      const p = productMap.get(id);
      if (p) wishlistCategories[p.category] = (wishlistCategories[p.category] || 0) + 1;
    });

    const recentCategories = {};
    recentIds.forEach((id, idx) => {
      const p = productMap.get(id);
      if (p) recentCategories[p.category] = (recentCategories[p.category] || 0) + Math.max(1, 5 - idx);
    });

    const frequentCartCats = {};
    Object.entries(cartCounts).forEach(([pid, count]) => {
      const p = productMap.get(pid);
      if (p) frequentCartCats[p.category] = (frequentCartCats[p.category] || 0) + count;
    });

    const scored = products
      .filter((p) => p.stock > 0)
      .map((p) => {
        let score = 0;
        const reasons = [];

        if (visitedCats[p.category]) {
          score += visitedCats[p.category] * 4;
          reasons.push(`Visited ${p.category}`);
        }
        if (wishlistCategories[p.category]) {
          score += wishlistCategories[p.category] * 6;
          reasons.push('Matches Wishlist');
        }
        if (recentCategories[p.category]) {
          score += recentCategories[p.category] * 3;
          if (!reasons.length) reasons.push('Recently Browsed');
        }
        if (frequentCartCats[p.category]) {
          score += frequentCartCats[p.category] * 5;
          reasons.push('Cart Affinity');
        }
        if (cartCounts[p.id]) {
          score += cartCounts[p.id] * 4;
        }
        score += (p.rating || 0) * 1.5 + (p.isTrending ? 2 : 0);

        return {
          product: p,
          score,
          reason: reasons[0] || 'Top-Rated Pick',
        };
      })
      .sort((a, b) => b.score - a.score);

    return scored.slice(0, limit);
  }

  function getSimilarProducts(targetProduct, limit = 4) {
    if (!targetProduct) return [];
    const products = SS.storage.getProducts();
    return products
      .filter((p) => p.id !== targetProduct.id)
      .map((p) => {
        let score = 0;
        if (p.category === targetProduct.category) score += 20;
        if (p.brand === targetProduct.brand) score += 8;
        const priceDiffRatio = Math.abs(p.price - targetProduct.price) / Math.max(1, targetProduct.price);
        score += Math.max(0, 10 - priceDiffRatio * 10);
        score += p.rating || 0;
        return { product: p, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((x) => x.product);
  }

  function getFrequentlyBoughtTogether(targetProduct, limit = 2) {
    if (!targetProduct) return [];
    const products = SS.storage.getProducts().filter((p) => p.id !== targetProduct.id && p.stock > 0);
    const orders = SS.storage.getOrders();

    // Check historical co-occurrence in LocalStorage orders first
    const coCounts = {};
    orders.forEach((o) => {
      const ids = (o.items || []).map((it) => it.productId);
      if (ids.includes(targetProduct.id)) {
        ids.forEach((pid) => {
          if (pid !== targetProduct.id) coCounts[pid] = (coCounts[pid] || 0) + 1;
        });
      }
    });

    const complementaryMap = {
      Electronics: ['Accessories', 'Home & Living', 'Books'],
      Fashion: ['Accessories', 'Sports'],
      'Home & Living': ['Electronics', 'Beauty'],
      Beauty: ['Beauty', 'Home & Living'],
      Sports: ['Fashion', 'Sports'],
      Accessories: ['Fashion', 'Electronics'],
      Books: ['Home & Living', 'Electronics'],
    };
    const preferredCats = complementaryMap[targetProduct.category] || [];

    return products
      .map((p) => {
        let score = (coCounts[p.id] || 0) * 25;
        if (preferredCats.includes(p.category)) score += 12;
        if (p.brand === targetProduct.brand) score += 6;
        score += (p.rating || 0) + (p.isBestSeller ? 3 : 0);
        return { product: p, score };
      })
      .sort((a, b) => b.score - a.score)
      .slice(0, limit)
      .map((x) => x.product);
  }

  function getRecentlyViewedProducts(limit = 4, excludeId = null) {
    const recentIds = SS.storage.getRecentlyViewed().filter((id) => id !== excludeId);
    const productMap = new Map(SS.storage.getProducts().map((p) => [p.id, p]));
    return recentIds.map((id) => productMap.get(id)).filter(Boolean).slice(0, limit);
  }

  function getTrendingProducts(limit = 4) {
    return SS.storage
      .getProducts()
      .filter((p) => p.isTrending)
      .sort((a, b) => (b.soldCount || 0) - (a.soldCount || 0))
      .slice(0, limit);
  }

  SS.recommendations = {
    trackProductView,
    trackCategoryVisit,
    trackCartAddition,
    getRecommendedForYou,
    getSimilarProducts,
    getFrequentlyBoughtTogether,
    getRecentlyViewedProducts,
    getTrendingProducts,
  };
})((window.ShopSphere = window.ShopSphere || {}));
