const configuredAppUrl = window.COURAGEOUS_RESEARCH_CONFIG?.appUrl;
if (configuredAppUrl) {
  try {
    const appUrl = new URL(configuredAppUrl, window.location.href);
    if (['https:', 'http:'].includes(appUrl.protocol)) {
      document.querySelectorAll('[data-app-link]').forEach(link => { link.href = appUrl.href; });
    }
  } catch { /* Keep the ordinary HTML links if configuration is malformed. */ }
}

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

// Enhance the existing anchor links into views. Without JavaScript,
// every section stays visible and the same links still work as normal anchors.
const pageViews = [...document.querySelectorAll('[data-page]')];
const pageTabs = [...document.querySelectorAll('[data-page-tab]')];
const pageTabList = document.querySelector('.page-tabs');
if (pageViews.length && pageTabs.length && pageTabList) {
  document.documentElement.classList.add('tabs-enabled');
  pageTabList.setAttribute('role', 'tablist');
  const header = document.querySelector('.site-header');
  if (header && 'ResizeObserver' in window) {
    let previousHeight;
    new ResizeObserver(() => {
      const height = Math.ceil(header.getBoundingClientRect().height);
      if (height !== previousHeight) document.documentElement.style.setProperty('--header-height', `${height}px`);
      previousHeight = height;
    }).observe(header);
  }
  pageViews.forEach(view => {
    view.setAttribute('role', 'tabpanel');
    view.tabIndex = 0;
  });
  pageTabs.forEach(tab => {
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', `view-${tab.dataset.pageTab}`);
  });

  const fragmentTarget = hash => {
    try { return document.getElementById(decodeURIComponent(hash.slice(1))); }
    catch { return null; }
  };
  const trainingCatalogue = document.querySelector('[data-training-catalogue]');
  const workshopOutlines = [...document.querySelectorAll('[data-training-outline]')];
  const showWorkshop = active => {
    if (trainingCatalogue) trainingCatalogue.hidden = Boolean(active);
    workshopOutlines.forEach(outline => { outline.hidden = outline !== active; });
  };
  let selectedPage;
  const selectPage = view => {
    if (selectedPage === view) return;
    selectedPage = view;
    pageViews.forEach(page => { page.hidden = page !== view; });
    pageTabs.forEach(tab => {
      const selected = tab.dataset.pageTab === view.dataset.page;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    });
    document.dispatchEvent(new CustomEvent('pagechange'));
  };
  const navigate = (hash, { updateHistory = true, focusPanel = false, scroll = true } = {}) => {
    const target = fragmentTarget(hash);
    const view = target?.closest('[data-page]');
    if (!view) return false;
    const outline = target.closest('[data-training-outline]');
    showWorkshop(outline);
    selectPage(view);
    if (updateHistory && window.location.hash !== hash) window.history.pushState(null, '', hash);
    if (focusPanel) (outline?.querySelector('h2') ?? view).focus({ preventScroll: true });
    if (scroll) {
      const primaryTarget = pageTabs.some(tab => tab.getAttribute('href') === hash);
      if (primaryTarget || target === outline) window.scrollTo({ top: 0, behavior: 'instant' });
      else target.scrollIntoView({ block: 'start', behavior: 'instant' });
    }
    return true;
  };

  document.addEventListener('click', event => {
    if (event.defaultPrevented || event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    const link = event.target.closest('a[href^="#"]');
    if (!link || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
    const hash = link.getAttribute('href');
    if (!fragmentTarget(hash)?.closest('[data-page]')) return;
    event.preventDefault();
    navigate(hash, { focusPanel: !link.matches('[data-page-tab]') });
  });
  pageTabList.addEventListener('keydown', event => {
    const tab = event.target.closest('[data-page-tab]');
    const index = pageTabs.indexOf(tab);
    if (index < 0) return;
    let next;
    if (event.key === 'ArrowRight') next = (index + 1) % pageTabs.length;
    else if (event.key === 'ArrowLeft') next = (index - 1 + pageTabs.length) % pageTabs.length;
    else if (event.key === 'Home') next = 0;
    else if (event.key === 'End') next = pageTabs.length - 1;
    else if (event.key === ' ') next = index;
    else return;
    event.preventDefault();
    navigate(pageTabs[next].getAttribute('href'));
    pageTabs[next].focus({ preventScroll: true });
    pageTabs[next].scrollIntoView({ block:'nearest', inline:'nearest', behavior:'instant' });
  });
  const followHistory = () => navigate(window.location.hash || '#home', { updateHistory: false });
  window.addEventListener('popstate', followHistory);
  window.addEventListener('hashchange', followHistory);
  if (!navigate(window.location.hash, { updateHistory: false, scroll: false })) {
    showWorkshop(null);
    selectPage(pageViews[0]);
  }
  if (window.location.hash) window.requestAnimationFrame(followHistory);
}

const heroVideo = document.querySelector('#hero-background-video');
if (heroVideo) {
  const connection = navigator.connection;
  const hero = heroVideo.closest('.hero');
  const source = heroVideo.querySelector('source');
  const poster = hero?.querySelector('img');
  const canAnimate = () => {
    const bounds = hero?.getBoundingClientRect();
    return !reducedMotion.matches && !connection?.saveData && !document.hidden && !heroVideo.closest('[data-page]')?.hidden && !heroVideo.error && (!bounds || (bounds.bottom > 0 && bounds.top < window.innerHeight));
  };
  heroVideo.muted = true;
  heroVideo.controls = false;
  heroVideo.disablePictureInPicture = true;
  heroVideo.disableRemotePlayback = true;
  const showFallback = () => {
    heroVideo.classList.remove('is-playing');
  };
  const playHeroVideo = () => {
    if (!canAnimate() || (poster && !poster.complete)) return;
    if (source?.dataset.src && !source.hasAttribute('src')) {
      source.src = source.dataset.src;
      heroVideo.load();
    }
    if (!heroVideo.paused) return;
    // A rejected autoplay request leaves the independent fallback image visible.
    const playback = heroVideo.play();
    if (playback?.catch) playback.catch(showFallback);
  };
  heroVideo.addEventListener('playing', () => {
    if (!canAnimate()) {
      heroVideo.pause();
      return;
    }
    heroVideo.classList.add('is-playing');
  });
  heroVideo.addEventListener('error', showFallback);
  source?.addEventListener('error', showFallback);
  const updateMotion = () => {
    heroVideo.autoplay = canAnimate();
    if (!heroVideo.autoplay) {
      heroVideo.pause();
      showFallback();
    } else playHeroVideo();
  };
  heroVideo.addEventListener('canplay', playHeroVideo);
  reducedMotion.addEventListener('change', updateMotion);
  connection?.addEventListener?.('change', updateMotion);
  document.addEventListener('visibilitychange', updateMotion);
  document.addEventListener('pagechange', updateMotion);
  poster?.addEventListener('load', playHeroVideo, { once:true });
  poster?.addEventListener('error', playHeroVideo, { once:true });
  if (hero && 'IntersectionObserver' in window) {
    new IntersectionObserver(updateMotion, { threshold:0 }).observe(hero);
  }
  updateMotion();
}
if ('IntersectionObserver' in window && !reducedMotion.matches) {
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add('is-arriving');
      observer.unobserve(entry.target);
    }
  }, { threshold: 0.12 });
  document.querySelectorAll('[data-reveal]').forEach((element, index) => {
    element.style.animationDelay = `${(index % 3) * 70}ms`;
    observer.observe(element);
  });
}

const demand = document.querySelector('#demand');
if (demand) {
  let marketLabels={};
  try { marketLabels=JSON.parse(document.querySelector('[data-market-labels]')?.dataset.marketLabels || '{}'); } catch { /* Keep default labels. */ }
  const message=(key,fallback,values={})=>String(marketLabels[key] || fallback).replace(/\{(\w+)\}/g,(match,key)=>values[key] ?? match);
  demand.disabled = false;
  const blocks = [...document.querySelectorAll('.offer-block')];
  const offers = blocks.map((element) => ({
    capacity: Number(element.dataset.capacity),
    price: Number(element.dataset.price),
    name: element.querySelector('span:last-child').textContent,
  }));
  const totalCapacity = offers.reduce((sum, offer) => sum + offer.capacity, 0);
  const priceOutput = document.querySelector('#price-output');
  const demandOutput = document.querySelector('#demand-output');
  const dispatchOutput = document.querySelector('#dispatch-output');
  const marketFinding = document.querySelector('#market-finding');
  const demandMarker = document.querySelector('.demand-marker');
  const marketChart = document.querySelector('.market-chart');
  function updateMarket() {
    const quantity = Number(demand.value);
    let cumulative = 0;
    const marginal = offers.find((offer) => (cumulative += offer.capacity) >= quantity);
    let start = 0;
    blocks.forEach((element, index) => {
      element.classList.toggle('is-dispatched', quantity > start);
      start += offers[index].capacity;
    });
    priceOutput.textContent = `€${marginal.price}`;
    demandOutput.textContent = `${quantity} MW`;
    dispatchOutput.textContent = message('dispatch','{quantity} MW dispatched',{quantity});
    const finding = marginal === offers[0]
      ? message('renewableFinding','{name} alone meet demand and set the price.',{name:marginal.name})
      : message('marginalFinding','{name} is the last generator needed to meet demand.',{name:marginal.name});
    marketFinding.textContent = finding;
    demandMarker.style.setProperty('--demand', `${quantity / totalCapacity * 100}%`);
    marketChart.setAttribute('aria-label', message('chart','Illustrative supply offers. Demand: {quantity} megawatts. Clearing price: {price} euros per megawatt-hour. {finding}',{quantity,price:marginal.price,finding}));
    demand.setAttribute('aria-valuetext', `${quantity} megawatts`);
  }
  demand.addEventListener('input', updateMarket);
  updateMarket();
}
