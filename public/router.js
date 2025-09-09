// Simple hash router that fetches route HTML and swaps .main-content
function createHashRouter(routeMap, options = {}) {
  const defaultRoute = options.defaultRoute || '/dashboard';
  const activeClass = options.activeClass || 'active';

  const normalize = (hash) => {
    if (!hash) return defaultRoute;
    const h = hash.startsWith('#') ? hash.slice(1) : hash;
    return h.startsWith('/') ? h : `/${h}`;
  };

  const hideAllSections = () => {
    document.querySelectorAll('[data-route-section]').forEach(s => s.setAttribute('hidden',''));
  };

  const setActiveLink = (routePath) => {
    document.querySelectorAll('.submenu-item').forEach(i => i.classList.remove(activeClass));
    // match anchors by href
    const selector = `.submenu-item[href="#${routePath}"]`;
    const a = document.querySelector(selector);
    if (a) {
      a.classList.add(activeClass);
      // open parent dropdown
      const submenu = a.closest('.nav-submenu');
      if (submenu) {
        submenu.classList.add('show');
        const parentId = submenu.id.replace(/-submenu$/, '');
        const parent = document.querySelector(`.nav-item.has-dropdown[data-dropdown="${parentId}"]`);
        if (parent) parent.classList.add('open');
      }
    }
  };

  const render = async (routePath) => {
    // If there is a routeMap entry that points to an external path, fetch and inject .main-content
    const entry = routeMap[routePath];
    if (!entry) return;
    const path = entry.path;
    // If there are in-document route sections, prefer those
    const section = document.querySelector(`[data-route-section][data-route="${routePath}"]`);
    if (section) {
      hideAllSections();
      section.removeAttribute('hidden');
      document.title = entry.title || document.title;
      setActiveLink(routePath);
      return;
    }

    try {
      const res = await fetch(path, { cache: 'no-cache' });
      if (!res.ok) throw new Error('fetch failed');
      const html = await res.text();
      const doc = new DOMParser().parseFromString(html, 'text/html');
      const fetchedMain = doc.querySelector('.main-content');
      const targetMain = document.querySelector('.main-content');
      if (fetchedMain && targetMain) {
        targetMain.innerHTML = fetchedMain.innerHTML;
      }
      document.title = entry.title || document.title;
      setActiveLink(routePath);
      // re-run component loader and init UI if available
      if (typeof loadAllComponents === 'function') await loadAllComponents();
      if (typeof initUI === 'function') initUI();
    } catch (err) {
      console.warn('Router render failed', err);
    }
  };

  const start = (sidebarSelector) => {
    // Delegate clicks on sidebar anchors
    const sidebar = document.querySelector(sidebarSelector || '.sidebar-nav');
    if (sidebar) {
      sidebar.addEventListener('click', (e) => {
        const a = e.target.closest('.submenu-item[href]');
        if (a) {
          e.preventDefault();
          const href = a.getAttribute('href');
          const route = normalize(href);
          window.location.hash = route;
        }
      });
    }

    const handleHash = () => {
      const hash = normalize(window.location.hash || `#${defaultRoute}`);
      render(hash);
    };

    window.addEventListener('hashchange', handleHash);
    // initial
    handleHash();

    return { navigate: (p) => { window.location.hash = normalize(p); }, current: () => normalize(window.location.hash) };
  };

  return { start, navigate: (p) => { window.location.hash = normalize(p); }, current: () => normalize(window.location.hash) };
}
