/**
 * ShopSphere 2.0 — Real Event-Driven Analytics & Inventory Intelligence Engine
 * Separates seeded historical demo events (source: 'demo_seed') from live session events (source: 'session').
 * Never generates random numbers on page load.
 */
(function (SS) {
  'use strict';

  function getCutoffTimestamp(range) {
    if (!range || range === 'all') return 0;
    const days = range === '7d' ? 7 : range === '30d' ? 30 : 90;
    return Date.now() - days * 86400000;
  }

  function isInDateRange(isoStr, range) {
    if (!range || range === 'all') return true;
    const ts = new Date(isoStr).getTime();
    return !Number.isNaN(ts) && ts >= getCutoffTimestamp(range);
  }

  function recordEvent(productId, eventType, quantity = 1, unitPrice = null) {
    if (!productId || !eventType) return;
    const events = SS.storage.getAnalyticsEvents();
    const qty = Math.max(1, Number(quantity) || 1);
    const prod = SS.storage.getProducts().find((p) => p.id === productId);
    const price = unitPrice !== null ? Number(unitPrice) || 0 : Number(prod?.price) || 0;

    events.push({
      id: SS.utils.generateId('evt'),
      productId,
      eventType, // 'view' | 'add_to_cart' | 'wishlist' | 'purchase' | 'cancellation'
      quantity: qty,
      revenue: eventType === 'purchase' ? price * qty : 0,
      source: 'session',
      timestamp: new Date().toISOString(),
    });
    SS.storage.saveAnalyticsEvents(events.slice(-2000));
  }

  function getEvents(range = 'all') {
    const all = SS.storage.getAnalyticsEvents();
    return all.filter((e) => isInDateRange(e.timestamp, range));
  }

  function getEventSourceBreakdown(range = 'all') {
    const evts = getEvents(range);
    let demoSeedCount = 0;
    let sessionCount = 0;
    evts.forEach((e) => {
      if (e.source === 'session') sessionCount += 1;
      else demoSeedCount += 1;
    });
    return { demoSeedCount, sessionCount, total: evts.length };
  }

  function getOrdersInRange(range = 'all') {
    return SS.storage.getOrders().filter((o) => isInDateRange(o.createdAt, range));
  }

  function getProductAnalyticsTable(range = 'all') {
    const products = SS.storage.getProducts();
    const events = getEvents(range);
    const orders = getOrdersInRange(range);
    const completedOrders = orders.filter((o) => o.status !== 'Cancelled');

    // Aggregate order items (authoritative revenue & units sold excluding cancelled orders)
    const orderStats = {};
    completedOrders.forEach((o) => {
      (o.items || []).forEach((it) => {
        if (!orderStats[it.productId]) {
          orderStats[it.productId] = { unitsSold: 0, revenue: 0 };
        }
        const qty = Number(it.quantity) || 0;
        const price = Number(it.price) || 0;
        orderStats[it.productId].unitsSold += qty;
        orderStats[it.productId].revenue += qty * price;
      });
    });

    // Aggregate tracked events
    const evtStats = {};
    events.forEach((e) => {
      if (!evtStats[e.productId]) {
        evtStats[e.productId] = { views: 0, addToCart: 0, wishlist: 0, demoPurchases: 0, cancellations: 0 };
      }
      const qty = Number(e.quantity) || 1;
      if (e.eventType === 'view') evtStats[e.productId].views += qty;
      else if (e.eventType === 'add_to_cart') evtStats[e.productId].addToCart += qty;
      else if (e.eventType === 'wishlist') evtStats[e.productId].wishlist += qty;
      else if (e.eventType === 'purchase') evtStats[e.productId].demoPurchases += qty;
      else if (e.eventType === 'cancellation') evtStats[e.productId].cancellations += qty;
    });

    return products.map((p) => {
      const es = evtStats[p.id] || { views: 0, addToCart: 0, wishlist: 0, demoPurchases: 0, cancellations: 0 };
      const os = orderStats[p.id] || { unitsSold: 0, revenue: 0 };

      const unitsSold = os.unitsSold;
      const revenue = os.revenue;
      const views = es.views;
      const conversionRate = views > 0 ? Number(((unitsSold / views) * 100).toFixed(1)) : 0;
      const avgSellingPrice = unitsSold > 0 ? Math.round(revenue / unitsSold) : p.price;

      let status = 'Steady';
      if (p.stock === 0) status = 'Out of Stock';
      else if (conversionRate >= 5 || unitsSold >= 2) status = 'Top Performer';
      else if (views >= 8 && unitsSold === 0) status = 'Low Conversion';
      else if (p.stock <= 5) status = 'Low Stock';

      return {
        product: p,
        views,
        unitsSold,
        revenue,
        avgSellingPrice,
        wishlistCount: es.wishlist,
        addToCartCount: es.addToCart,
        cancellations: es.cancellations,
        conversionRate,
        stock: p.stock,
        rating: p.rating || 0,
        reviewsCount: p.reviewsCount || 0,
        status,
      };
    });
  }

  function getOverviewMetrics(range = 'all') {
    const products = SS.storage.getProducts();
    const orders = getOrdersInRange(range);
    const completedOrders = orders.filter((o) => o.status !== 'Cancelled');
    const cancelledOrders = orders.filter((o) => o.status === 'Cancelled');
    const users = SS.storage.getUsers().filter((u) => u.role !== 'admin');
    const table = getProductAnalyticsTable(range);
    const sources = getEventSourceBreakdown(range);

    const totalRevenue = table.reduce((s, r) => s + r.revenue, 0);
    const unitsSold = table.reduce((s, r) => s + r.unitsSold, 0);
    const totalOrderTotal = completedOrders.reduce((s, o) => s + (o.total || 0), 0);
    const avgOrderValue = completedOrders.length > 0 ? Math.round(totalOrderTotal / completedOrders.length) : 0;

    return {
      totalRevenue,
      totalOrderTotal,
      totalOrders: orders.length,
      completedOrdersCount: completedOrders.length,
      cancelledOrdersCount: cancelledOrders.length,
      avgOrderValue,
      totalProducts: products.length,
      totalCustomers: users.length,
      unitsSold,
      lowStockCount: products.filter((p) => p.stock > 0 && p.stock <= 5).length,
      outOfStockCount: products.filter((p) => p.stock === 0).length,
      totalViews: table.reduce((s, r) => s + r.views, 0),
      sources,
    };
  }

  function getProductDetailAnalytics(productId, range = 'all') {
    const row = getProductAnalyticsTable(range).find((r) => r.product.id === productId);
    if (!row) return null;

    const events = getEvents(range).filter((e) => e.productId === productId);
    const orders = getOrdersInRange(range).filter((o) => o.status !== 'Cancelled');

    const buckets = {};
    const touch = (dateKey) => {
      if (!buckets[dateKey]) {
        buckets[dateKey] = { date: dateKey, views: 0, addToCart: 0, sales: 0, revenue: 0 };
      }
      return buckets[dateKey];
    };

    events.forEach((e) => {
      const dk = (e.timestamp || '').slice(0, 7); // YYYY-MM for clean trend buckets
      if (!dk) return;
      const b = touch(dk);
      if (e.eventType === 'view') b.views += Number(e.quantity) || 1;
      else if (e.eventType === 'add_to_cart') b.addToCart += Number(e.quantity) || 1;
    });

    orders.forEach((o) => {
      const dk = (o.createdAt || '').slice(0, 7);
      if (!dk) return;
      (o.items || []).forEach((it) => {
        if (it.productId === productId) {
          const b = touch(dk);
          b.sales += Number(it.quantity) || 0;
          b.revenue += (Number(it.quantity) || 0) * (Number(it.price) || 0);
        }
      });
    });

    const timeline = Object.values(buckets)
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((b) => {
        const dt = new Date(b.date + '-01');
        const label = Number.isNaN(dt.getTime()) ? b.date : dt.toLocaleDateString('en-IN', { month: 'short' });
        return {
          ...b,
          label,
          conversionRate: b.views > 0 ? Number(((b.sales / b.views) * 100).toFixed(1)) : 0,
        };
      });

    return {
      ...row,
      timeline,
    };
  }

  function getPerformanceSummary(table) {
    const list = Array.isArray(table) ? table : [];
    const byUnits = [...list].sort((a, b) => b.unitsSold - a.unitsSold);
    const byRev = [...list].sort((a, b) => b.revenue - a.revenue);
    const byViews = [...list].sort((a, b) => b.views - a.views);
    const byWish = [...list].sort((a, b) => b.wishlistCount - a.wishlistCount);
    const byConv = [...list].filter((r) => r.views > 0).sort((a, b) => b.conversionRate - a.conversionRate);
    const underperforming = [...list]
      .filter((r) => r.unitsSold === 0 || (r.views >= 6 && r.conversionRate < 3))
      .sort((a, b) => b.views - a.views);

    return {
      bestSelling: byUnits[0] || null,
      highestRevenue: byRev[0] || null,
      mostViewed: byViews[0] || null,
      mostWishlisted: byWish[0] || null,
      highestConversion: byConv[0] || null,
      underperforming: underperforming.slice(0, 3),
    };
  }

  function getInventoryIntelligence(range = 'all') {
    const table = getProductAnalyticsTable(range);
    return table.map((r) => {
      const p = r.product;
      const units = r.unitsSold;
      const velocityLabel = units >= 2 || (p.soldCount || 0) >= 200 ? 'Fast-Moving' : (p.soldCount || 0) >= 120 ? 'Steady' : 'Slow-Moving';
      const stockStatus = p.stock === 0 ? 'Out of Stock' : p.stock <= 5 ? 'Low Stock' : 'Healthy';
      const targetStock = velocityLabel === 'Fast-Moving' ? 30 : velocityLabel === 'Steady' ? 20 : 12;
      const suggestedRestock = p.stock <= 8 ? Math.max(5, targetStock - p.stock) : 0;
      return {
        product: p,
        stock: p.stock,
        stockStatus,
        unitsSold: units,
        historicalSold: p.soldCount || 0,
        velocityLabel,
        suggestedRestock,
        isLowStock: p.stock > 0 && p.stock <= 5,
        isOutOfStock: p.stock === 0,
      };
    });
  }

  function getCustomerAnalytics(range = 'all') {
    const users = SS.storage.getUsers().filter((u) => u.role !== 'admin');
    const allOrders = SS.storage.getOrders().filter((o) => o.status !== 'Cancelled');
    const ordersInRange = getOrdersInRange(range).filter((o) => o.status !== 'Cancelled');
    const cutoff = getCutoffTimestamp(range);

    const newCustomers = range === 'all'
      ? users.length
      : users.filter((u) => new Date(u.joinedAt).getTime() >= cutoff).length;

    let returningCustomers = 0;
    const catTotals = {};

    const customerRows = users.map((u) => {
      const custAllOrders = allOrders.filter((o) => o.userId === u.id || o.customerEmail === u.email);
      const custRangeOrders = ordersInRange.filter((o) => o.userId === u.id || o.customerEmail === u.email);
      if (custAllOrders.length >= 2) returningCustomers += 1;

      const totalSpending = custRangeOrders.reduce((s, o) => s + (o.total || 0), 0);
      custRangeOrders.forEach((o) => {
        (o.items || []).forEach((it) => {
          catTotals[it.category] = (catTotals[it.category] || 0) + (Number(it.quantity) || 1);
        });
      });

      const lastOrder = custAllOrders.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];
      return {
        user: u,
        ordersCount: custRangeOrders.length,
        lifetimeOrders: custAllOrders.length,
        totalSpending,
        avgOrderValue: custRangeOrders.length > 0 ? Math.round(totalSpending / custRangeOrders.length) : 0,
        lastOrderAt: lastOrder?.createdAt || u.joinedAt,
      };
    });

    const totalSpending = customerRows.reduce((s, r) => s + r.totalSpending, 0);
    const totalOrderCount = customerRows.reduce((s, r) => s + r.ordersCount, 0);
    const avgCustomerOrderValue = totalOrderCount > 0 ? Math.round(totalSpending / totalOrderCount) : 0;
    const topCategories = Object.entries(catTotals).sort((a, b) => b[1] - a[1]);

    return {
      totalCustomers: users.length,
      newCustomers,
      returningCustomers,
      totalSpending,
      avgCustomerOrderValue,
      topCategories,
      customerRows,
    };
  }

  SS.analytics = {
    recordEvent,
    getEvents,
    getEventSourceBreakdown,
    getOrdersInRange,
    getProductAnalyticsTable,
    getOverviewMetrics,
    getProductDetailAnalytics,
    getPerformanceSummary,
    getInventoryIntelligence,
    getCustomerAnalytics,
  };
})((window.ShopSphere = window.ShopSphere || {}));
