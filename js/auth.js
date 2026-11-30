/**
 * ShopSphere — Demo Authentication, User Profile, Loyalty Points & Referral Program
 * NOTE: Frontend demo authentication stored in LocalStorage only (not secure production auth).
 */
(function (SS) {
  'use strict';

  function getCurrentUser() {
    const uid = SS.storage.getCurrentUserId();
    if (!uid) return null;
    return SS.storage.getUsers().find((u) => u.id === uid) || null;
  }

  function isAdmin() {
    const user = getCurrentUser();
    return Boolean(user && user.role === 'admin');
  }

  function getLoyaltyTier(points) {
    const p = Number(points) || 0;
    if (p >= 1000) return { name: 'Platinum', color: 'bg-blue-600 text-white' };
    if (p >= 500) return { name: 'Gold', color: 'bg-amber-500 text-slate-950' };
    return { name: 'Member', color: 'bg-slate-700 text-white' };
  }

  function login(email, password) {
    const cleanEmail = (email || '').trim().toLowerCase();
    const users = SS.storage.getUsers();
    const user = users.find((u) => u.email.toLowerCase() === cleanEmail && u.password === password);
    if (!user) {
      SS.utils.showToast('Invalid email or password for demo account.', 'error');
      return null;
    }
    SS.storage.setCurrentUserId(user.id);
    SS.app?.updateHeaderUser();
    SS.utils.showToast(`Signed in as ${user.name}.`, 'success');
    return user;
  }

  function register({ name, email, phone, password, referralCode = '' }) {
    const cleanEmail = (email || '').trim().toLowerCase();
    const users = SS.storage.getUsers();
    if (users.some((u) => u.email.toLowerCase() === cleanEmail)) {
      SS.utils.showToast('An account with this email already exists.', 'error');
      return null;
    }

    const newId = SS.utils.generateId('u');
    const cleanPrefix = (name || 'USER').replace(/[^A-Z0-9]/gi, '').slice(0, 5).toUpperCase() || 'SHOP';
    const generatedRefCode = `${cleanPrefix}-${Math.floor(100 + Math.random() * 900)}`;

    const cleanRefInput = (referralCode || '').trim().toUpperCase();
    const referrer = cleanRefInput
      ? users.find((u) => (u.referralCode || '').toUpperCase() === cleanRefInput)
      : null;

    const welcomePoints = referrer ? 150 : 50;
    const newUser = {
      id: newId,
      name: name.trim(),
      email: cleanEmail,
      phone: phone.trim(),
      password,
      role: 'customer',
      joinedAt: new Date().toISOString(),
      loyaltyPoints: welcomePoints,
      loyaltyHistory: [
        {
          id: SS.utils.generateId('pts'),
          points: welcomePoints,
          reason: referrer ? `Welcome + Referral Bonus (${cleanRefInput})` : 'New Account Welcome Bonus',
          date: new Date().toISOString(),
        },
      ],
      referralCode: generatedRefCode,
      addresses: [],
    };
    users.push(newUser);
    SS.storage.saveUsers(users);

    if (referrer) {
      SS.storage.awardLoyaltyPoints(referrer.id, 150, `Referral reward: ${cleanEmail}`);
      const refs = SS.storage.getReferrals();
      refs.unshift({
        id: SS.utils.generateId('ref'),
        referrerUserId: referrer.id,
        code: referrer.referralCode,
        referredEmail: cleanEmail,
        status: 'Reward Credited',
        pointsAwarded: 150,
        createdAt: new Date().toISOString(),
      });
      SS.storage.saveReferrals(refs);
    }

    SS.storage.setCurrentUserId(newUser.id);
    SS.storage.addNotification('Welcome to ShopSphere!', `Account created for ${newUser.name}. You earned ${welcomePoints} Loyalty Points!`, 'success');
    SS.app?.updateHeaderUser();
    SS.app?.updateHeaderBadges();
    SS.utils.showToast(`Welcome, ${newUser.name}! +${welcomePoints} Loyalty Points awarded.`, 'success');
    return newUser;
  }

  function logout() {
    SS.storage.setCurrentUserId(null);
    SS.app?.updateHeaderUser();
    SS.utils.showToast('Signed out successfully.', 'info');
    SS.app?.navigate('home');
  }

  function updateProfile({ name, phone }) {
    const user = getCurrentUser();
    if (!user) return false;
    const users = SS.storage.getUsers();
    const idx = users.findIndex((u) => u.id === user.id);
    if (idx === -1) return false;
    users[idx] = { ...users[idx], name: name.trim(), phone: phone.trim() };
    SS.storage.saveUsers(users);
    SS.app?.updateHeaderUser();
    SS.utils.showToast('Profile information updated.', 'success');
    return true;
  }

  function saveAddress(addressObj, editId = null) {
    const user = getCurrentUser();
    if (!user) return false;
    const users = SS.storage.getUsers();
    const idx = users.findIndex((u) => u.id === user.id);
    if (idx === -1) return false;

    const addresses = [...(users[idx].addresses || [])];
    if (addressObj.isDefault) {
      addresses.forEach((a) => (a.isDefault = false));
    }

    if (editId) {
      const aIdx = addresses.findIndex((a) => a.id === editId);
      if (aIdx !== -1) addresses[aIdx] = { ...addressObj, id: editId };
    } else {
      addresses.push({
        ...addressObj,
        id: SS.utils.generateId('addr'),
        isDefault: addresses.length === 0 || Boolean(addressObj.isDefault),
      });
    }

    users[idx].addresses = addresses;
    SS.storage.saveUsers(users);
    SS.utils.showToast(editId ? 'Address updated.' : 'Shipping address added.', 'success');
    return true;
  }

  function deleteAddress(addressId) {
    const user = getCurrentUser();
    if (!user) return;
    const users = SS.storage.getUsers();
    const idx = users.findIndex((u) => u.id === user.id);
    if (idx === -1) return;
    users[idx].addresses = (users[idx].addresses || []).filter((a) => a.id !== addressId);
    if (users[idx].addresses.length > 0 && !users[idx].addresses.some((a) => a.isDefault)) {
      users[idx].addresses[0].isDefault = true;
    }
    SS.storage.saveUsers(users);
    SS.utils.showToast('Address deleted.', 'info');
    SS.app?.refreshCurrentView();
  }

  function setDefaultAddress(addressId) {
    const user = getCurrentUser();
    if (!user) return;
    const users = SS.storage.getUsers();
    const idx = users.findIndex((u) => u.id === user.id);
    if (idx === -1) return;
    users[idx].addresses = (users[idx].addresses || []).map((a) => ({ ...a, isDefault: a.id === addressId }));
    SS.storage.saveUsers(users);
    SS.utils.showToast('Default shipping address updated.', 'success');
    SS.app?.refreshCurrentView();
  }

  function renderAuthView(container) {
    const current = getCurrentUser();
    if (current) {
      SS.app?.navigate('profile');
      return;
    }

    container.innerHTML = `
      <section class="w-full px-4 sm:px-6 lg:px-10 xl:px-12 py-10 animate-view">
        <div class="mb-6 rounded-2xl bg-blue-50 dark:bg-blue-950/40 border border-blue-200 dark:border-blue-800 p-4 flex items-start gap-3">
          <svg class="w-5 h-5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"/></svg>
          <div class="text-xs sm:text-sm text-slate-700 dark:text-slate-200">
            <strong>Frontend Demo Authentication:</strong> Accounts and sessions are persisted locally in your browser's <code class="font-mono font-semibold">LocalStorage</code> for demonstration purposes only — not secure production authentication.
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-xl overflow-hidden">
          <div class="lg:col-span-5 bg-slate-900 text-white p-8 flex flex-col justify-between">
            <div>
              <span class="inline-flex px-3 py-1 rounded-full bg-blue-600/25 border border-blue-400/30 text-xs font-bold tracking-wider uppercase text-blue-200">ShopSphere Access</span>
              <h1 class="mt-4 text-3xl font-extrabold leading-tight">Sign in or Create a Demo Account</h1>
              <p class="mt-3 text-sm text-slate-300 leading-relaxed">Save shipping addresses, earn Loyalty Points, share your referral code, track orders, or explore the Admin Analytics Dashboard.</p>
            </div>

            <div class="mt-8 space-y-3">
              <p class="text-xs font-bold uppercase tracking-wider text-blue-300">One-Click Demo Credentials</p>
              <button type="button" id="demo-login-customer" class="w-full p-3.5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-left transition">
                <div class="flex items-center justify-between">
                  <span class="text-sm font-bold">Demo Customer (Aarav Patel)</span>
                  <span class="text-xs px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 font-semibold">Customer</span>
                </div>
                <div class="text-xs text-slate-300 mt-1">aarav@shopsphere.demo / demo123</div>
              </button>
              <button type="button" id="demo-login-admin" class="w-full p-3.5 rounded-2xl bg-white/10 hover:bg-white/15 border border-white/15 text-left transition">
                <div class="flex items-center justify-between">
                  <span class="text-sm font-bold">Demo Store Admin</span>
                  <span class="text-xs px-2 py-0.5 rounded-md bg-blue-500/25 text-blue-200 font-semibold">Admin</span>
                </div>
                <div class="text-xs text-slate-300 mt-1">admin@shopsphere.demo / admin123</div>
              </button>
            </div>
          </div>

          <div class="lg:col-span-7 p-6 sm:p-10">
            <div class="flex border-b border-slate-200 dark:border-slate-800 mb-6">
              <button type="button" id="tab-login" class="pb-3 px-4 text-sm font-bold border-b-2 border-blue-600 text-blue-600">Sign In</button>
              <button type="button" id="tab-register" class="pb-3 px-4 text-sm font-bold border-b-2 border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200">Create Account</button>
            </div>

            <form id="auth-login-form" class="space-y-4">
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Email Address</label>
                <input id="login-email" type="email" required placeholder="you@example.com" class="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-600 outline-none"/>
              </div>
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Password</label>
                <input id="login-password" type="password" required placeholder="••••••••" class="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-600 outline-none"/>
              </div>
              <button type="submit" class="w-full py-3.5 rounded-xl bg-slate-900 dark:bg-blue-600 hover:bg-blue-600 text-white font-bold shadow-md transition">Sign In to ShopSphere</button>
            </form>

            <form id="auth-register-form" class="space-y-4 hidden">
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Full Name</label>
                  <input id="reg-name" type="text" required minlength="2" placeholder="Your Full Name" class="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-600 outline-none"/>
                </div>
                <div>
                  <label class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Phone (10 digits)</label>
                  <input id="reg-phone" type="tel" required pattern="[0-9]{10}" placeholder="9876543210" class="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-600 outline-none"/>
                </div>
              </div>
              <div>
                <label class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Email Address</label>
                <input id="reg-email" type="email" required placeholder="you@example.com" class="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-600 outline-none"/>
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Demo Password (min 6 chars)</label>
                  <input id="reg-password" type="password" required minlength="6" placeholder="Create password" class="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm focus:ring-2 focus:ring-blue-600 outline-none"/>
                </div>
                <div>
                  <label class="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">Referral Code (Optional)</label>
                  <input id="reg-referral" type="text" placeholder="e.g. AARAV-SS10" class="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm uppercase focus:ring-2 focus:ring-blue-600 outline-none"/>
                </div>
              </div>
              <button type="submit" class="w-full py-3.5 rounded-xl bg-slate-900 dark:bg-blue-600 hover:bg-blue-600 text-white font-bold shadow-md transition">Create Demo Account</button>
            </form>
          </div>
        </div>
      </section>
    `;

    const tabLogin = document.getElementById('tab-login');
    const tabReg = document.getElementById('tab-register');
    const loginForm = document.getElementById('auth-login-form');
    const regForm = document.getElementById('auth-register-form');

    tabLogin?.addEventListener('click', () => {
      loginForm.classList.remove('hidden');
      regForm.classList.add('hidden');
      tabLogin.classList.add('border-blue-600', 'text-blue-600');
      tabLogin.classList.remove('border-transparent', 'text-slate-500');
      tabReg.classList.remove('border-blue-600', 'text-blue-600');
      tabReg.classList.add('border-transparent', 'text-slate-500');
    });

    tabReg?.addEventListener('click', () => {
      regForm.classList.remove('hidden');
      loginForm.classList.add('hidden');
      tabReg.classList.add('border-blue-600', 'text-blue-600');
      tabReg.classList.remove('border-transparent', 'text-slate-500');
      tabLogin.classList.remove('border-blue-600', 'text-blue-600');
      tabLogin.classList.add('border-transparent', 'text-slate-500');
    });

    loginForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const email = document.getElementById('login-email').value;
      const password = document.getElementById('login-password').value;
      const u = login(email, password);
      if (u) SS.app?.navigate(u.role === 'admin' ? 'admin' : 'profile');
    });

    regForm?.addEventListener('submit', (e) => {
      e.preventDefault();
      const name = document.getElementById('reg-name').value;
      const phone = document.getElementById('reg-phone').value;
      const email = document.getElementById('reg-email').value;
      const password = document.getElementById('reg-password').value;
      const referralCode = document.getElementById('reg-referral').value;
      const u = register({ name, phone, email, password, referralCode });
      if (u) SS.app?.navigate('profile');
    });

    document.getElementById('demo-login-customer')?.addEventListener('click', () => {
      if (login('aarav@shopsphere.demo', 'demo123')) SS.app?.navigate('profile');
    });
    document.getElementById('demo-login-admin')?.addEventListener('click', () => {
      if (login('admin@shopsphere.demo', 'admin123')) SS.app?.navigate('admin');
    });
  }

  function openAddressModal(existing = null) {
    const { escapeHTML, openModal, closeModal } = SS.utils;
    openModal(`
      <div class="p-6">
        <div class="flex items-center justify-between mb-4">
          <h3 class="text-lg font-extrabold">${existing ? 'Edit Shipping Address' : 'Add New Shipping Address'}</h3>
          <button type="button" id="addr-modal-close" class="p-1.5 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">✕</button>
        </div>
        <form id="addr-modal-form" class="space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Label</label>
              <input id="addr-label" type="text" required value="${escapeHTML(existing?.label || 'Home')}" placeholder="Home / Work" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"/>
            </div>
            <div>
              <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Full Name</label>
              <input id="addr-fullname" type="text" required value="${escapeHTML(existing?.fullName || '')}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"/>
            </div>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Phone (10 digits)</label>
              <input id="addr-phone" type="tel" required pattern="[0-9]{10}" value="${escapeHTML(existing?.phone || '')}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"/>
            </div>
            <div>
              <label class="block text-xs font-bold uppercase text-slate-500 mb-1">PIN Code (6 digits)</label>
              <input id="addr-pin" type="text" required pattern="[0-9]{6}" value="${escapeHTML(existing?.pinCode || '')}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"/>
            </div>
          </div>
          <div>
            <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Street Address</label>
            <textarea id="addr-line" rows="2" required class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm">${escapeHTML(existing?.address || '')}</textarea>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label class="block text-xs font-bold uppercase text-slate-500 mb-1">City</label>
              <input id="addr-city" type="text" required value="${escapeHTML(existing?.city || '')}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"/>
            </div>
            <div>
              <label class="block text-xs font-bold uppercase text-slate-500 mb-1">State</label>
              <input id="addr-state" type="text" required value="${escapeHTML(existing?.state || '')}" class="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"/>
            </div>
          </div>
          <label class="inline-flex items-center gap-2 text-sm font-medium cursor-pointer">
            <input id="addr-default" type="checkbox" ${existing?.isDefault ? 'checked' : ''} class="rounded accent-blue-600"/>
            <span>Set as default shipping address</span>
          </label>
          <div class="flex justify-end gap-3 pt-2">
            <button type="button" id="addr-cancel" class="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-semibold">Cancel</button>
            <button type="submit" class="px-5 py-2 rounded-xl bg-blue-600 text-white text-sm font-bold hover:bg-blue-700 transition">Save Address</button>
          </div>
        </form>
      </div>
    `, 'max-w-lg');

    document.getElementById('addr-modal-close')?.addEventListener('click', closeModal);
    document.getElementById('addr-cancel')?.addEventListener('click', closeModal);
    document.getElementById('addr-modal-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      saveAddress(
        {
          label: document.getElementById('addr-label').value,
          fullName: document.getElementById('addr-fullname').value,
          phone: document.getElementById('addr-phone').value,
          pinCode: document.getElementById('addr-pin').value,
          address: document.getElementById('addr-line').value,
          city: document.getElementById('addr-city').value,
          state: document.getElementById('addr-state').value,
          isDefault: document.getElementById('addr-default').checked,
        },
        existing?.id || null
      );
      closeModal();
      SS.app?.refreshCurrentView();
    });
  }

  function renderProfileView(container) {
    const user = getCurrentUser();
    if (!user) {
      SS.app?.navigate('auth');
      return;
    }

    const { escapeHTML, formatDate, formatCurrency } = SS.utils;
    const myOrders = SS.storage.getOrders().filter((o) => o.userId === user.id || o.customerEmail === user.email);
    const wishlistCount = SS.storage.getWishlist().length;
    const points = Number(user.loyaltyPoints) || 0;
    const tier = getLoyaltyTier(points);
    const myReferrals = SS.storage.getReferrals().filter((r) => r.referrerUserId === user.id);
    const refCode = user.referralCode || `SS-${user.id.toUpperCase()}`;
    const initials = user.name
      .split(' ')
      .map((s) => s[0])
      .slice(0, 2)
      .join('')
      .toUpperCase();

    container.innerHTML = `
      <section class="w-full px-4 sm:px-6 lg:px-10 xl:px-12 py-8 animate-view space-y-8">
        <!-- Header Card -->
        <div class="bg-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-lg flex flex-wrap items-center justify-between gap-6">
          <div class="flex items-center gap-4">
            <div class="w-16 h-16 rounded-2xl bg-blue-600 flex items-center justify-center text-2xl font-extrabold">${escapeHTML(initials)}</div>
            <div>
              <div class="flex flex-wrap items-center gap-2">
                <h1 class="text-2xl font-extrabold">${escapeHTML(user.name)}</h1>
                <span class="px-2.5 py-0.5 rounded-full bg-white/15 text-xs font-bold uppercase">${escapeHTML(user.role)} Demo</span>
                <span class="px-2.5 py-0.5 rounded-full text-xs font-bold ${tier.color}">${tier.name} • ${points} pts</span>
              </div>
              <p class="text-sm text-slate-300 mt-0.5">${escapeHTML(user.email)} • Member since ${formatDate(user.joinedAt)}</p>
            </div>
          </div>
          <div class="flex flex-wrap gap-3">
            ${user.role === 'admin' ? `<button data-nav="admin" class="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-sm font-bold transition">Open Admin Dashboard</button>` : ''}
            <button data-nav="orders" class="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-sm font-semibold transition">My Orders (${myOrders.length})</button>
            <button data-nav="wishlist" class="px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-sm font-semibold transition">Wishlist (${wishlistCount})</button>
            <button id="profile-logout-btn" class="px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-sm font-bold transition">Sign Out</button>
          </div>
        </div>

        <!-- Loyalty Points & Referral Program -->
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
            <div class="flex items-center justify-between gap-4 mb-4">
              <div>
                <span class="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">Loyalty Rewards</span>
                <h2 class="text-xl font-extrabold mt-0.5">${points} Points Available</h2>
              </div>
              <div class="text-right">
                <div class="text-xs text-slate-500">Redeemable Value</div>
                <div class="text-lg font-extrabold text-emerald-600">${formatCurrency(points)}</div>
              </div>
            </div>
            <p class="text-xs text-slate-500 dark:text-slate-400 mb-4">Earn 1 loyalty point for every ₹50 spent on confirmed orders. Redeem points directly in your Shopping Cart (1 pt = ₹1).</p>
            <div class="space-y-2 max-h-40 overflow-y-auto">
              ${
                (user.loyaltyHistory || []).length === 0
                  ? `<p class="text-xs text-slate-400">Complete an order to earn your first reward points.</p>`
                  : (user.loyaltyHistory || []).slice(0, 5).map(
                      (h) => `
                    <div class="flex items-center justify-between text-xs p-2.5 rounded-xl bg-slate-50 dark:bg-slate-800/60">
                      <span class="font-medium text-slate-700 dark:text-slate-200 truncate pr-2">${escapeHTML(h.reason)}</span>
                      <span class="font-extrabold shrink-0 ${h.points >= 0 ? 'text-emerald-600' : 'text-rose-500'}">${h.points >= 0 ? '+' : ''}${h.points} pts</span>
                    </div>`
                    ).join('')
              }
            </div>
          </div>

          <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm flex flex-col justify-between">
            <div>
              <span class="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">Referral Program</span>
              <h2 class="text-xl font-extrabold mt-0.5">Invite Friends &amp; Earn +150 Points</h2>
              <p class="text-xs text-slate-500 dark:text-slate-400 mt-1">Share your personal referral code. When a friend creates a demo account with it, both of you receive +150 Loyalty Points.</p>

              <div class="mt-4 flex flex-wrap items-center gap-2">
                <code id="prof-ref-code" class="px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 font-mono text-sm font-extrabold tracking-wider text-slate-900 dark:text-white">${escapeHTML(refCode)}</code>
                <button type="button" id="prof-copy-ref" class="px-4 py-2.5 rounded-xl bg-slate-900 dark:bg-blue-600 text-white text-xs font-bold hover:bg-blue-600 transition">Copy Code</button>
                <button type="button" id="prof-sim-ref" class="px-4 py-2.5 rounded-xl border border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-400 text-xs font-bold hover:bg-blue-50 dark:hover:bg-blue-950/30 transition">Simulate Friend Invite</button>
              </div>
            </div>

            <div class="mt-4 pt-4 border-t border-slate-100 dark:border-slate-800">
              <div class="flex justify-between text-xs font-bold text-slate-500 mb-2">
                <span>Referral Activity (${myReferrals.length})</span>
                <span>Earned: ${myReferrals.reduce((s, r) => s + (r.pointsAwarded || 0), 0)} pts</span>
              </div>
              ${
                myReferrals.length === 0
                  ? `<p class="text-xs text-slate-400">No referrals recorded yet.</p>`
                  : `<div class="space-y-1.5 max-h-24 overflow-y-auto">
                      ${myReferrals.map((r) => `<div class="flex justify-between text-xs"><span class="text-slate-600 dark:text-slate-300 truncate">${escapeHTML(r.referredEmail)}</span><span class="text-emerald-600 font-bold">+${r.pointsAwarded} pts</span></div>`).join('')}
                    </div>`
              }
            </div>
          </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div class="lg:col-span-5 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
            <h2 class="text-lg font-extrabold mb-4">Personal Information</h2>
            <form id="profile-edit-form" class="space-y-4">
              <div>
                <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Full Name</label>
                <input id="prof-name" type="text" required value="${escapeHTML(user.name)}" class="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"/>
              </div>
              <div>
                <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Email (Demo ID)</label>
                <input type="email" disabled value="${escapeHTML(user.email)}" class="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800/50 text-sm text-slate-500 cursor-not-allowed"/>
              </div>
              <div>
                <label class="block text-xs font-bold uppercase text-slate-500 mb-1">Phone Number</label>
                <input id="prof-phone" type="tel" required pattern="[0-9]{10}" value="${escapeHTML(user.phone || '')}" class="w-full px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 text-sm"/>
              </div>
              <button type="submit" class="w-full py-3 rounded-xl bg-slate-900 dark:bg-blue-600 hover:bg-blue-600 text-white font-bold text-sm transition">Save Changes</button>
            </form>
            <p class="mt-4 text-xs text-slate-400">Frontend demo authentication: data is saved to LocalStorage in this browser.</p>
          </div>

          <div class="lg:col-span-7 space-y-6">
            <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
              <div class="flex items-center justify-between mb-4">
                <h2 class="text-lg font-extrabold">Saved Shipping Addresses</h2>
                <button type="button" id="prof-add-addr" class="px-3.5 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 transition">+ Add Address</button>
              </div>
              ${
                (user.addresses || []).length === 0
                  ? `<p class="text-sm text-slate-500 py-4">No saved addresses yet. Add one for faster demo checkout.</p>`
                  : `<div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      ${user.addresses
                        .map(
                          (addr) => `
                        <div class="p-4 rounded-xl border ${addr.isDefault ? 'border-blue-500 bg-blue-50/40 dark:bg-blue-950/20' : 'border-slate-200 dark:border-slate-800'}">
                          <div class="flex items-center justify-between mb-1.5">
                            <span class="text-xs font-bold uppercase tracking-wider text-blue-600 dark:text-blue-400">${escapeHTML(addr.label)}</span>
                            ${addr.isDefault ? `<span class="px-2 py-0.5 rounded-full bg-blue-600 text-white text-[10px] font-bold">Default</span>` : ''}
                          </div>
                          <div class="font-bold text-sm">${escapeHTML(addr.fullName)}</div>
                          <p class="text-xs text-slate-600 dark:text-slate-300 mt-1">${escapeHTML(addr.address)}, ${escapeHTML(addr.city)}, ${escapeHTML(addr.state)} — ${escapeHTML(addr.pinCode)}</p>
                          <p class="text-xs text-slate-500 mt-1">Phone: ${escapeHTML(addr.phone)}</p>
                          <div class="mt-3 flex flex-wrap gap-3 text-xs font-semibold">
                            ${!addr.isDefault ? `<button type="button" data-addr-default="${escapeHTML(addr.id)}" class="text-blue-600 hover:underline">Set Default</button>` : ''}
                            <button type="button" data-addr-edit="${escapeHTML(addr.id)}" class="text-slate-600 dark:text-slate-300 hover:underline">Edit</button>
                            <button type="button" data-addr-del="${escapeHTML(addr.id)}" class="text-rose-600 hover:underline">Delete</button>
                          </div>
                        </div>`
                        )
                        .join('')}
                    </div>`
              }
            </div>

            <div class="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm">
              <div class="flex items-center justify-between mb-4">
                <h2 class="text-lg font-extrabold">Recent Order History</h2>
                <button data-nav="orders" class="text-xs font-bold text-blue-600 hover:underline">View All Orders →</button>
              </div>
              ${
                myOrders.length === 0
                  ? `<p class="text-sm text-slate-500">You haven't placed any orders yet.</p>`
                  : `<div class="space-y-3">
                      ${myOrders
                        .slice(0, 3)
                        .map(
                          (o) => `
                        <div class="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-xl border border-slate-100 dark:border-slate-800">
                          <div>
                            <div class="font-bold text-sm">${escapeHTML(o.id)}</div>
                            <div class="text-xs text-slate-500">${formatDate(o.createdAt)} • ${o.items.length} item(s) • ${escapeHTML(o.status)}</div>
                          </div>
                          <div class="flex items-center gap-3">
                            <span class="font-extrabold text-sm">${formatCurrency(o.total)}</span>
                            <a href="#tracking?id=${encodeURIComponent(o.id)}" class="px-3 py-1.5 rounded-lg bg-slate-100 dark:bg-slate-800 text-xs font-bold hover:bg-blue-600 hover:text-white transition">Track</a>
                          </div>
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

    document.getElementById('profile-logout-btn')?.addEventListener('click', logout);
    document.getElementById('profile-edit-form')?.addEventListener('submit', (e) => {
      e.preventDefault();
      updateProfile({
        name: document.getElementById('prof-name').value,
        phone: document.getElementById('prof-phone').value,
      });
    });

    document.getElementById('prof-copy-ref')?.addEventListener('click', () => {
      navigator.clipboard?.writeText(refCode).catch(() => {});
      SS.utils.showToast(`Referral code ${refCode} copied!`, 'success');
    });

    document.getElementById('prof-sim-ref')?.addEventListener('click', () => {
      const friendEmail = `friend.${Math.floor(100 + Math.random() * 900)}@shopsphere.demo`;
      SS.storage.awardLoyaltyPoints(user.id, 150, `Referral bonus (${friendEmail})`);
      const refs = SS.storage.getReferrals();
      refs.unshift({
        id: SS.utils.generateId('ref'),
        referrerUserId: user.id,
        code: refCode,
        referredEmail: friendEmail,
        status: 'Demo Joined',
        pointsAwarded: 150,
        createdAt: new Date().toISOString(),
      });
      SS.storage.saveReferrals(refs);
      SS.storage.addNotification('Referral Reward!', `Your friend ${friendEmail} joined with ${refCode}. +150 Loyalty Points added!`, 'success');
      SS.app?.updateHeaderBadges();
      SS.utils.showToast('+150 Loyalty Points credited from demo referral!', 'success');
      renderProfileView(container);
    });

    document.getElementById('prof-add-addr')?.addEventListener('click', () => openAddressModal(null));
    container.querySelectorAll('[data-addr-default]').forEach((btn) =>
      btn.addEventListener('click', () => setDefaultAddress(btn.dataset.addrDefault))
    );
    container.querySelectorAll('[data-addr-edit]').forEach((btn) =>
      btn.addEventListener('click', () => {
        const addr = (user.addresses || []).find((a) => a.id === btn.dataset.addrEdit);
        if (addr) openAddressModal(addr);
      })
    );
    container.querySelectorAll('[data-addr-del]').forEach((btn) =>
      btn.addEventListener('click', () => {
        SS.utils.openConfirmModal({
          title: 'Delete Address?',
          message: 'Are you sure you want to remove this saved shipping address?',
          confirmLabel: 'Delete',
          onConfirm: () => deleteAddress(btn.dataset.addrDel),
        });
      })
    );
  }

  SS.auth = {
    getCurrentUser,
    isAdmin,
    getLoyaltyTier,
    login,
    register,
    logout,
    updateProfile,
    saveAddress,
    deleteAddress,
    setDefaultAddress,
    renderAuthView,
    renderProfileView,
  };
})((window.ShopSphere = window.ShopSphere || {}));
