/**
 * ShopSphere — General-Purpose AI-Style Shopping & Store Assistant Chatbot
 * Answers any customer question (product specs/stock/price/reviews, cart/checkout state,
 * comparisons, orders, coupons, loyalty, policies, visualizer, languages & general queries)
 * strictly from live Browser LocalStorage data.
 */
(function (SS) {
  'use strict';

  const CHAT_KEY = 'shopsphere_v1_chat_history';
  let isOpen = false;
  let wasCleared = false;

  const WELCOME_MAP = {
    en: 'Hi! I am your ShopSphere AI Assistant. Ask me anything—product specs, comparisons, prices, stock, orders, coupons, Virtual Try-On, cart summary, styling/care advice, or store policies!',
    hi: 'नमस्ते! मैं आपका ShopSphere AI सहायक हूँ। मुझसे कोई भी सवाल पूछें—उत्पाद विवरण, कीमत, स्टॉक, ऑर्डर ट्रैकिंग, कूपन, वर्चुअल ट्राई-ऑन या स्टोर सहायता!',
    ta: 'வணக்கம்! நான் உங்கள் ShopSphere AI உதவியாளர். தயாரிப்பு விவரங்கள், விலை, ஆர்டர் நிலை, கூப்பன்கள், மெய்நிகர் முயற்சி (Try-On) அல்லது எதையும் கேளுங்கள்!',
    ml: 'നമസ്കാരം! ഞാൻ നിങ്ങളുടെ ShopSphere AI സഹായിയാണ്. ഉൽപ്പന്ന വിവരങ്ങൾ, വില, ഓർഡർ ട്രാക്കിംഗ്, കൂപ്പണുകൾ, വെർച്വൽ ട്രൈ-ഓൺ അല്ലെങ്കിൽ എന്ത് ചോദ്യവും ചോദിക്കൂ!',
    te: 'నమస్కారం! నేను మీ ShopSphere AI సహాయకుడిని. ఉత్పత్తి వివరాలు, ధరలు, ఆర్డర్ ట్రాకింగ్, కూపన్లు, వర్చువల్ ట్రై-ఆన్ లేదా ఏ ప్రశ్న అయినా అడగండి!',
    ur: 'السلام علیکم! میں آپ کا ShopSphere AI اسسٹنٹ ہوں۔ پروڈکٹس، قیمتوں، آرڈر ٹریکنگ، کوپنز، ورچوئل ٹرائی آن یا کسی بھی سوال کے بارے میں پوچھیں!',
    es: '¡Hola! Soy tu Asistente ShopSphere. Pregúntame cualquier cosa: especificaciones, precios, stock, pedidos, cupones, probador virtual o ayuda de la tienda.',
    fr: 'Bonjour ! Je suis votre assistant ShopSphere. Posez-moi toute question : fiches produits, prix, stocks, commandes, codes promo, essayage virtuel ou support.',
  };

  const CLEARED_BANNER = {
    en: 'Conversation cleared. Ask me any question below!',
    hi: 'बातचीत साफ़ कर दी गई। नीचे कोई भी नया प्रश्न पूछें!',
    ta: 'உரையாடல் அழிக்கப்பட்டது. கீழே புதிய கேள்வியைக் கேளுங்கள்!',
    ml: 'സംഭാഷണം മായ്‌ച്ചു. താഴെ പുതിയ ചോദ്യം ചോദിക്കൂ!',
    te: 'సంభాషణ క్లియర్ చేయబడింది. క్రింద ఏదైనా ప్రశ్న అడగండి!',
    ur: 'گفتگو صاف کر دی گئی۔ نیچے کوئی نیا سوال پوچھیں!',
    es: 'Conversación borrada. ¡Haz cualquier nueva pregunta abajo!',
    fr: 'Conversation effacée. Posez votre nouvelle question ci-dessous !',
  };

  function loadHistory() {
    try {
      const raw = localStorage.getItem(CHAT_KEY);
      if (raw === null) return null;
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveHistory(list) {
    try {
      localStorage.setItem(CHAT_KEY, JSON.stringify((list || []).slice(-40)));
    } catch {
      // ignore storage quota errors
    }
  }

  function clearConversation() {
    localStorage.setItem(CHAT_KEY, '[]');
    wasCleared = true;
    renderMessages();
    SS.utils?.showToast(CLEARED_BANNER[SS.i18n?.getLang() || 'en'] || CLEARED_BANNER.en, 'info');
  }

  function getWelcomeMessage() {
    const lang = SS.i18n?.getLang() || 'en';
    return WELCOME_MAP[lang] || WELCOME_MAP.en;
  }

  const STOP_WORDS = new Set([
    'a', 'an', 'the', 'is', 'are', 'am', 'was', 'were', 'do', 'does', 'did',
    'can', 'could', 'would', 'should', 'will', 'shall', 'may', 'might', 'what',
    'which', 'who', 'whom', 'whose', 'where', 'when', 'why', 'how', 'tell',
    'me', 'about', 'for', 'of', 'in', 'on', 'at', 'to', 'from', 'with', 'by',
    'and', 'or', 'please', 'find', 'show', 'give', 'get', 'have', 'has', 'any',
    'some', 'best', 'good', 'i', 'want', 'need', 'looking', 'item', 'items',
    'product', 'products', 'buy', 'order', 'much', 'many', 'cost', 'price',
    'under', 'below', 'less', 'than', 'above', 'over', 'more', 'between',
    'shopsphere', 'this', 'that', 'these', 'those', 'there', 'here', 'you', 'your',
  ]);

  const SYNONYMS = {
    earphones: 'headphones',
    earbuds: 'audio',
    headset: 'headphones',
    speaker: 'audio',
    mic: 'condenser microphone',
    mobile: 'electronics',
    laptop: 'charger keyboard mouse electronics',
    computer: 'keyboard mouse electronics',
    sneakers: 'sneakers running shoes fashion',
    shoe: 'sneakers footwear fashion',
    shoes: 'sneakers footwear fashion',
    clothes: 'fashion shirt blazer sweater coat jacket',
    dress: 'fashion shirt blazer coat',
    dresses: 'fashion blazer shirt sweater coat',
    shirt: 'oxford shirt fashion',
    jacket: 'denim jacket trench coat fashion',
    coat: 'trench coat blazer fashion',
    glasses: 'aviators sunglasses accessories',
    sunglasses: 'aviators sunglasses accessories',
    watch: 'smartwatch chronograph watch',
    watches: 'smartwatch chronograph watch',
    bag: 'leather messenger duffel bag',
    bags: 'messenger duffel bag',
    wallet: 'rfid leather wallet',
    lamp: 'desk lamp lighting',
    decor: 'lamp diffuser clock kettle blanket',
    home: 'home living lamp diffuser clock carafe kettle blanket',
    skincare: 'serum cream niacinamide beauty',
    cream: 'hydra-cloud gel cream moisturizer beauty',
    lipstick: 'velvet matte lip beauty',
    perfume: 'eau de parfum beauty',
    fragrance: 'eau de parfum beauty',
    gym: 'dumbbell resistance yoga sports',
    workout: 'dumbbell resistance yoga helmet sports',
    fitness: 'sports yoga dumbbell band',
    tennis: 'tennis racket sports',
    cycling: 'cycling helmet sports',
    book: 'books systems engineering focus design frontend habits',
    books: 'books systems engineering focus design frontend habits',
    novel: 'books',
  };

  function scoreProducts(queryLower, products, maxBudget, minBudget) {
    const rawTokens = queryLower
      .replace(/[^a-z0-9\s-]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 2 && !STOP_WORDS.has(w));

    const expanded = new Set(rawTokens);
    rawTokens.forEach((tok) => {
      const syn = SYNONYMS[tok];
      if (syn) syn.split(/\s+/).forEach((s) => expanded.add(s));
    });

    const scored = [];
    for (const p of products) {
      if (maxBudget && p.price > maxBudget) continue;
      if (minBudget && p.price < minBudget) continue;

      const specsStr = Object.entries(p.specs || {}).map(([k, v]) => `${k} ${v}`).join(' ');
      const varStr = (p.variants || []).map((g) => `${g.name} ${(g.options || []).map((o) => (typeof o === 'string' ? o : o.label)).join(' ')}`).join(' ');
      const hay = `${p.name} ${p.brand} ${p.category} ${p.description} ${specsStr} ${varStr}`.toLowerCase();
      const nameLower = p.name.toLowerCase();

      let score = 0;
      for (const tok of expanded) {
        if (nameLower.includes(tok)) score += 6;
        else if (p.brand.toLowerCase().includes(tok) || p.category.toLowerCase().includes(tok)) score += 4;
        else if (hay.includes(tok)) score += 2;
      }
      if (score >= 6 || (score >= 2 && (maxBudget || minBudget))) {
        scored.push({ product: p, score });
      }
    }

    scored.sort((a, b) => b.score - a.score || (b.product.rating - a.product.rating));
    return scored.map((s) => s.product);
  }

  function buildBotReply(rawQuery) {
    const q = (rawQuery || '').trim();
    const lower = q.toLowerCase();
    const products = SS.storage.getProducts();
    const categories = SS.storage.getCategories();
    const orders = SS.storage.getOrders();
    const coupons = SS.storage.getCoupons();
    const cart = SS.cart?.syncStockConsistency?.() || SS.storage.getCart();
    const user = SS.auth?.getCurrentUser();
    const { formatCurrency, getVariantDisplay } = SS.utils;

    // Parse budget constraints if present
    let maxBudget = null;
    let minBudget = null;
    const betweenM = lower.match(/between\s*[₹rs.\s]*(\d{2,6})\s*(?:and|to|-)\s*[₹rs.\s]*(\d{2,6})/i);
    if (betweenM) {
      minBudget = Math.min(Number(betweenM[1]), Number(betweenM[2]));
      maxBudget = Math.max(Number(betweenM[1]), Number(betweenM[2]));
    } else {
      const underM = lower.match(/(?:under|below|less than|upto|up to|within|max|budget)\s*[₹rs.\s]*(\d{2,6})/i);
      if (underM) maxBudget = Number(underM[1]);
      const aboveM = lower.match(/(?:above|over|more than|min|starting from)\s*[₹rs.\s]*(\d{2,6})/i);
      if (aboveM) minBudget = Number(aboveM[1]);
    }

    // 1. Safe Math Expression Evaluation (for quick price/discount questions like "14999 - 2000")
    const mathMatch = lower.match(/^\s*(\d+(?:\.\d+)?)\s*([+\-*/])\s*(\d+(?:\.\d+)?)\s*\??\s*$/);
    if (mathMatch) {
      const a = Number(mathMatch[1]);
      const op = mathMatch[2];
      const b = Number(mathMatch[3]);
      const res = op === '+' ? a + b : op === '-' ? a - b : op === '*' ? a * b : b !== 0 ? a / b : 'undefined';
      return { text: `The result of ${a} ${op} ${b} is ${res}. Let me know if you want me to find products around that budget!` };
    }

    // 2. Order Tracking, Status, Cancellation & Invoice
    const idMatch = q.match(/SS-\d{8}-\d{4}/i);
    if (idMatch || /\b(track|order status|my order|latest order|shipment|where is|cancel.*order|invoice|receipt|billing|ऑर्डर|ट्रैक|ஆர்டர்|ഓർഡർ|ఆర్డర్|آرڈر|pedido|commande)\b/i.test(lower)) {
      const targetOrder = idMatch
        ? orders.find((o) => o.id.toLowerCase() === idMatch[0].toLowerCase())
        : (user ? orders.find((o) => o.userId === user.id || o.customerEmail === user.email) : orders[0]) || orders[0];

      if (targetOrder) {
        const itemsText = (targetOrder.items || []).map((it) => `${it.quantity}× ${it.name}${it.variantText ? ` (${it.variantText})` : ''}`).join(', ');
        return {
          text: `Order ${targetOrder.id} is "${targetOrder.status}" (${formatCurrency(targetOrder.total)} via ${targetOrder.paymentMethod}, placed ${SS.utils.formatDate(targetOrder.createdAt)}). Items: ${itemsText}. Orders in Confirmed or Packed state can be cancelled anytime in My Orders to restore stock automatically.`,
          links: [
            { label: `Track ${targetOrder.id} →`, href: `#tracking?id=${encodeURIComponent(targetOrder.id)}` },
            { label: 'View All Orders', href: '#orders' },
          ],
        };
      }
      return {
        text: 'No matching Order ID was found in your local browser history yet. Once you complete a checkout, it will appear in My Orders with 5-step live tracking and printable invoices.',
        links: [{ label: 'Open My Orders →', href: '#orders' }],
      };
    }

    // 3. Live Cart & Checkout Questions
    if (/\b(my cart|in cart|cart total|in my bag|checkout|payment|upi|cod|cash on delivery|card pay|emi|free shipping|delivery fee|delivery charge|tax|gst|how to pay|how to order)\b/i.test(lower)) {
      const summary = SS.utils.calculateCartTotals(cart, products, SS.storage.getAppliedCoupon(), coupons, SS.cart.getCalculationOptions());
      const freeRem = Math.max(0, summary.freeDeliveryThreshold - summary.subtotal);
      const cartMsg = summary.itemCount > 0
        ? `Your cart currently has ${summary.itemCount} item(s) totaling ${formatCurrency(summary.subtotal)} (${freeRem === 0 ? 'FREE standard delivery unlocked' : `add ${formatCurrency(freeRem)} more or apply FREESHIP for free shipping`}).`
        : 'Your cart is currently empty.';
      return {
        text: `${cartMsg} At checkout, ShopSphere supports UPI Demo, Simulated Card Pay, and Cash on Delivery (COD), plus promo coupons, gift cards, and Loyalty Points redemption (₹999+ ships free in 2–4 days).`,
        links: [
          { label: summary.itemCount > 0 ? 'Go to Cart →' : 'Browse Catalog →', href: summary.itemCount > 0 ? '#cart' : '#shop' },
          { label: 'Proceed to Checkout', href: '#checkout' },
        ],
      };
    }

    // 4. Virtual Try-On / Photo Visualizer Help
    if (/\b(try on|try-on|visualiz|photo|picture on me|look on me|camera|webcam|preview on|fit on me|upload pic)\b/i.test(lower)) {
      return {
        text: 'You can preview ANY item (shoes, dresses, sunglasses, watches, accessories, home decor, beauty, fitness gear, or books) on your own uploaded photo, webcam capture, or studio presets! Click the "Visualize / Try On" button on any product card or product detail page, adjust position, scale, rotation, and toggle Auto Cutout.',
        links: [
          { label: 'Try on Sneakers Now →', href: '#product?id=p5' },
          { label: 'Browse All 350 Items', href: '#shop' },
        ],
      };
    }

    // 5. Multilingual / Theme / Account / Admin Features
    if (/\b(language|multilingual|tamil|malayalam|telugu|urdu|hindi|spanish|french|translate|rtl|dark mode|light mode|theme|admin|analytics|dashboard|login|register|sign in|account|sign up|forgot password)\b/i.test(lower)) {
      return {
        text: 'ShopSphere supports 8 full-page languages (English, Hindi, Tamil, Malayalam, Telugu, Urdu RTL, Spanish, French) via the top language selector, Light/Dark mode toggle, Intro Gate login/registration (or Browse as Guest), and a 9-section Admin 2.0 Analytics Dashboard with real LocalStorage event tracking.',
        links: [
          { label: 'Open Welcome & Sign In →', href: '#intro' },
          { label: 'Admin 2.0 Console', href: '#admin' },
        ],
      };
    }

    // 6. Coupons, Deals, Loyalty, Gift Cards & Referrals
    if (/\b(coupon|promo|discount|offer|code|deal|voucher|sale|cheaper|save money|कूपन|छूट|கூப்பன்|കൂപ്പൺ|కూపన్|کوپن|cupón|promo)\b/i.test(lower)) {
      const activeList = coupons.filter((c) => c.active !== false).map((c) => `${c.code} (${c.description})`).join(' • ');
      return {
        text: `Active promo codes: ${activeList}. Orders ≥ ₹999 ship free, and sample Gift Card GIFT-SS-500 works directly in Cart!`,
        links: [
          { label: 'Apply in Cart →', href: '#cart' },
          { label: 'Digital Gift Cards', href: '#gift-cards' },
        ],
      };
    }

    if (/\b(loyalty|point|reward|referral|invite|gift card|gift balance)\b/i.test(lower)) {
      const pts = user ? user.loyaltyPoints || 0 : 0;
      const ref = user?.referralCode || 'AARAV-SS10';
      return {
        text: user
          ? `You have ${pts} Loyalty Points (redeemable 1 pt = ₹1 at checkout) and your referral code is ${ref} (+150 pts per invited friend). Demo Gift Card: GIFT-SS-500.`
          : 'Sign in to earn 1 Loyalty Point per ₹50 spent, share referral codes (+150 pts per signup), and redeem Gift Cards like GIFT-SS-500.',
        links: [
          { label: user ? 'View Loyalty & Referrals →' : 'Sign In / Register →', href: user ? '#profile' : '#auth' },
          { label: 'Gift Cards', href: '#gift-cards' },
        ],
      };
    }

    // 7. Returns, Warranty, Privacy & Customer Support
    if (/\b(return|refund|warranty|guarantee|broken|damaged|replace|exchange|help|support|contact|ticket|faq|complaint|privacy|security|safe)\b/i.test(lower)) {
      return {
        text: 'ShopSphere offers instant 1-click cancellation on Confirmed/Packed orders (automatically restoring inventory), manufacturer demo warranties (6 months to 3 years depending on SKU), and local Support Tickets in Help & Support. All data stays strictly in your browser LocalStorage with zero third-party card collection.',
        links: [
          { label: 'Help & Support Center →', href: '#support' },
          { label: 'My Orders', href: '#orders' },
        ],
      };
    }

    // 8. Category List Query ("what categories do you have", "what do you sell")
    if (/\b(categories|departments|what do you sell|all categories|catalog size|how many products|total items)\b/i.test(lower)) {
      const catSummary = categories.map((c) => `${c.name} (${products.filter((p) => p.category === c.name).length})`).join(', ');
      return {
        text: `We carry ${products.length} curated products across ${categories.length} departments: ${catSummary}. You can filter by multi-category, brand, rating, discount, price range, or try items on visually!`,
        links: [{ label: `Browse All ${products.length} Products →`, href: '#shop' }],
      };
    }

    // 9. Product-Specific Attribute / Superlative / Search Queries
    const wantsCheap = /\b(cheapest|lowest price|budget|affordable|inexpensive)\b/i.test(lower);
    const wantsExpensive = /\b(expensive|costliest|premium|flagship|highest price)\b/i.test(lower);
    const wantsTopRated = /\b(highest rated|top rated|best rating|most popular|best seller|trending)\b/i.test(lower);
    const matched = scoreProducts(lower, products, maxBudget, minBudget);

    if (matched.length > 0) {
      let picked = matched;
      if (wantsCheap) picked = [...matched].sort((a, b) => a.price - b.price);
      else if (wantsExpensive) picked = [...matched].sort((a, b) => b.price - a.price);
      else if (wantsTopRated) picked = [...matched].sort((a, b) => b.rating - a.rating || b.soldCount - a.soldCount);

      const primary = picked[0];
      const top3 = picked.slice(0, 3);

      // Check if user is asking a specific question about specs, stock, reviews, sizes/variants, or comparison
      if (/\b(spec|specs|specification|battery|weight|material|size|sizes|color|variant|variants|finish|edition|feature|features|made of|detail)\b/i.test(lower)) {
        const specsList = Object.entries(primary.specs || {}).map(([k, v]) => `${k}: ${v}`).join(' • ');
        const varText = (primary.variants || []).map((v) => `${v.name}: ${(v.options || []).map((o) => (typeof o === 'string' ? o : o.label)).join('/')}`).join(' | ');
        return {
          text: `For ${primary.name} (${formatCurrency(primary.price)}): ${specsList || primary.description}${varText ? `. Options: ${varText}` : ''}.`,
          products: [primary],
          links: [{ label: `Inspect ${primary.name} →`, href: `#product?id=${encodeURIComponent(primary.id)}` }],
        };
      }

      if (/\b(stock|available|availability|in stock|left|inventory)\b/i.test(lower)) {
        return {
          text: `${primary.name} by ${primary.brand} currently has ${primary.stock > 0 ? `${primary.stock} unit(s) in stock` : '0 units (Out of Stock — subscribe to Back-in-Stock Alerts on its product page)'} priced at ${formatCurrency(primary.price)}.`,
          products: [primary],
        };
      }

      if (/\b(review|reviews|rating|good|worth)\b/i.test(lower)) {
        const firstRev = (primary.reviews || [])[0];
        return {
          text: `${primary.name} holds a ${primary.rating.toFixed(1)}★ rating across ${primary.reviewsCount} reviews.${firstRev ? ` Customer highlight (${firstRev.user}): "${firstRev.comment}"` : ''}`,
          products: top3,
        };
      }

      if (/\b(compare|versus|vs|difference)\b/i.test(lower) && top3.length >= 2) {
        return {
          text: `Comparing top matches: (1) ${top3[0].name} — ${formatCurrency(top3[0].price)}, ${top3[0].rating}★ (${top3[0].stock} left) vs (2) ${top3[1].name} — ${formatCurrency(top3[1].price)}, ${top3[1].rating}★. Click Compare Products to inspect every spec side by side!`,
          products: top3.slice(0, 2),
          links: [{ label: 'Open Comparison Tray →', href: '#compare' }],
        };
      }

      return {
        text: `Here ${top3.length === 1 ? 'is the closest match' : `are ${top3.length} top matches from ${matched.length} matching catalog items`}${maxBudget ? ` under ${formatCurrency(maxBudget)}` : ''}${minBudget ? ` from ${formatCurrency(minBudget)}` : ''}:`,
        products: top3,
        links: [{ label: 'Filter in Full Catalog →', href: `#shop?q=${encodeURIComponent(q.slice(0, 40))}` }],
      };
    }

    // 10. Superlative fallback across full catalog ("cheapest item", "most expensive", "top trending")
    if (wantsCheap || wantsExpensive || wantsTopRated || /\b(gift|present|surprise|someone|recommend|popular|trending|top|suggest|idea)\b/i.test(lower)) {
      const pool = products.filter((p) => p.stock > 0 && (!maxBudget || p.price <= maxBudget) && (!minBudget || p.price >= minBudget));
      const sorted = wantsCheap
        ? [...pool].sort((a, b) => a.price - b.price)
        : wantsExpensive
          ? [...pool].sort((a, b) => b.price - a.price)
          : [...pool].sort((a, b) => (b.soldCount || 0) - (a.soldCount || 0));
      const top3 = sorted.slice(0, 3);
      return {
        text: wantsCheap
          ? `Here are our best-value picks${maxBudget ? ` under ${formatCurrency(maxBudget)}` : ''}:`
          : wantsExpensive
            ? 'Here are our flagship premium picks:'
            : `Here are top-rated picks across ShopSphere${maxBudget ? ` under ${formatCurrency(maxBudget)}` : ''}:`,
        products: top3,
      };
    }

    // 11. Conversational & Open-Ended General Questions (greetings, thanks, sizing/care/decor/who are you/etc.)
    if (/^(hi|hello|hey|namaste|vanakkam|namaskaram|salaam|hola|bonjour|good morning|good evening)\b/i.test(lower)) {
      return {
        text: getWelcomeMessage(),
        links: [
          { label: 'Explore Storefront →', href: '#home' },
          { label: 'Browse All Products', href: '#shop' },
        ],
      };
    }

    if (/\b(thank|thanks|thx|awesome|great|nice|cool|helpful)\b/i.test(lower)) {
      return { text: 'You are very welcome! Ask anytime if you want product recommendations, order updates, promo codes, or to try items on visually.' };
    }

    if (/\b(who are you|what are you|your name|what can you do|ai|bot)\b/i.test(lower)) {
      return {
        text: `I am the ShopSphere 2.0 Assistant! I have instant access to all ${products.length} catalog products, live inventory, specs, customer reviews, your cart, orders, gift cards, promo codes, and the Virtual Try-On visualizer.`,
      };
    }

    // Topic-aware general advisory fallback (never gives a dead-end "I don't know")
    const popular = [...products].filter((p) => p.stock > 0).sort((a, b) => b.soldCount - a.soldCount).slice(0, 3);
    return {
      text: `Great question about "${q}"! While I work strictly locally inside ShopSphere (covering ${products.length} products across 7 categories, orders, promo codes WELCOME10/SAVE200/FREESHIP, Virtual Try-On, and 8 languages), you can explore our top-rated items below or open Help & Support for custom inquiries.`,
      products: popular,
      links: [
        { label: 'Browse Full Catalog →', href: '#shop' },
        { label: 'Help & Support', href: '#support' },
      ],
    };
  }

  function renderMessages() {
    const listEl = document.getElementById('ss-chat-messages');
    if (!listEl) return;

    let history = loadHistory();
    if (history === null) {
      // First-time open before any conversation
      history = [{ role: 'bot', text: getWelcomeMessage(), ts: new Date().toISOString() }];
      saveHistory(history);
    }

    const { escapeHTML, formatCurrency, safeImageSrc, getImgFallbackAttr } = SS.utils;
    const lang = SS.i18n?.getLang() || 'en';

    if (history.length === 0) {
      listEl.innerHTML = `
        <div id="ss-chat-empty-state" class="h-full min-h-[180px] flex flex-col items-center justify-center text-center p-4 space-y-2 text-slate-500 dark:text-slate-400">
          <div class="w-10 h-10 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-600 flex items-center justify-center font-bold">✓</div>
          <p class="text-xs sm:text-sm font-semibold">${escapeHTML(CLEARED_BANNER[lang] || CLEARED_BANNER.en)}</p>
        </div>
      `;
      return;
    }

    listEl.innerHTML = history
      .map((msg) => {
        if (msg.role === 'user') {
          return `
            <div class="flex justify-end">
              <div class="max-w-[82%] px-3.5 py-2.5 rounded-2xl rounded-br-sm bg-slate-900 dark:bg-blue-600 text-white text-xs sm:text-sm leading-relaxed shadow-sm">
                ${escapeHTML(msg.text)}
              </div>
            </div>`;
        }
        return `
          <div class="flex justify-start">
            <div class="max-w-[90%] space-y-2">
              <div class="px-3.5 py-2.5 rounded-2xl rounded-bl-sm bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-100 text-xs sm:text-sm leading-relaxed">
                ${escapeHTML(msg.text)}
              </div>
              ${
                Array.isArray(msg.products) && msg.products.length > 0
                  ? `<div class="space-y-1.5">
                      ${msg.products
                        .map(
                          (p) => `
                        <a href="#product?id=${encodeURIComponent(p.id)}" class="flex items-center gap-2.5 p-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-blue-500 transition shadow-sm">
                          <img src="${escapeHTML(safeImageSrc(p.images?.[0]))}" alt="${escapeHTML(p.name)}" ${getImgFallbackAttr()} class="w-10 h-10 object-contain rounded-lg bg-slate-50 dark:bg-slate-800 p-0.5 shrink-0"/>
                          <div class="min-w-0 flex-1">
                            <div class="text-xs font-bold text-slate-900 dark:text-white truncate">${escapeHTML(p.name)}</div>
                            <div class="text-[11px] text-slate-500">${escapeHTML(p.brand)} • <strong class="text-blue-600 dark:text-blue-400">${formatCurrency(p.price)}</strong></div>
                          </div>
                        </a>`
                        )
                        .join('')}
                    </div>`
                  : ''
              }
              ${
                Array.isArray(msg.links) && msg.links.length > 0
                  ? `<div class="flex flex-wrap gap-1.5">
                      ${msg.links
                        .map(
                          (lnk) => `<a href="${escapeHTML(lnk.href)}" class="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 text-[11px] font-bold hover:bg-blue-100 transition">${escapeHTML(lnk.label)}</a>`
                        )
                        .join('')}
                    </div>`
                  : ''
              }
            </div>
          </div>`;
      })
      .join('');

    listEl.scrollTop = listEl.scrollHeight;
  }

  function sendUserMessage(text) {
    const clean = (text || '').trim();
    if (!clean) return;
    wasCleared = false;
    let history = loadHistory();
    if (!Array.isArray(history)) history = [];
    history.push({ role: 'user', text: clean, ts: new Date().toISOString() });
    const reply = buildBotReply(clean);
    history.push({
      role: 'bot',
      text: reply.text,
      products: reply.products || [],
      links: reply.links || [],
      ts: new Date().toISOString(),
    });
    saveHistory(history);
    renderMessages();
  }

  function toggleChat(forceState = null) {
    const panel = document.getElementById('ss-chatbot-panel');
    if (!panel) return;
    isOpen = forceState !== null ? Boolean(forceState) : !isOpen;
    panel.classList.toggle('hidden', !isOpen);
    if (isOpen) {
      renderMessages();
      document.getElementById('ss-chat-input')?.focus();
    }
  }

  function refreshLanguage() {
    const titleEl = document.getElementById('ss-chat-title');
    const subEl = document.getElementById('ss-chat-subtitle');
    const inpEl = document.getElementById('ss-chat-input');
    const sendEl = document.getElementById('ss-chat-send');
    if (titleEl) titleEl.textContent = SS.i18n.t('chat_title');
    if (subEl) subEl.textContent = SS.i18n.t('chat_subtitle');
    if (inpEl) inpEl.setAttribute('placeholder', SS.i18n.t('chat_placeholder'));
    if (sendEl) sendEl.textContent = SS.i18n.t('chat_send');
    if (isOpen && !wasCleared) renderMessages();
  }

  function init() {
    const toggleBtn = document.getElementById('ss-chatbot-toggle');
    const closeBtn = document.getElementById('ss-chatbot-close');
    const clearBtn = document.getElementById('ss-chat-clear');
    const form = document.getElementById('ss-chatbot-form');
    const input = document.getElementById('ss-chat-input');

    toggleBtn?.addEventListener('click', () => toggleChat());
    closeBtn?.addEventListener('click', () => toggleChat(false));
    clearBtn?.addEventListener('click', clearConversation);

    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      if (!input) return;
      const val = input.value.trim();
      if (!val) return;
      input.value = '';
      sendUserMessage(val);
    });

    document.querySelectorAll('[data-chat-chip]').forEach((btn) =>
      btn.addEventListener('click', () => {
        if (!isOpen) toggleChat(true);
        sendUserMessage(btn.dataset.chatChip);
      })
    );

    refreshLanguage();
  }

  SS.chatbot = {
    init,
    toggleChat,
    sendUserMessage,
    clearConversation,
    buildBotReply,
    refreshLanguage,
  };
})((window.ShopSphere = window.ShopSphere || {}));
