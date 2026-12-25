/* ==========================================================================
   FURNI - script.js (vanilla JS, no dependencies)
   - Hash router that swaps the four views (home / list / detail / checkout)
   - Header variants (transparent overlay on home, solid on the other views)
   - Collections dropdown, mobile menu
   - Home filter pills, product-list category / sort / reset
   - Product detail: gallery, swatches, quantity, tabs, add to cart
   - Cart modal + checkout summary (shared cart state)
   - Preloader, newsletter form
   ========================================================================== */
(() => {
  'use strict';

  const $  = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

  /* ------------------------------------------------------------------
     0. Config - tweak prices / labels here
     ------------------------------------------------------------------ */
  const TAXES = 50.0;      // flat taxes shown in the Order Summary
  const SHIPPING = 60.0;   // flat shipping shown in the Order Summary
  const STORAGE_KEY = 'furni-cart-v1';

  // The design's Cart modal / Cart Summary shows one sample item, so the cart starts with it.
  const SAMPLE_ITEM = { id: 'green-chair', name: 'Green Chair', price: 299.99, qty: 1, variant: '', img: 'images/detail-main.jpg', pos: '99% 50%' };
  const SEAGAL = { id: 'seagal-chair', name: 'The Seagal Chair', price: 499, img: 'images/detail-main.jpg', pos: '99% 50%' };

  const CATEGORY_TITLES = {
    'Chair': 'Charis',            // spelled as in the design ("All Furni Charis")
    'Dresser': 'Dressers', 'Rug': 'Rugs', 'Table': 'Tables', 'Sofas': 'Sofas', 'Out Door': 'Outdoor'
  };

  const money = (n) => n.toLocaleString('en-US', { style: 'currency', currency: 'USD' });

  /* ------------------------------------------------------------------
     1. Cart state
     ------------------------------------------------------------------ */
  let cart = loadCart();

  function loadCart() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) { const parsed = JSON.parse(raw); if (Array.isArray(parsed)) return parsed; }
    } catch (e) { /* storage unavailable - fall through */ }
    return [{ ...SAMPLE_ITEM }];
  }
  function saveCart() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(cart)); } catch (e) { /* ignore */ }
  }
  const subtotal = () => cart.reduce((sum, i) => sum + i.price * i.qty, 0);

  function addToCart(product, qty, variant) {
    const id = variant ? `${product.id}-${variant.toLowerCase()}` : product.id;
    const existing = cart.find((i) => i.id === id);
    if (existing) existing.qty += qty;
    else cart.push({ id, name: product.name, price: product.price, qty, variant, img: product.img, pos: product.pos });
    saveCart(); renderCart();
  }
  function removeFromCart(id) {
    cart = cart.filter((i) => i.id !== id);
    saveCart(); renderCart();
  }

  /* Builds one cart row (used by the modal and the checkout summary) */
  function cartRow(item) {
    const li = document.createElement('li');
    li.className = 'summary__item';
    const img = document.createElement('img');
    img.src = item.img; img.alt = ''; img.style.objectPosition = item.pos || '50% 50%';
    const body = document.createElement('div');
    body.className = 'summary__item-body';
    const name = document.createElement('p'); name.className = 'item-name'; name.textContent = item.name;
    const price = document.createElement('p'); price.className = 'item-price'; price.textContent = money(item.price);
    body.append(name, price);
    if (item.qty > 1 || item.variant) {
      const meta = document.createElement('p'); meta.className = 'item-qty';
      meta.textContent = [item.variant, item.qty > 1 ? `Qty ${item.qty}` : ''].filter(Boolean).join(' · ');
      body.append(meta);
    }
    const rm = document.createElement('button');
    rm.type = 'button'; rm.className = 'link-btn'; rm.textContent = 'Remove';
    rm.setAttribute('aria-label', `Remove ${item.name}`);
    rm.addEventListener('click', () => removeFromCart(item.id));
    li.append(img, body, rm);
    return li;
  }

  function renderCart() {
    const sub = subtotal();
    const has = cart.length > 0;

    // Modal
    const list = $('#cartItems'); list.replaceChildren(...cart.map(cartRow));
    $('#cartEmpty').hidden = has;
    $('#cartSub').textContent = money(sub);
    const go = $('#toCheckout'); go.disabled = !has; go.style.opacity = has ? '' : '.5';

    // Checkout summary
    const items = $('#summaryItems');
    if (has) items.replaceChildren(...cart.map(cartRow));
    else { const li = document.createElement('li'); li.className = 'summary__empty'; li.textContent = 'Your cart is empty.'; items.replaceChildren(li); }
    const tax = has ? TAXES : 0, ship = has ? SHIPPING : 0;
    $('#sumSub').textContent = money(sub);
    $('#sumTax').textContent = money(tax);
    $('#sumShip').textContent = money(ship);
    $('#sumTotal').textContent = money(sub + tax + ship);
  }

  /* ------------------------------------------------------------------
     2. Router (hash based so it works with VS Code Live Server)
     ------------------------------------------------------------------ */
  const header = $('#siteHeader');
  const nav = $('#nav');
  const burger = $('#burger');
  const ROUTES = { '': 'home', '/': 'home', '/products': 'list', '/product': 'detail', '/checkout': 'checkout' };
  const TITLES = { home: 'Furni | Crafting your Dream Heaven', list: 'Furni | All Products', detail: 'Furni | The Seagal Chair', checkout: 'Furni | Check Out' };
  let currentView = null;

  function currentRoute() {
    const h = location.hash.replace(/^#/, '');
    return ROUTES[h] || 'home';
  }

  function showView(name, { scroll = true } = {}) {
    $$('.view').forEach((v) => { v.hidden = v.dataset.view !== name; });
    header.classList.toggle('is-overlay', name === 'home');
    header.classList.toggle('is-solid', name !== 'home');
    document.title = TITLES[name];
    document.body.dataset.view = name;
    closeMenus();
    if (scroll && name !== currentView) window.scrollTo({ top: 0, behavior: 'instant' });
    currentView = name;
  }

  window.addEventListener('hashchange', () => showView(currentRoute()));

  function go(hash) {
    if (location.hash === hash || (hash === '#/' && !location.hash)) showView(currentRoute());
    else location.hash = hash;
  }

  /* Smooth scroll to an anchor on the home page (About) or the footer (Contact) */
  function scrollToTarget(id) {
    const target = document.getElementById(id);
    if (target) target.scrollIntoView({ behavior: 'smooth', block: id === 'siteFooter' ? 'end' : 'start' });
  }
  $$('[data-scroll]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    const id = a.dataset.scroll;
    closeMenus();
    if (id === 'about' && currentView !== 'home') {
      location.hash = '#/';
      setTimeout(() => scrollToTarget(id), 60);
    } else scrollToTarget(id);
  }));

  /* Cards and links that carry a category (dropdown, Clearance) */
  $$('a[data-category]').forEach((a) => a.addEventListener('click', (e) => {
    e.preventDefault();
    setCategory(a.dataset.category);
    go('#/products');
  }));

  /* Footer placeholder links */
  $$('.footer-col li a').forEach((a) => a.addEventListener('click', (e) => e.preventDefault()));

  /* ------------------------------------------------------------------
     3. Header: dropdown + mobile menu
     ------------------------------------------------------------------ */
  const ddItem = $('.has-dropdown');
  const ddBtn = $('#collectionsBtn');

  function closeMenus() {
    ddItem.classList.remove('is-open'); ddBtn.setAttribute('aria-expanded', 'false');
    nav.classList.remove('is-open'); burger.setAttribute('aria-expanded', 'false');
  }
  ddBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = ddItem.classList.toggle('is-open');
    ddBtn.setAttribute('aria-expanded', String(open));
  });
  ddItem.addEventListener('mouseenter', () => ddBtn.setAttribute('aria-expanded', 'true'));
  ddItem.addEventListener('mouseleave', () => { if (!ddItem.classList.contains('is-open')) ddBtn.setAttribute('aria-expanded', 'false'); });
  burger.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = nav.classList.toggle('is-open');
    burger.setAttribute('aria-expanded', String(open));
  });
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.has-dropdown')) { ddItem.classList.remove('is-open'); ddBtn.setAttribute('aria-expanded', 'false'); }
    if (!e.target.closest('.site-header')) { nav.classList.remove('is-open'); burger.setAttribute('aria-expanded', 'false'); }
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { closeMenus(); if (!$('#cartModal').hidden) closeCart(); }
  });

  /* ------------------------------------------------------------------
     4. Home: filter pills (tags are placeholders - edit data-tags in index.html)
     ------------------------------------------------------------------ */
  $('#homeFilters').addEventListener('click', (e) => {
    const btn = e.target.closest('.pill'); if (!btn) return;
    $$('#homeFilters .pill').forEach((p) => p.classList.toggle('is-active', p === btn));
    const f = btn.dataset.filter; let shown = 0;
    $$('#homeGrid .card').forEach((card) => {
      const match = f === 'all' || card.dataset.tags.split(' ').includes(f);
      card.hidden = !match; if (match) shown++;
    });
    $('#homeEmpty').hidden = shown > 0;
  });

  /* ------------------------------------------------------------------
     5. Product list: category, sort, reset
     ------------------------------------------------------------------ */
  let category = 'Chair';
  let sortKey = '';

  function setCategory(cat) {
    category = cat;
    $$('#categoryList .side-btn').forEach((b) => b.classList.toggle('is-active', b.dataset.category === cat));
    $('#listTitle').textContent = `All Furni ${CATEGORY_TITLES[cat] || cat}`;
    applyList();
  }

  function applyList() {
    const grid = $('#listGrid');
    const cards = $$('.card', grid);
    const sorters = {
      date: (a, b) => b.dataset.date - a.dataset.date,          // newest first
      price: (a, b) => a.dataset.price - b.dataset.price,       // lowest first
      relevance: (a, b) => a.dataset.rank - b.dataset.rank,
      '': (a, b) => a.dataset.rank - b.dataset.rank
    };
    cards.sort(sorters[sortKey]).forEach((c) => grid.appendChild(c));
    let shown = 0;
    cards.forEach((c) => { const ok = c.dataset.cat === category; c.hidden = !ok; if (ok) shown++; });
    $('#listEmpty').hidden = shown > 0;
  }

  $('#categoryList').addEventListener('click', (e) => {
    const b = e.target.closest('.side-btn'); if (b) setCategory(b.dataset.category);
  });
  $$('.list-toolbar__sort .chip-btn').forEach((btn) => btn.addEventListener('click', () => {
    const wasOn = btn.getAttribute('aria-pressed') === 'true';
    $$('.list-toolbar__sort .chip-btn').forEach((b) => b.setAttribute('aria-pressed', 'false'));
    sortKey = wasOn ? '' : btn.dataset.sort;
    if (!wasOn) btn.setAttribute('aria-pressed', 'true');
    applyList();
  }));
  $('#resetFilters').addEventListener('click', () => {
    sortKey = '';
    $$('.list-toolbar__sort .chip-btn').forEach((b) => b.setAttribute('aria-pressed', 'false'));
    setCategory('Chair');
  });

  /* ------------------------------------------------------------------
     6. Product detail
     ------------------------------------------------------------------ */
  // Gallery - all four thumbnails use the same supplied photo; swap the src values here when you have more angles.
  const GALLERY = ['images/detail-main.jpg', 'images/detail-main.jpg', 'images/detail-main.jpg', 'images/detail-main.jpg'];
  const mainImg = $('#galleryMain');
  const thumbs = $$('#thumbs .thumb');
  let galleryIndex = 0;

  function showImage(i) {
    galleryIndex = (i + GALLERY.length) % GALLERY.length;
    thumbs.forEach((t, n) => t.classList.toggle('is-active', n === galleryIndex));
    mainImg.classList.add('is-swapping');
    setTimeout(() => { mainImg.src = GALLERY[galleryIndex]; mainImg.classList.remove('is-swapping'); }, 160);
  }
  thumbs.forEach((t, n) => t.addEventListener('click', () => showImage(n)));
  $('#thumbPrev').addEventListener('click', () => showImage(galleryIndex - 1));
  $('#thumbNext').addEventListener('click', () => showImage(galleryIndex + 1));

  // Swatches
  let color = 'Green';
  $('#swatches').addEventListener('click', (e) => {
    const s = e.target.closest('.swatch'); if (!s) return;
    $$('#swatches .swatch').forEach((x) => { const on = x === s; x.classList.toggle('is-active', on); x.setAttribute('aria-checked', String(on)); });
    color = s.dataset.color;
  });

  // Add to cart
  $('#addToCart').addEventListener('click', () => {
    addToCart(SEAGAL, parseInt($('#qty').value, 10) || 1, color);
    openCart();
  });

  // Tabs (click + arrow keys)
  const tabs = $$('#detailTabs .tab');
  function selectTab(tab) {
    tabs.forEach((t) => {
      const on = t === tab;
      t.classList.toggle('is-active', on); t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1;
      const panel = document.getElementById(t.getAttribute('aria-controls'));
      panel.hidden = !on; panel.classList.toggle('is-active', on);
    });
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => selectTab(t));
    t.addEventListener('keydown', (e) => {
      let n = null;
      if (e.key === 'ArrowRight') n = (i + 1) % tabs.length;
      if (e.key === 'ArrowLeft') n = (i - 1 + tabs.length) % tabs.length;
      if (n !== null) { e.preventDefault(); tabs[n].focus(); selectTab(tabs[n]); }
    });
  });

  // "100% Recycled" scalloped badge shape
  (function buildScallop() {
    const path = $('#scallop'); if (!path) return;
    const pts = []; const bumps = 14;
    for (let a = 0; a <= 360; a += 2) {
      const r = 43 + 5 * Math.cos((a * bumps * Math.PI) / 180);
      const rad = (a * Math.PI) / 180;
      pts.push(`${(50 + r * Math.cos(rad)).toFixed(2)} ${(50 + r * Math.sin(rad)).toFixed(2)}`);
    }
    path.setAttribute('d', `M${pts.join(' L')}Z`);
  })();

  /* ------------------------------------------------------------------
     7. Cart modal
     ------------------------------------------------------------------ */
  const modal = $('#cartModal');
  let lastFocus = null;

  function openCart() {
    lastFocus = document.activeElement;
    modal.hidden = false; document.body.classList.add('no-scroll');
    $('.modal__close', modal).focus();
  }
  function closeCart() {
    modal.hidden = true; document.body.classList.remove('no-scroll');
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  }
  $('#cartOpen').addEventListener('click', openCart);
  modal.addEventListener('click', (e) => { if (e.target.closest('[data-close]')) closeCart(); });
  $('#toCheckout').addEventListener('click', () => {
    if (!cart.length) return;
    lastFocus = null; closeCart(); go('#/checkout');
  });
  // keep keyboard focus inside the dialog while open
  modal.addEventListener('keydown', (e) => {
    if (e.key !== 'Tab') return;
    const f = $$('button, input, select, a[href]', modal).filter((el) => !el.disabled && el.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  /* ------------------------------------------------------------------
     8. Checkout: steps + validation
     ------------------------------------------------------------------ */
  const steps = $$('#steps .step');
  function goStep(n) {
    steps.forEach((s) => { const on = s.dataset.step === String(n); s.classList.toggle('is-active', on); s.setAttribute('aria-selected', String(on)); s.tabIndex = on ? 0 : -1; });
    $$('.step-panel').forEach((p) => { const on = p.dataset.panel === String(n); p.hidden = !on; p.classList.toggle('is-active', on); });
  }
  steps.forEach((s) => s.addEventListener('click', () => goStep(s.dataset.step)));

  $('#checkoutForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const required = ['first', 'last', 'street', 'city', 'zip'];
    const form = e.target; let firstBad = null;
    required.forEach((name) => {
      const el = form.elements[name]; const bad = !el.value.trim();
      el.classList.toggle('is-invalid', bad); if (bad && !firstBad) firstBad = el;
    });
    if (!cart.length) { $('#finalizeNote').textContent = 'Your cart is empty.'; return; }
    if (firstBad) { goStep(1); firstBad.focus(); return; }
    $('#finalizeNote').textContent = 'Thank you! Your order has been placed.';
    cart = []; saveCart(); renderCart();
  });
  $$('#checkoutForm .field').forEach((f) => f.addEventListener('input', () => f.classList.remove('is-invalid')));

  /* ------------------------------------------------------------------
     9. Newsletter
     ------------------------------------------------------------------ */
  $('#newsletter').addEventListener('submit', (e) => {
    e.preventDefault();
    const input = e.target.querySelector('input'); const label = e.target.querySelector('.btn span');
    const ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.value.trim());
    input.classList.toggle('is-invalid', !ok);
    if (!ok) { input.focus(); return; }
    label.textContent = 'Done'; input.value = '';
    setTimeout(() => { label.textContent = 'Submit'; }, 2200);
  });
  $('#newsletter input').addEventListener('input', (e) => e.target.classList.remove('is-invalid'));

  /* ------------------------------------------------------------------
     10. Preloader
     ------------------------------------------------------------------ */
  const started = performance.now();
  const MIN_PRELOAD = 1600;
  function hidePreloader() {
    const wait = Math.max(0, MIN_PRELOAD - (performance.now() - started));
    setTimeout(() => {
      document.body.classList.add('is-ready'); document.body.classList.remove('is-loading');
      setTimeout(() => $('#preloader') && $('#preloader').remove(), 800);
    }, wait);
  }
  if (document.readyState === 'complete') hidePreloader(); else window.addEventListener('load', hidePreloader);

  /* ------------------------------------------------------------------
     Init
     ------------------------------------------------------------------ */
  renderCart();
  applyList();
  showView(currentRoute(), { scroll: false });
})();
