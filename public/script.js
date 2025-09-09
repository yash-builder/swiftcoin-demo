/*
 Component loader + UI init
 - Loads all [data-component-path] elements, injects HTML, then initializes UI event handlers.
*/

window.loadHTMLComponent = async function(path) {
  if (!path) return null;

  const tried = [];
  // Build candidate URLs to try (handle leading slashes and relative paths)
  const candidates = [];
  candidates.push(path);
  // without leading slash
  if (path.startsWith('/')) candidates.push(path.slice(1));
  // origin + path
  try { candidates.push(window.location.origin + path); } catch(e) {}
  // relative to current pathname directory
  try {
    const dir = window.location.pathname.replace(/\/[^\/]*$/, '');
    candidates.push(dir.replace(/\/$/, '') + '/' + path.replace(/^\//, ''));
  } catch(e) {}
  // relative ./
  candidates.push('./' + path.replace(/^\//, ''));

  for (const candidate of candidates) {
    try {
      const res = await fetch(candidate, { cache: 'no-cache' });
      if (res && res.ok) return await res.text();
      tried.push(`${candidate} => ${res ? res.status : 'no response'}`);
    } catch (err) {
      tried.push(`${candidate} => ${err && err.message ? err.message : err}`);
    }
  }

  console.warn('loadHTMLComponent failed for path:', path, 'tried:', tried);
  return null;
};

async function loadAllComponents() {
  // Load components recursively to support nested data-component-path entries
  const maxPasses = 5;
  for (let pass = 0; pass < maxPasses; pass++) {
    const nodes = Array.from(document.querySelectorAll('[data-component-path]')).filter(n => !n.dataset.loaded);
    if (!nodes.length) return;

    await Promise.all(nodes.map(async (el) => {
      const path = el.getAttribute('data-component-path');
      if (!path) {
        el.dataset.loaded = 'true';
        return;
      }
      const html = await window.loadHTMLComponent(path);
      if (html !== null) el.innerHTML = html;
      el.dataset.loaded = 'true';
    }));
  }
}

function initUI() {
  // Helper safe query
  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  // Shared debounce helper (uses UIUtils if available)
  const safeDebounce = (fn, wait = 200) => {
    if (window.UIUtils && typeof window.UIUtils.debounce === 'function') return window.UIUtils.debounce(fn, wait);
    let t;
    return (...args) => { clearTimeout(t); t = setTimeout(() => fn(...args), wait); };
  };

  // Profile dropdown"
  const userAvatar = $('#user-avatar');
  const profileDropdown = $('#profile-dropdown');
  if (userAvatar && profileDropdown) {
    userAvatar.addEventListener('click', (e) => {
      e.stopPropagation();
      profileDropdown.classList.toggle('show');
    });
  }

  // Close profile dropdown when clicking outside
  document.addEventListener('click', (e) => {
    if (!e.target.closest('#user-avatar') && profileDropdown) {
      profileDropdown.classList.remove('show');
    }
  });

  // Copy UID
  const copyIcon = $('.copy-icon');
  if (copyIcon) {
    copyIcon.addEventListener('click', (e) => {
      e.stopPropagation();
      const uidEl = document.querySelector('.uid-value');
      const uidValue = uidEl ? uidEl.textContent.trim() : '';
      if (uidValue && navigator.clipboard) navigator.clipboard.writeText(uidValue).catch(() => {});
    });
  }

  // Notification dropdown
  const notificationBell = $('#notification-bell');
  const notificationDropdown = $('#notification-dropdown');
  const notificationOverlay = $('#notification-overlay');
  if (notificationBell && notificationDropdown && notificationOverlay) {
    notificationBell.addEventListener('click', (e) => {
      e.stopPropagation();
      const isOpen = notificationDropdown.classList.contains('show');
      if (profileDropdown) profileDropdown.classList.remove('show');
      if (isOpen) {
        notificationDropdown.classList.remove('show');
        notificationOverlay.classList.remove('show');
        document.body.classList.remove('no-scroll');
      } else {
        notificationDropdown.classList.add('show');
        notificationOverlay.classList.add('show');
        document.body.classList.add('no-scroll');
      }
    });

    notificationOverlay.addEventListener('click', () => {
      notificationDropdown.classList.remove('show');
      notificationOverlay.classList.remove('show');
      document.body.classList.remove('no-scroll');
    });

    document.addEventListener('click', (e) => {
      if (!e.target.closest('#notification-bell')) {
        notificationDropdown.classList.remove('show');
        notificationOverlay.classList.remove('show');
        document.body.classList.remove('no-scroll');
      }
    });
  }

  // Switch account modal
  const switchAccountTrigger = $('#switch-account-trigger');
  const switchAccountOverlay = $('#switch-account-overlay');
  const modalClose = $('#modal-close');
  if (switchAccountTrigger && switchAccountOverlay) {
    switchAccountTrigger.addEventListener('click', (e) => {
      e.stopPropagation();
      if (profileDropdown) profileDropdown.classList.remove('show');
      switchAccountOverlay.classList.add('show');
      document.body.classList.add('no-scroll');
    });
  }
  if (modalClose && switchAccountOverlay) {
    modalClose.addEventListener('click', () => {
      switchAccountOverlay.classList.remove('show');
      document.body.classList.remove('no-scroll');
    });

    switchAccountOverlay.addEventListener('click', (e) => {
      if (e.target === switchAccountOverlay) {
        switchAccountOverlay.classList.remove('show');
        document.body.classList.remove('no-scroll');
      }
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && switchAccountOverlay.classList.contains('show')) {
        switchAccountOverlay.classList.remove('show');
        document.body.classList.remove('no-scroll');
      }
    });
  }

  // Tabs
  const tabItems = $$('.tab-item');
  tabItems.forEach((tab, index) => {
    tab.addEventListener('click', () => {
      // Remove active class from all tabs
      tabItems.forEach(t => t.classList.remove('active'));
      tab.classList.add('active');

      // Switch content based on tab context
      const walletContent = $('#wallet-listing-content');
      const transactionContent = $('#transaction-history-content');
      const swiftbotTransactionContent = $('#swiftbot-transaction-content');
      const swiftbotFloatingContent = $('#swiftbot-floating-content');

      // Handle SwiftBot tabs (Transaction History / Floating Fund)
      if (swiftbotTransactionContent && swiftbotFloatingContent) {
        if (index === 0) {
          // First tab: Transaction History
          swiftbotTransactionContent.classList.add('active');
          swiftbotFloatingContent.classList.remove('active');
        } else if (index === 1) {
          // Second tab: Floating Fund
          swiftbotTransactionContent.classList.remove('active');
          swiftbotFloatingContent.classList.add('active');
        }
      }
      // Handle Wallet tabs (Wallet Listing / Transaction History)
      else if (walletContent && transactionContent) {
        if (index === 0) {
          // First tab: Wallet Listing
          walletContent.classList.add('active');
          transactionContent.classList.remove('active');
        } else if (index === 1) {
          // Second tab: Transaction History
          walletContent.classList.remove('active');
          transactionContent.classList.add('active');
        }
      }
    });
  });

  // Initial tab sync: ensure visible content matches the active tab
  (function syncInitialTab() {
    const walletContent = $('#wallet-listing-content');
    const transactionContent = $('#transaction-history-content');
    const swiftbotTransactionContent = $('#swiftbot-transaction-content');
    const swiftbotFloatingContent = $('#swiftbot-floating-content');

    const activeIndex = tabItems.findIndex(t => t.classList.contains('active'));

    // Handle SwiftBot tabs
    if (swiftbotTransactionContent && swiftbotFloatingContent) {
      if (activeIndex === 1) {
        swiftbotTransactionContent.classList.remove('active');
        swiftbotFloatingContent.classList.add('active');
      } else {
        swiftbotTransactionContent.classList.add('active');
        swiftbotFloatingContent.classList.remove('active');
      }
    }
    // Handle Wallet tabs
    else if (walletContent && transactionContent) {
      if (activeIndex === 1) {
        walletContent.classList.remove('active');
        transactionContent.classList.add('active');
      } else {
        walletContent.classList.add('active');
        transactionContent.classList.remove('active');
      }
    }
  })();


  // Action buttons
  $$('.action-btn, .row-action-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      const action = btn.textContent.trim();
      console.log(`${action} button clicked`);
    });
  });

  // Transaction history copy functionality
  $$('.copy-icon').forEach(icon => {
    icon.addEventListener('click', (e) => {
      e.stopPropagation();
      const textEl = icon.previousElementSibling;
      const textValue = textEl ? textEl.textContent.trim() : '';
      if (textValue && navigator.clipboard) {
        navigator.clipboard.writeText(textValue).catch(() => {});
        console.log(`Copied: ${textValue}`);
      }
    });
  });

  // --- Transaction History Filters ---
  (function transactionFilters() {
    const root = document.querySelector('.component-transaction-history');
    if (!root) return;

    const searchInput = root.querySelector('.search-input');
    const typeFilter = root.querySelector('#type-filter');
    const dateFilter = root.querySelector('#date-filter');
    const exportBtn = root.querySelector('.export-button');

    // Helper: parse row data
    function parseRowData(row) {
      const dateText = row.querySelector('.transaction-date')?.textContent.trim();
      let date = null;
      if (dateText) {
        const parts = dateText.split(',')[0].trim().split('/');
        if (parts.length === 3) {
          const d = parseInt(parts[0], 10);
          const m = parseInt(parts[1], 10) - 1;
          const y = parseInt(parts[2], 10);
          date = new Date(y, m, d);
        }
      }
      const details = row.querySelector('.transaction-details')?.textContent.trim() || '';
      const hash = row.querySelector('.transaction-hash')?.textContent.trim() || '';
      const to = row.querySelector('.transaction-to')?.textContent.trim() || '';
      const token = row.querySelector('.transaction-token')?.textContent.trim() || '';
      const remark = row.querySelector('.transaction-remark')?.textContent.trim() || '';
      const status = row.querySelector('.transaction-status')?.textContent.trim() || '';
      const amount = row.querySelector('.transaction-amount')?.textContent.trim() || '';

      return { row, date, details, hash, to, token, remark, status, amount };
    }

    let allRows = Array.from(root.querySelectorAll('.transaction-row')).map(parseRowData);

    // Initial date range helper
    function getThisMonthRange() {
      const now = new Date();
      const start = new Date(now.getFullYear(), now.getMonth(), 1);
      const end = new Date(now.getFullYear(), now.getMonth() + 1, 0);
      return { start, end };
    }

    // Default state: All Dates (no date filter)
    let state = {
      search: '',
      type: 'All',
      dateRange: null,
    };

    // Apply filters to rows
    function applyFilters() {
      allRows.forEach(item => {
        let visible = true;
        // search
        if (state.search) {
          const needle = state.search.toLowerCase();
          const hay = (item.details + ' ' + item.hash + ' ' + item.to + ' ' + item.token + ' ' + item.remark).toLowerCase();
          if (!hay.includes(needle)) visible = false;
        }
        // type
        if (state.type && state.type !== 'All') {
          const details = item.details.toLowerCase();
          if (!details.includes(state.type.toLowerCase())) visible = false;
        }
        // date range
        if (state.dateRange && state.dateRange.start && state.dateRange.end && item.date) {
          const d = item.date;
          const start = new Date(state.dateRange.start.getFullYear(), state.dateRange.start.getMonth(), state.dateRange.start.getDate());
          const end = new Date(state.dateRange.end.getFullYear(), state.dateRange.end.getMonth(), state.dateRange.end.getDate());
          if (d < start || d > end) visible = false;
        }

        item.row.style.display = visible ? '' : 'none';
      });
    }

    // Search listener
    if (searchInput) {
      searchInput.addEventListener('input', safeDebounce((e) => {
        state.search = e.target.value.trim();
        applyFilters();
      }, 250));
    }

    // Type filter menu (centralized via UIUtils.createFilterMenu when available)
    const typeOptions = ['All','Send','Receive','Reward','SwiftVault','Deposit','Withdraw','Transfer'];
    if (typeFilter) {
      if (window.UIUtils && window.UIUtils.createFilterMenu) {
        window.UIUtils.createFilterMenu(typeFilter, typeOptions, (opt) => {
          state.type = opt;
          typeFilter.querySelector('.filter-text').textContent = opt;
          applyFilters();
        });

        // toggle menu visibility
        typeFilter.addEventListener('click', (e) => {
          e.stopPropagation();
          const menuEl = typeFilter.querySelector('.filter-menu');
          menuEl.classList.toggle('open');
        });
      } else {
        const menu = typeFilter.querySelector('.filter-menu');
        typeOptions.forEach(opt => {
          const div = document.createElement('div');
          div.className = 'filter-option';
          div.textContent = opt;
          div.addEventListener('click', (e) => {
            e.stopPropagation();
            state.type = opt;
            typeFilter.querySelector('.filter-text').textContent = opt;
            menu.classList.remove('open');
            applyFilters();
          });
          menu.appendChild(div);
        });

        typeFilter.addEventListener('click', (e) => {
          e.stopPropagation();
          const menuEl = typeFilter.querySelector('.filter-menu');
          menuEl.classList.toggle('open');
        });
      }
    }

    // Date filter interactions
    if (dateFilter) {
      const picker = dateFilter.querySelector('.date-range-picker');
      const fromInput = picker.querySelector('.date-from');
      const toInput = picker.querySelector('.date-to');
      const applyBtn = picker.querySelector('.date-apply');
      const clearBtn = picker.querySelector('.date-clear');

      // Default: All Dates
      const thisMonth = getThisMonthRange();
      // visible label default to All Dates
      const label = dateFilter.querySelector('.filter-text');
      if (label) {
        label.textContent = 'All Dates';
      }

      // populate inputs blank by default
      const toISODate = d => d.toISOString().split('T')[0];
      if (fromInput) fromInput.value = '';
      if (toInput) toInput.value = '';

      // set max to today
      const todayISO = toISODate(new Date());
      if (fromInput) fromInput.max = todayISO;
      if (toInput) toInput.max = todayISO;

      // Preset buttons
      const presetBtns = picker.querySelectorAll('.preset-btn');
      function clearActivePresets() {
        presetBtns.forEach(b => b.classList.remove('active'));
      }

      // ensure apply is disabled initially
      if (picker) {
        const initialApply = picker.querySelector('.date-apply');
        if (initialApply) initialApply.disabled = true;
      }

      function setRange(start, end, presetName) {
        state.dateRange = { start, end };
        if (fromInput) fromInput.value = toISODate(start);
        if (toInput) toInput.value = toISODate(end);
        const labelText = presetName || `${fromInput.value} → ${toInput.value}`;
        dateFilter.querySelector('.filter-text').textContent = labelText;
        applyFilters();
      }

      function getWeekRange(d) {
        const dt = new Date(d);
        const day = dt.getDay();
        const diff = dt.getDate() - day + (day === 0 ? -6 : 1); // Monday as first day
        const start = new Date(dt.setDate(diff));
        const end = new Date(start);
        end.setDate(start.getDate() + 6);
        return { start, end };
      }

      presetBtns.forEach(btn => {
        btn.addEventListener('click', (ev) => {
          ev.stopPropagation();
          const range = btn.dataset.range;
          clearActivePresets();
          btn.classList.add('active');

          const now = new Date();
          let r;
          if (range === 'today') {
            r = { start: new Date(now.getFullYear(), now.getMonth(), now.getDate()), end: new Date(now.getFullYear(), now.getMonth(), now.getDate()) };
          } else if (range === 'this_week') {
            r = getWeekRange(new Date());
          } else if (range === 'this_month') {
            r = getThisMonthRange();
          } else if (range === 'last_7') {
            const end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            const start = new Date(end); start.setDate(end.getDate() - 6);
            r = { start, end };
          } else if (range === 'last_30') {
            const end = new Date(now.getFullYear(), now.getMonth(), now.getDate());
            const start = new Date(end); start.setDate(end.getDate() - 29);
            r = { start, end };
          } else if (range === 'custom') {
            // focus first input
            if (fromInput) fromInput.focus();
            // do not auto apply
            clearActivePresets();
            return;
          }

          if (r) {
            setRange(r.start, r.end, btn.textContent);
            // close picker after quick select
            picker.classList.remove('open');
          }
        });
      });

      // validate date inputs and enable apply
      function validateAndToggleApply() {
        if (!applyBtn) return;
        const fVal = fromInput && fromInput.value;
        const tVal = toInput && toInput.value;
        if (fVal && tVal) {
          const fDate = new Date(fVal);
          const tDate = new Date(tVal);
          if (fDate <= tDate) {
            applyBtn.disabled = false;
            return true;
          }
        }
        applyBtn.disabled = true;
        return false;
      }

      [fromInput, toInput].forEach(inp => {
        if (!inp) return;
        inp.addEventListener('input', (ev) => {
          ev.stopPropagation();
          // clear preset active state on manual change
          clearActivePresets();
          validateAndToggleApply();
        });
      });

      // Adjust picker to stay inside viewport
      function adjustPickerPosition() {
        if (!picker || !dateFilter) return;
        // reset
        picker.style.left = '';
        picker.style.right = '';
        picker.style.top = '';
        picker.style.bottom = '';

        const filterRect = dateFilter.getBoundingClientRect();
        const pickerWidth = picker.offsetWidth || 320;
        const pickerHeight = picker.offsetHeight || 200;
        const viewportWidth = window.innerWidth;
        const viewportHeight = window.innerHeight;

        // horizontal: prefer left aligned, but if overflowing, align right edge to filter
        if (filterRect.left + pickerWidth > viewportWidth - 8) {
          picker.style.left = 'auto';
          picker.style.right = '0px';
        } else {
          picker.style.left = '0px';
          picker.style.right = '';
        }

        // vertical: prefer below, but if not enough space, show above
        const spaceBelow = viewportHeight - filterRect.bottom;
        if (spaceBelow < pickerHeight + 16) {
          picker.style.top = 'auto';
          picker.style.bottom = 'calc(100% + 8px)';
        } else {
          picker.style.top = 'calc(100% + 8px)';
          picker.style.bottom = '';
        }
      }

      dateFilter.addEventListener('click', (e) => {
        // don't toggle when clicking inside picker controls
        if (e.target.closest('.date-range-picker')) return;
        e.stopPropagation();
        picker.classList.toggle('open');
        if (picker.classList.contains('open')) {
          // small timeout so layout settles (images/fonts)
          setTimeout(() => adjustPickerPosition(), 10);
        }
      });

      // reposition if window resizes or scrolls while open
      window.addEventListener('resize', () => { if (picker && picker.classList.contains('open')) adjustPickerPosition(); });
      document.addEventListener('scroll', () => { if (picker && picker.classList.contains('open')) adjustPickerPosition(); }, true);

      if (applyBtn) applyBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const f = fromInput && fromInput.value ? new Date(fromInput.value) : null;
        const t = toInput && toInput.value ? new Date(toInput.value) : null;
        if (f && t && f <= t) {
          state.dateRange = { start: f, end: t };
          dateFilter.querySelector('.filter-text').textContent = `${fromInput.value} → ${toInput.value}`;
        } else {
          state.dateRange = null;
          dateFilter.querySelector('.filter-text').textContent = 'All Dates';
        }
        picker.classList.remove('open');
        applyFilters();
      });

      if (clearBtn) clearBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        state.dateRange = null;
        dateFilter.querySelector('.filter-text').textContent = 'All Dates';
        if (fromInput) fromInput.value = '';
        if (toInput) toInput.value = '';
        clearActivePresets();
        picker.classList.remove('open');
        applyFilters();
      });
    }

    // Close menus when clicking outside
    document.addEventListener('click', () => {
      root.querySelectorAll('.filter-menu.open').forEach(m => m.classList.remove('open'));
      root.querySelectorAll('.date-range-picker.open').forEach(m => m.classList.remove('open'));
    });

    // Pagination dropdown (showing selector) - use shared init when available
    (function paginationDropdown() {
      const pagRoot = root.querySelector('.pagination-info');
      if (!pagRoot) return;
      const dropdown = pagRoot.querySelector('.pagination-dropdown');
      const menu = dropdown ? dropdown.querySelector('.pagination-dropdown-menu') : null;
      const selected = dropdown ? dropdown.querySelector('.pagination-selected') : null;

      if (window.UIUtils && window.UIUtils.initSelectorDropdown && dropdown && menu) {
        window.UIUtils.initSelectorDropdown(dropdown, menu, '.pagination-option', (v, opt) => {
          if (selected) selected.textContent = v;
          console.log('Pagination page size set to', v);
        });
      } else if (dropdown && menu && selected) {
        // fallback to local implementation
        dropdown.addEventListener('click', (e) => {
          e.stopPropagation();
          menu.classList.toggle('show');
        });
        menu.querySelectorAll('.pagination-option').forEach(opt => {
          opt.addEventListener('click', (ev) => {
            ev.stopPropagation();
            const v = opt.getAttribute('data-value');
            if (v && selected) selected.textContent = v;
            menu.querySelectorAll('.pagination-option').forEach(o=>o.classList.remove('active'));
            opt.classList.add('active');
            menu.classList.remove('show');
            console.log('Pagination page size set to', v);
          });
        });
      }
    })();

    // Export visible rows to CSV
    if (exportBtn) {
      exportBtn.addEventListener('click', () => {
        const visibleRows = Array.from(root.querySelectorAll('.transaction-row')).filter(r => r.style.display !== 'none');
        const headers = ['Date','Details','Transaction Hash','Amount','Token','To','Remark','Status'];
        const rows = visibleRows.map(r => [
          r.querySelector('.transaction-date')?.textContent.trim() || '',
          r.querySelector('.transaction-details')?.textContent.trim() || '',
          r.querySelector('.transaction-hash')?.textContent.trim() || '',
          r.querySelector('.transaction-amount')?.textContent.trim() || '',
          r.querySelector('.transaction-token')?.textContent.trim() || '',
          r.querySelector('.transaction-to')?.textContent.trim() || '',
          r.querySelector('.transaction-remark')?.textContent.trim() || '',
          r.querySelector('.transaction-status')?.textContent.trim() || '',
        ]);
        if (window.UIUtils && window.UIUtils.downloadCSV) {
          window.UIUtils.downloadCSV(headers, rows, 'transactions.csv');
        } else {
          // fallback
          const csv = [headers.join(',')];
          rows.forEach(r => csv.push(r.map(c => '"' + c + '"').join(',')));
          const blob = new Blob([csv.join('\n')], { type: 'text/csv' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'transactions.csv';
          document.body.appendChild(a);
          a.click();
          a.remove();
          URL.revokeObjectURL(url);
        }
      });
    }

    // initial apply
    applyFilters();
  })();

  // --- Floating Fund Filters and Functionality ---
  (function floatingFundFilters() {
    const floatingFundContent = document.querySelector('#swiftbot-floating-content');
    if (!floatingFundContent) return;

    const searchInput = floatingFundContent.querySelector('.search-input');
    const botIdFilter = floatingFundContent.querySelector('#bot-id-filter');
    const monthFilter = floatingFundContent.querySelector('#month-filter');
    const exportBtn = floatingFundContent.querySelector('.export-button');

    // Helper: parse floating fund row data
    function parseFloatingFundRowData(row) {
      const dateText = row.querySelector('.floating-fund-cell:first-child')?.textContent.trim();
      let date = null;
      if (dateText) {
        const parts = dateText.split(',')[0].trim().split('/');
        if (parts.length === 3) {
          const d = parseInt(parts[0], 10);
          const m = parseInt(parts[1], 10) - 1;
          const y = parseInt(parts[2], 10);
          date = new Date(y, m, d);
        }
      }
      const cells = row.querySelectorAll('.floating-fund-cell');
      const amount = cells[1]?.textContent.trim() || '';
      const botId = cells[2]?.textContent.trim() || '';
      const releaseDate = cells[3]?.textContent.trim() || '';

      return { row, date, amount, botId, releaseDate };
    }

    let allFloatingFundRows = Array.from(floatingFundContent.querySelectorAll('.floating-fund-row')).map(parseFloatingFundRowData);

    // Default state
    let floatingFundState = {
      search: '',
      botId: 'Bot ID',
      month: 'This Month',
      dateRange: null,
    };

    // Apply filters to floating fund rows
    function applyFloatingFundFilters() {
      allFloatingFundRows.forEach(item => {
        let visible = true;
        // search
        if (floatingFundState.search) {
          const needle = floatingFundState.search.toLowerCase();
          const hay = (item.amount + ' ' + item.botId + ' ' + item.releaseDate).toLowerCase();
          if (!hay.includes(needle)) visible = false;
        }
        // bot id filter
        if (floatingFundState.botId && floatingFundState.botId !== 'Bot ID') {
          if (!item.botId.toLowerCase().includes(floatingFundState.botId.toLowerCase())) visible = false;
        }
        // date range filter
        if (floatingFundState.dateRange && floatingFundState.dateRange.start && floatingFundState.dateRange.end && item.date) {
          const d = item.date;
          const start = new Date(floatingFundState.dateRange.start.getFullYear(), floatingFundState.dateRange.start.getMonth(), floatingFundState.dateRange.start.getDate());
          const end = new Date(floatingFundState.dateRange.end.getFullYear(), floatingFundState.dateRange.end.getMonth(), floatingFundState.dateRange.end.getDate());
          if (d < start || d > end) visible = false;
        }

        item.row.style.display = visible ? '' : 'none';
      });
    }

    // Search listener (use shared debounce)
    if (searchInput) {
      const runSearch = () => { floatingFundState.search = searchInput.value.trim(); applyFloatingFundFilters(); };
      const debouncedSearch = safeDebounce(runSearch, 250);
      searchInput.addEventListener('input', (e) => { debouncedSearch(); });
    }

    // Bot ID filter menu
    const botIdOptions = ['Bot ID', '1INCHUSDT', 'BTCUSDT', 'ETHUSDT', 'USDCUSDT'];
    if (botIdFilter) {
      if (window.UIUtils && window.UIUtils.createFilterMenu) {
        window.UIUtils.createFilterMenu(botIdFilter, botIdOptions, (opt) => {
          floatingFundState.botId = opt;
          botIdFilter.querySelector('.filter-text').textContent = opt;
          applyFloatingFundFilters();
        });
        botIdFilter.addEventListener('click', (e) => { e.stopPropagation(); botIdFilter.querySelector('.filter-menu').classList.toggle('open'); });
      } else {
        const menu = botIdFilter.querySelector('.filter-menu');
        botIdOptions.forEach(opt => {
          const div = document.createElement('div');
          div.className = 'filter-option';
          div.textContent = opt;
          div.addEventListener('click', (e) => {
            e.stopPropagation();
            floatingFundState.botId = opt;
            botIdFilter.querySelector('.filter-text').textContent = opt;
            menu.classList.remove('open');
            applyFloatingFundFilters();
          });
          menu.appendChild(div);
        });

        botIdFilter.addEventListener('click', (e) => {
          e.stopPropagation();
          const menuEl = botIdFilter.querySelector('.filter-menu');
          menuEl.classList.toggle('open');
        });
      }
    }

    // Month filter: prefer reusable date-range-picker
    const monthOptions = ['This Month', 'Last Month', 'Last 3 Months', 'Last 6 Months', 'This Year'];
    if (monthFilter) {
      if (window.UIUtils && window.UIUtils.createDateRangePicker) {
        // initialize reusable picker with callbacks
        window.UIUtils.createDateRangePicker(monthFilter, {
          presets: ['Today','This Week','This Month','Last 7 Days','Last 30 Days','Custom'],
          onApply: (start, end, label) => {
            floatingFundState.dateRange = { start, end };
            const lbl = monthFilter.querySelector('.filter-text'); if (lbl) lbl.textContent = label;
            applyFloatingFundFilters();
          },
          onClear: () => {
            floatingFundState.dateRange = null;
            const lbl = monthFilter.querySelector('.filter-text'); if (lbl) lbl.textContent = 'This Month';
            applyFloatingFundFilters();
          }
        });
      } else if (window.UIUtils && window.UIUtils.createFilterMenu) {
        window.UIUtils.createFilterMenu(monthFilter, monthOptions, (opt) => {
          floatingFundState.month = opt;
          monthFilter.querySelector('.filter-text').textContent = opt;
          applyFloatingFundFilters();
        });
        monthFilter.addEventListener('click', (e) => { e.stopPropagation(); monthFilter.querySelector('.filter-menu').classList.toggle('open'); });
      } else {
        const menu = monthFilter.querySelector('.filter-menu');
        monthOptions.forEach(opt => {
          const div = document.createElement('div');
          div.className = 'filter-option';
          div.textContent = opt;
          div.addEventListener('click', (e) => {
            e.stopPropagation();
            floatingFundState.month = opt;
            monthFilter.querySelector('.filter-text').textContent = opt;
            menu.classList.remove('open');
            applyFloatingFundFilters();
          });
          menu.appendChild(div);
        });

        monthFilter.addEventListener('click', (e) => {
          e.stopPropagation();
          const menuEl = monthFilter.querySelector('.filter-menu');
          menuEl.classList.toggle('open');
        });
      }
    }

    // Floating Fund Pagination dropdown
    (function floatingFundPaginationDropdown() {
      const pagRoot = floatingFundContent.querySelector('.pagination-info');
      if (!pagRoot) return;
      const dropdown = pagRoot.querySelector('.pagination-selector');
      const menu = dropdown ? dropdown.querySelector('.selector-dropdown') : null;
      const selected = dropdown ? dropdown.querySelector('.selector-value') : null;

      function closeMenu() {
        if (menu) menu.classList.remove('show');
      }

      function openMenu() {
        if (menu) menu.classList.add('show');
      }

      if (dropdown && menu && selected) {
      if (window.UIUtils && window.UIUtils.initSelectorDropdown) {
        window.UIUtils.initSelectorDropdown(dropdown, menu, '.selector-option', (v) => {
          if (selected) selected.textContent = v;
          console.log('Floating Fund pagination page size set to', v);
        });
      } else {
        dropdown.addEventListener('click', (e) => {
          e.stopPropagation();
          menu.classList.toggle('show');
        });
        menu.querySelectorAll('.selector-option').forEach(opt => {
          opt.addEventListener('click', (ev) => {
            ev.stopPropagation();
            const v = opt.getAttribute('data-value');
            if (v && selected) selected.textContent = v;
            menu.classList.remove('show');
            console.log('Floating Fund pagination page size set to', v);
          });
        });
      }

      // close on outside click
      document.addEventListener('click', (e) => {
        if (!e.target.closest('.pagination-selector')) menu.classList.remove('show');
      });
    }
    })();

    // Export floating fund data to CSV
    if (exportBtn) {
      exportBtn.addEventListener('click', () => {
        const visibleRows = Array.from(floatingFundContent.querySelectorAll('.floating-fund-row')).filter(r => r.style.display !== 'none');
        const headers = ['Date & Time', 'Amount (USDT)', 'Bot ID', 'Release Date'];
        const rows = visibleRows.map(r => {
          const cells = r.querySelectorAll('.floating-fund-cell');
          return [
            cells[0]?.textContent.trim() || '',
            cells[1]?.textContent.trim() || '',
            cells[2]?.textContent.trim() || '',
            cells[3]?.textContent.trim() || '',
          ];
        });
        if (window.UIUtils && window.UIUtils.downloadCSV) {
          window.UIUtils.downloadCSV(headers, rows, 'floating-fund.csv');
        } else {
          const csv = [headers.join(',')];
          rows.forEach(r => csv.push(r.map(c => '"' + c + '"').join(',')));
          const blob = new Blob([csv.join('\n')], { type: 'text/csv' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'floating-fund.csv';
          document.body.appendChild(a);
          a.click();
          a.remove();
          URL.revokeObjectURL(url);
        }
      });
    }

    // Close menus when clicking outside
    document.addEventListener('click', () => {
      floatingFundContent.querySelectorAll('.filter-menu.open').forEach(m => m.classList.remove('open'));
    });

    // initial apply
    applyFloatingFundFilters();
  })();

  // --- SwiftBot Transaction History Filters (dedicated initializer) ---
  (function swiftbotTransactionFilters() {
    const root = document.querySelector('#swiftbot-transaction-content');
    if (!root) return;

    const searchInput = root.querySelector('.search-input');
    const typeFilter = root.querySelector('#type-filter');
    const dateFilter = root.querySelector('#date-filter');
    const exportBtn = root.querySelector('.export-button');
    const paginationSelector = root.querySelector('.pagination-selector');

    // parse rows: first cell date, second cell type, third amount
    function parseRow(row) {
      const cells = Array.from(row.querySelectorAll('.transaction-cell'));
      const dateText = cells[0] ? cells[0].textContent.trim() : '';
      let date = null;
      if (dateText) {
        const parts = dateText.split(',')[0].trim().split('/');
        if (parts.length === 3) {
          const d = parseInt(parts[0],10); const m = parseInt(parts[1],10)-1; const y = parseInt(parts[2],10);
          date = new Date(y,m,d);
        }
      }
      const type = cells[1] ? cells[1].textContent.trim() : '';
      const amount = cells[2] ? cells[2].textContent.trim() : '';
      const status = cells[3] ? cells[3].textContent.trim() : '';
      return { row, date, type, amount, status, text: row.textContent.trim() };
    }

    let allRows = Array.from(root.querySelectorAll('.transaction-row')).map(parseRow);

    let state = { search: '', type: 'All', dateRange: null };

    function applyFilters() {
      allRows.forEach(item => {
        let visible = true;
        if (state.search) {
          if (!item.text.toLowerCase().includes(state.search.toLowerCase())) visible = false;
        }
        if (state.type && state.type !== 'All') {
          if (!item.type.toLowerCase().includes(state.type.toLowerCase())) visible = false;
        }
        if (state.dateRange && state.dateRange.start && state.dateRange.end && item.date) {
          const d = item.date; const s = state.dateRange.start; const e = state.dateRange.end;
          const start = new Date(s.getFullYear(), s.getMonth(), s.getDate());
          const end = new Date(e.getFullYear(), e.getMonth(), e.getDate());
          if (d < start || d > end) visible = false;
        }
        item.row.style.display = visible ? '' : 'none';
      });
    }

    if (searchInput) searchInput.addEventListener('input', safeDebounce((e) => { state.search = e.target.value.trim(); applyFilters(); }, 250));

    const typeOptions = ['All','Send','Receive','Reward','SwiftVault','Deposit','Withdraw','Transfer'];
    if (typeFilter) {
      if (window.UIUtils && window.UIUtils.createFilterMenu) {
        window.UIUtils.createFilterMenu(typeFilter, typeOptions, (opt) => { state.type = opt; typeFilter.querySelector('.filter-text').textContent = opt; applyFilters(); });
        typeFilter.addEventListener('click', (e) => { e.stopPropagation(); typeFilter.querySelector('.filter-menu').classList.toggle('open'); });
      } else {
        const menu = typeFilter.querySelector('.filter-menu');
        typeOptions.forEach(opt => { const div = document.createElement('div'); div.className = 'filter-option'; div.textContent = opt; div.addEventListener('click', (ev)=>{ ev.stopPropagation(); state.type = opt; typeFilter.querySelector('.filter-text').textContent = opt; if (menu) menu.classList.remove('open'); applyFilters(); }); if (menu) menu.appendChild(div); });
        typeFilter.addEventListener('click', (e)=>{ e.stopPropagation(); const menuEl = typeFilter.querySelector('.filter-menu'); if (menuEl) menuEl.classList.toggle('open'); });
      }
    }

    // date picker basic wiring
    if (dateFilter) {
      const picker = dateFilter.querySelector('.date-range-picker');
      const fromInput = picker ? picker.querySelector('.date-from') : null;
      const toInput = picker ? picker.querySelector('.date-to') : null;
      const applyBtn = picker ? picker.querySelector('.date-apply') : null;
      const clearBtn = picker ? picker.querySelector('.date-clear') : null;
      const label = dateFilter.querySelector('.filter-text'); if (label) label.textContent = 'All Dates';
      if (dateFilter) dateFilter.addEventListener('click', (e)=>{ if (e.target.closest('.date-range-picker')) return; e.stopPropagation(); if (picker) picker.classList.toggle('open'); });
      if (applyBtn) applyBtn.addEventListener('click', (ev)=>{ ev.stopPropagation(); const f = fromInput && fromInput.value ? new Date(fromInput.value) : null; const t = toInput && toInput.value ? new Date(toInput.value) : null; if (f && t && f<=t) { state.dateRange = { start: f, end: t }; if (label) label.textContent = `${fromInput.value} → ${toInput.value}`; } else { state.dateRange = null; if (label) label.textContent = 'All Dates'; } if (picker) picker.classList.remove('open'); applyFilters(); });
      if (clearBtn) clearBtn.addEventListener('click', (ev)=>{ ev.stopPropagation(); if (fromInput) fromInput.value=''; if (toInput) toInput.value=''; state.dateRange = null; if (label) label.textContent='All Dates'; if (picker) picker.classList.remove('open'); applyFilters(); });
    }

    // pagination selector init
    if (paginationSelector) {
      const menu = paginationSelector.querySelector('.selector-dropdown');
      if (window.UIUtils && window.UIUtils.initSelectorDropdown && menu) {
        window.UIUtils.initSelectorDropdown(paginationSelector, menu, '.selector-option', (v)=>{ const sel = paginationSelector.querySelector('.selector-value'); if (sel) sel.textContent = v; console.log('SwiftBot transaction page size', v); });
      } else if (menu) {
        paginationSelector.addEventListener('click', (e)=>{ e.stopPropagation(); menu.classList.toggle('show'); });
        menu.querySelectorAll('.selector-option').forEach(opt=>{ opt.addEventListener('click',(ev)=>{ ev.stopPropagation(); const v = opt.getAttribute('data-value')||opt.textContent.trim(); const sel = paginationSelector.querySelector('.selector-value'); if (sel) sel.textContent = v; menu.classList.remove('show'); console.log('SwiftBot transaction page size', v); }); });
      }
    }

    // export
    if (exportBtn) {
      exportBtn.addEventListener('click', ()=>{
        const visibleRows = Array.from(root.querySelectorAll('.transaction-row')).filter(r=> r.style.display !== 'none');
        if (!visibleRows.length) return;
        const headers = ['Date & Time','Type','Amount','Status'];
        const rows = visibleRows.map(r=> Array.from(r.querySelectorAll('.transaction-cell')).map(c=> c.textContent.trim()));
        if (window.UIUtils && window.UIUtils.downloadCSV) window.UIUtils.downloadCSV(headers, rows, 'swiftbot-transactions.csv');
      });
    }

    // close menus on outside click
    document.addEventListener('click', ()=>{ if (root) { root.querySelectorAll('.filter-menu.open').forEach(m=>m.classList.remove('open')); const p = root.querySelector('.date-range-picker.open'); if (p) p.classList.remove('open'); } });

    // initial apply
    applyFilters();
  })();

  // --- SwiftEarn Transaction History Filters (dedicated initializer) ---
  (function swiftEarnTransactionFilters() {
    const root = document.querySelector('.component-swiftearn-history');
    if (!root) return;

    const searchInput = root.querySelector('.search-input');
    const typeFilter = root.querySelector('#type-filter');
    const dateFilter = root.querySelector('#date-filter');
    const exportBtn = root.querySelector('.export-button');
    const paginationSelector = root.querySelector('.pagination-selector');

    // parse rows: first cell date, second cell type, third amount, fourth status
    function parseRow(row) {
      const cells = Array.from(row.querySelectorAll('.transaction-cell'));
      const dateText = cells[0] ? cells[0].textContent.trim() : '';
      let date = null;
      if (dateText) {
        const parts = dateText.split(',')[0].trim().split('/');
        if (parts.length === 3) {
          const d = parseInt(parts[0],10); const m = parseInt(parts[1],10)-1; const y = parseInt(parts[2],10);
          date = new Date(y,m,d);
        }
      }
      const type = cells[1] ? cells[1].textContent.trim() : '';
      const amount = cells[2] ? cells[2].textContent.trim() : '';
      const status = cells[3] ? cells[3].textContent.trim() : '';
      return { row, date, type, amount, status, text: row.textContent.trim() };
    }

    let allRows = Array.from(root.querySelectorAll('.transaction-row')).map(parseRow);

    let state = { search: '', type: 'Type', dateRange: null };

    function applyFilters() {
      allRows.forEach(item => {
        let visible = true;
        if (state.search) {
          if (!item.text.toLowerCase().includes(state.search.toLowerCase())) visible = false;
        }
        if (state.type && state.type !== 'Type') {
          if (!item.type.toLowerCase().includes(state.type.toLowerCase())) visible = false;
        }
        if (state.dateRange && state.dateRange.start && state.dateRange.end && item.date) {
          const d = item.date; const s = state.dateRange.start; const e = state.dateRange.end;
          const start = new Date(s.getFullYear(), s.getMonth(), s.getDate());
          const end = new Date(e.getFullYear(), e.getMonth(), e.getDate());
          if (d < start || d > end) visible = false;
        }
        item.row.style.display = visible ? '' : 'none';
      });
    }

    if (searchInput) searchInput.addEventListener('input', safeDebounce((e) => { state.search = e.target.value.trim(); applyFilters(); }, 250));

    const typeOptions = ['Type','Deposit','Withdrawal','Profit Distribution','Daily Earning'];
    if (typeFilter) {
      if (window.UIUtils && window.UIUtils.createFilterMenu) {
        window.UIUtils.createFilterMenu(typeFilter, typeOptions, (opt) => { state.type = opt; typeFilter.querySelector('.filter-text').textContent = opt; applyFilters(); });
        typeFilter.addEventListener('click', (e) => { e.stopPropagation(); typeFilter.querySelector('.filter-menu').classList.toggle('open'); });
      } else {
        const menu = typeFilter.querySelector('.filter-menu');
        typeOptions.forEach(opt => { const div = document.createElement('div'); div.className = 'filter-option'; div.textContent = opt; div.addEventListener('click', (ev)=>{ ev.stopPropagation(); state.type = opt; typeFilter.querySelector('.filter-text').textContent = opt; if (menu) menu.classList.remove('open'); applyFilters(); }); if (menu) menu.appendChild(div); });
        typeFilter.addEventListener('click', (e)=>{ e.stopPropagation(); const menuEl = typeFilter.querySelector('.filter-menu'); if (menuEl) menuEl.classList.toggle('open'); });
      }
    }

    // date picker using the shared reusable component
    if (dateFilter) {
      if (window.UIUtils && window.UIUtils.createDateRangePicker) {
        window.UIUtils.createDateRangePicker(dateFilter, {
          presets: ['Today','This Week','This Month','Last 7 Days','Last 30 Days','Custom'],
          onApply: (start, end, label) => {
            state.dateRange = { start, end };
            const lbl = dateFilter.querySelector('.filter-text'); if (lbl) lbl.textContent = label;
            applyFilters();
          },
          onClear: () => {
            state.dateRange = null;
            const lbl = dateFilter.querySelector('.filter-text'); if (lbl) lbl.textContent = 'This Month';
            applyFilters();
          }
        });
      } else {
        // fallback to basic text change
        const picker = dateFilter.querySelector('.date-range-picker');
        const label = dateFilter.querySelector('.filter-text'); if (label) label.textContent = 'This Month';
        if (dateFilter) dateFilter.addEventListener('click', (e)=>{ if (e.target.closest('.date-range-picker')) return; e.stopPropagation(); console.log('Date filter clicked - fallback mode'); });
      }
    }

    // pagination selector init
    if (paginationSelector) {
      const menu = paginationSelector.querySelector('.selector-dropdown');
      if (window.UIUtils && window.UIUtils.initSelectorDropdown && menu) {
        window.UIUtils.initSelectorDropdown(paginationSelector, menu, '.selector-option', (v)=>{ const sel = paginationSelector.querySelector('.selector-value'); if (sel) sel.textContent = v; console.log('SwiftEarn page size', v); });
      } else if (menu) {
        paginationSelector.addEventListener('click', (e)=>{ e.stopPropagation(); menu.classList.toggle('show'); });
        menu.querySelectorAll('.selector-option').forEach(opt=>{ opt.addEventListener('click',(ev)=>{ ev.stopPropagation(); const v = opt.getAttribute('data-value')||opt.textContent.trim(); const sel = paginationSelector.querySelector('.selector-value'); if (sel) sel.textContent = v; menu.classList.remove('show'); console.log('SwiftEarn page size', v); }); });
      }
    }

    // export
    if (exportBtn) {
      exportBtn.addEventListener('click', ()=>{
        const visibleRows = Array.from(root.querySelectorAll('.transaction-row')).filter(r=> r.style.display !== 'none');
        if (!visibleRows.length) return;
        const headers = ['Date & Time','Type','Amount (USDT)','Status'];
        const rows = visibleRows.map(r=> Array.from(r.querySelectorAll('.transaction-cell')).map(c=> c.textContent.trim()));
        if (window.UIUtils && window.UIUtils.downloadCSV) window.UIUtils.downloadCSV(headers, rows, 'swiftearn-transactions.csv');
      });
    }

    // close menus on outside click
    document.addEventListener('click', ()=>{ if (root) { root.querySelectorAll('.filter-menu.open').forEach(m=>m.classList.remove('open')); const p = root.querySelector('.date-range-picker.open'); if (p) p.classList.remove('open'); } });

    // initial apply
    applyFilters();
  })();

  // --- SwiftInvest History Tabs, Filters, and Pagination (dedicated initializer) ---
  (function swiftInvestHistoryTabs() {
    const root = document.querySelector('.component-swiftinvest-history');
    if (!root) return;

    const tabItems = root.querySelectorAll('.tab-item');
    const tabContents = root.querySelectorAll('.tab-content');
    const searchInput = root.querySelector('.search-input');
    const typeFilter = root.querySelector('#type-filter');
    const dateFilter = root.querySelector('#date-filter');
    const exportBtn = root.querySelector('.export-button');
    const paginationSelector = root.querySelector('.pagination-selector');

    // Tab switching
    tabItems.forEach((tab, index) => {
      tab.addEventListener('click', () => {
        // Remove active from all tabs and contents
        tabItems.forEach(t => t.classList.remove('active'));
        tabContents.forEach(c => c.classList.remove('active'));

        // Add active to clicked tab and corresponding content
        tab.classList.add('active');
        if (tabContents[index]) tabContents[index].classList.add('active');
      });
    });

    // Only initialize filters for the "All" tab content
    const allInvestmentsContent = root.querySelector('#all-investments-content');
    if (!allInvestmentsContent) return;

    // parse investment rows: cells contain date, id, plan, return, amount, end date, release date, status
    function parseInvestmentRow(row) {
      const cells = Array.from(row.querySelectorAll('.investment-cell'));
      const dateText = cells[0] ? cells[0].textContent.trim() : '';
      let date = null;
      if (dateText) {
        const parts = dateText.split(',')[0].trim().split('/');
        if (parts.length === 3) {
          const d = parseInt(parts[0],10); const m = parseInt(parts[1],10)-1; const y = parseInt(parts[2],10);
          date = new Date(y,m,d);
        }
      }
      const id = cells[1] ? cells[1].textContent.trim() : '';
      const plan = cells[2] ? cells[2].textContent.trim() : '';
      const status = cells[7] ? cells[7].textContent.trim() : '';
      return { row, date, id, plan, status, text: row.textContent.trim() };
    }

    let allRows = Array.from(allInvestmentsContent.querySelectorAll('.investment-row')).map(parseInvestmentRow);

    let state = { search: '', type: 'Type', dateRange: null };

    function applyFilters() {
      allRows.forEach(item => {
        let visible = true;
        if (state.search) {
          if (!item.text.toLowerCase().includes(state.search.toLowerCase())) visible = false;
        }
        if (state.type && state.type !== 'Type') {
          if (!item.plan.toLowerCase().includes(state.type.toLowerCase()) &&
              !item.status.toLowerCase().includes(state.type.toLowerCase())) visible = false;
        }
        if (state.dateRange && state.dateRange.start && state.dateRange.end && item.date) {
          const d = item.date; const s = state.dateRange.start; const e = state.dateRange.end;
          const start = new Date(s.getFullYear(), s.getMonth(), s.getDate());
          const end = new Date(e.getFullYear(), e.getMonth(), e.getDate());
          if (d < start || d > end) visible = false;
        }
        item.row.style.display = visible ? '' : 'none';
      });
    }

    if (searchInput) searchInput.addEventListener('input', safeDebounce((e) => { state.search = e.target.value.trim(); applyFilters(); }, 250));

    const typeOptions = ['Type','1-Year Plan','6-Month Plan','3-Month Plan','Active','Complete','Withdrawn'];
    if (typeFilter) {
      if (window.UIUtils && window.UIUtils.createFilterMenu) {
        window.UIUtils.createFilterMenu(typeFilter, typeOptions, (opt) => { state.type = opt; typeFilter.querySelector('.filter-text').textContent = opt; applyFilters(); });
        typeFilter.addEventListener('click', (e) => { e.stopPropagation(); typeFilter.querySelector('.filter-menu').classList.toggle('open'); });
      } else {
        const menu = typeFilter.querySelector('.filter-menu');
        typeOptions.forEach(opt => { const div = document.createElement('div'); div.className = 'filter-option'; div.textContent = opt; div.addEventListener('click', (ev)=>{ ev.stopPropagation(); state.type = opt; typeFilter.querySelector('.filter-text').textContent = opt; if (menu) menu.classList.remove('open'); applyFilters(); }); if (menu) menu.appendChild(div); });
        typeFilter.addEventListener('click', (e)=>{ e.stopPropagation(); const menuEl = typeFilter.querySelector('.filter-menu'); if (menuEl) menuEl.classList.toggle('open'); });
      }
    }

    // date picker using the shared reusable component
    if (dateFilter) {
      if (window.UIUtils && window.UIUtils.createDateRangePicker) {
        window.UIUtils.createDateRangePicker(dateFilter, {
          presets: ['Today','This Week','This Month','Last 7 Days','Last 30 Days','Custom'],
          onApply: (start, end, label) => {
            state.dateRange = { start, end };
            const lbl = dateFilter.querySelector('.filter-text'); if (lbl) lbl.textContent = label;
            applyFilters();
          },
          onClear: () => {
            state.dateRange = null;
            const lbl = dateFilter.querySelector('.filter-text'); if (lbl) lbl.textContent = 'This Month';
            applyFilters();
          }
        });
      } else {
        // fallback to basic text change
        const picker = dateFilter.querySelector('.date-range-picker');
        const label = dateFilter.querySelector('.filter-text'); if (label) label.textContent = 'This Month';
        if (dateFilter) dateFilter.addEventListener('click', (e)=>{ if (e.target.closest('.date-range-picker')) return; e.stopPropagation(); console.log('Date filter clicked - fallback mode'); });
      }
    }

    // pagination selector init
    if (paginationSelector) {
      const menu = paginationSelector.querySelector('.selector-dropdown');
      if (window.UIUtils && window.UIUtils.initSelectorDropdown && menu) {
        window.UIUtils.initSelectorDropdown(paginationSelector, menu, '.selector-option', (v)=>{ const sel = paginationSelector.querySelector('.selector-value'); if (sel) sel.textContent = v; console.log('SwiftInvest page size', v); });
      } else if (menu) {
        paginationSelector.addEventListener('click', (e)=>{ e.stopPropagation(); menu.classList.toggle('show'); });
        menu.querySelectorAll('.selector-option').forEach(opt=>{ opt.addEventListener('click',(ev)=>{ ev.stopPropagation(); const v = opt.getAttribute('data-value')||opt.textContent.trim(); const sel = paginationSelector.querySelector('.selector-value'); if (sel) sel.textContent = v; menu.classList.remove('show'); console.log('SwiftInvest page size', v); }); });
      }
    }

    // export
    if (exportBtn) {
      exportBtn.addEventListener('click', ()=>{
        const activeTab = root.querySelector('.tab-content.active');
        const visibleRows = Array.from((activeTab || allInvestmentsContent).querySelectorAll('.investment-row')).filter(r=> r.style.display !== 'none');
        if (!visibleRows.length) return;
        const headers = ['Date & Time','ID','Plan','Total Net Return','Amount (USDT)','End Date & Time','Release Date','Status','Action'];
        const rows = visibleRows.map(r=> Array.from(r.querySelectorAll('.investment-cell')).map(c=> c.textContent.trim()));
        if (window.UIUtils && window.UIUtils.downloadCSV) window.UIUtils.downloadCSV(headers, rows, 'swiftinvest-investments.csv');
      });
    }

    // close menus on outside click
    document.addEventListener('click', ()=>{ if (root) { root.querySelectorAll('.filter-menu.open').forEach(m=>m.classList.remove('open')); const p = root.querySelector('.date-range-picker.open'); if (p) p.classList.remove('open'); } });

    // initial apply
    applyFilters();
  })();

  // Initialize any remaining filter dropdowns, pagination selectors, and export buttons across pages
  (function initGenericFiltersAndPagination() {
    const typeOptions = ['All','Send','Receive','Reward','SwiftVault','Deposit','Withdraw','Transfer'];
    const botIdOptions = ['Bot ID','1INCHUSDT','BTCUSDT','ETHUSDT','USDCUSDT'];
    const monthOptions = ['This Month','Last Month','Last 3 Months','Last 6 Months','This Year'];

    // Filters
    document.querySelectorAll('.filter-dropdown').forEach(el => {
      if (!el || el.dataset.inited) return;
      // Skip elements that are managed by specific initializers to avoid conflicts
      if (el.closest('.component-transaction-history') || el.closest('#swiftbot-floating-content') || el.closest('#swiftbot-transaction-content') || el.closest('.component-swiftearn-history') || el.closest('.component-swiftinvest-history')) return;
      const dataFilter = (el.dataset.filter || el.id || '').toLowerCase();

      // Date filter: provide basic open/close and apply/clear behavior so UI is responsive
      if (dataFilter === 'date' || el.id === 'date-filter') {
        const picker = el.querySelector('.date-range-picker');
        const label = el.querySelector('.filter-text');
        if (label) label.textContent = 'All Dates';

        el.addEventListener('click', (e) => {
          if (e.target.closest('.date-range-picker')) return;
          e.stopPropagation();
          if (picker) picker.classList.toggle('open');
        });

        if (picker) {
          const fromInput = picker.querySelector('.date-from');
          const toInput = picker.querySelector('.date-to');
          const applyBtn = picker.querySelector('.date-apply');
          const clearBtn = picker.querySelector('.date-clear');

          if (applyBtn) applyBtn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            const f = fromInput && fromInput.value ? fromInput.value : '';
            const t = toInput && toInput.value ? toInput.value : '';
            if (label) label.textContent = (f && t) ? `${f} �� ${t}` : 'All Dates';
            picker.classList.remove('open');
            document.dispatchEvent(new CustomEvent('filters:changed', { detail: { source: el, from: f, to: t } }));
          });

          if (clearBtn) clearBtn.addEventListener('click', (ev) => {
            ev.stopPropagation();
            if (fromInput) fromInput.value = '';
            if (toInput) toInput.value = '';
            if (label) label.textContent = 'All Dates';
            picker.classList.remove('open');
            document.dispatchEvent(new CustomEvent('filters:changed', { detail: { source: el, cleared: true } }));
          });
        }

        el.dataset.inited = 'true';
        return;
      }

      // Option lists (type, bot-id, month)
      let options = null;
      if (dataFilter === 'type' || el.id === 'type-filter') options = typeOptions;
      else if (dataFilter === 'bot-id' || el.id === 'bot-id-filter') options = botIdOptions;
      else if (dataFilter === 'month' || el.id === 'month-filter') options = monthOptions;

      if (options && options.length) {
        if (window.UIUtils && window.UIUtils.createFilterMenu) {
          window.UIUtils.createFilterMenu(el, options, (opt) => {
            const label = el.querySelector('.filter-text');
            if (label) label.textContent = opt;
            document.dispatchEvent(new CustomEvent('filters:changed', { detail: { source: el, value: opt } }));
          });

          el.addEventListener('click', (e) => { e.stopPropagation(); const menuEl = el.querySelector('.filter-menu'); if (menuEl) menuEl.classList.toggle('open'); });
        } else {
          const menu = el.querySelector('.filter-menu');
          options.forEach(opt => {
            const div = document.createElement('div');
            div.className = 'filter-option';
            div.textContent = opt;
            div.addEventListener('click', (ev) => {
              ev.stopPropagation();
              const label = el.querySelector('.filter-text');
              if (label) label.textContent = opt;
              if (menu) menu.classList.remove('open');
              document.dispatchEvent(new CustomEvent('filters:changed', { detail: { source: el, value: opt } }));
            });
            if (menu) menu.appendChild(div);
          });

          el.addEventListener('click', (e) => { e.stopPropagation(); const menuEl = el.querySelector('.filter-menu'); if (menuEl) menuEl.classList.toggle('open'); });
        }
      }

      el.dataset.inited = 'true';
    });

    // Pagination / selector dropdowns
    const dropdownConfigs = [
      { triggerSel: '.pagination-dropdown', menuSel: '.pagination-dropdown-menu', optionSel: '.pagination-option', selectedSel: '.pagination-selected' },
      { triggerSel: '.pagination-selector', menuSel: '.selector-dropdown', optionSel: '.selector-option', selectedSel: '.selector-value' }
    ];

    dropdownConfigs.forEach(cfg => {
      document.querySelectorAll(cfg.triggerSel).forEach(trigger => {
        if (!trigger || trigger.dataset.inited) return;
        // Skip pagination controls inside specific components handled separately
        if (trigger.closest('.component-transaction-history') || trigger.closest('#swiftbot-floating-content') || trigger.closest('#swiftbot-transaction-content') || trigger.closest('.component-swiftearn-history') || trigger.closest('.component-swiftinvest-history')) { trigger.dataset.inited = 'true'; return; }
        const menu = trigger.querySelector(cfg.menuSel);
        const selected = trigger.querySelector(cfg.selectedSel);
        if (!menu) { trigger.dataset.inited = 'true'; return; }

        if (window.UIUtils && window.UIUtils.initSelectorDropdown) {
          window.UIUtils.initSelectorDropdown(trigger, menu, cfg.optionSel, (v, opt) => { if (selected) selected.textContent = v; console.log('Pagination page size set to', v); });
        } else {
          trigger.addEventListener('click', (e) => { e.stopPropagation(); menu.classList.toggle('show'); });
          menu.querySelectorAll(cfg.optionSel).forEach(opt => {
            opt.addEventListener('click', (ev) => {
              ev.stopPropagation();
              const v = opt.getAttribute('data-value') || opt.textContent.trim();
              if (selected) selected.textContent = v;
              menu.querySelectorAll(cfg.optionSel).forEach(o => o.classList.remove('active'));
              opt.classList.add('active');
              menu.classList.remove('show');
              console.log('Pagination page size set to', v);
            });
          });
        }

        // close on outside click
        document.addEventListener('click', (e) => { if (!e.target.closest(cfg.triggerSel)) menu.classList.remove('show'); });
        trigger.dataset.inited = 'true';
      });
    });

    // Export buttons - generic CSV export for visible rows
    document.querySelectorAll('.export-button').forEach(btn => {
      if (btn.dataset.inited) return;
      btn.addEventListener('click', () => {
        const root = btn.closest('.tab-content') || document;
        const rows = Array.from(root.querySelectorAll('.transaction-row, .floating-fund-row'));
        const visibleRows = rows.filter(r => r.style.display !== 'none');
        if (!visibleRows.length) return;

        const headers = [];
        // derive headers from first row's children class names or text
        const firstCells = Array.from(visibleRows[0].children);
        firstCells.forEach((c, i) => headers.push(c.getAttribute('data-header') || c.className || `Col ${i+1}`));

        const data = visibleRows.map(r => Array.from(r.children).map(c => c.textContent.trim()));
        if (window.UIUtils && window.UIUtils.downloadCSV) {
          window.UIUtils.downloadCSV(headers, data, 'export.csv');
        } else {
          const csv = [headers.join(',')];
          data.forEach(r => csv.push(r.map(c => '"' + String(c || '').replace(/"/g, '""') + '"').join(',')));
          const blob = new Blob([csv.join('\n')], { type: 'text/csv' });
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;
          a.download = 'export.csv';
          document.body.appendChild(a);
          a.click();
          a.remove();
          URL.revokeObjectURL(url);
        }
      });
      btn.dataset.inited = 'true';
    });
  })();

  // Sidebar dropdowns - simplified: only toggle dropdowns, do not intercept anchor navigation
  $$('.nav-item.has-dropdown').forEach(dropdown => {
    dropdown.addEventListener('click', (e) => {
      // if clicking a link inside, let it handle navigation
      if (e.target.closest('a')) return;
      e.stopPropagation();
      const dropdownId = dropdown.getAttribute('data-dropdown');
      const submenu = document.getElementById(`${dropdownId}-submenu`);

      $$('.nav-item.has-dropdown').forEach(item => { if (item !== dropdown) item.classList.remove('open'); });
      $$('.nav-submenu').forEach(menu => { if (menu !== submenu) menu.classList.remove('show'); });

      dropdown.classList.toggle('open');
      if (submenu) submenu.classList.toggle('show');
    });
  });

  // Submenu items: anchors will navigate via hash router. Non-anchor items can use data-route attribute.
  document.querySelectorAll('.nav-submenu .submenu-item').forEach(item => {
    if (item.tagName && item.tagName.toLowerCase() === 'a') return; // anchors handled by browser
    item.addEventListener('click', (e) => {
      e.stopPropagation();
      const route = item.getAttribute('data-route');
      if (route) {
        window.location.hash = route.startsWith('#') ? route : `#${route}`;
      }
      // mark active within submenu
      const parent = item.closest('.nav-submenu');
      if (parent) parent.querySelectorAll('.submenu-item').forEach(si => si.classList.remove('active'));
      item.classList.add('active');
    });
  });

  // Top-level navigation (non-dropdown items) -> use hash routing
  document.querySelectorAll('.nav-item:not(.has-dropdown)').forEach(item => {
    item.addEventListener('click', (e) => {
      e.stopPropagation();
      // collapse dropdowns
      $$('.nav-item.has-dropdown').forEach(nd => nd.classList.remove('open'));
      $$('.nav-submenu').forEach(menu => menu.classList.remove('show'));

      // clear previous active states
      document.querySelectorAll('.submenu-item').forEach(si => si.classList.remove('active'));
      document.querySelectorAll('.nav-item').forEach(ni => ni.classList.remove('active'));

      item.classList.add('active');
      const text = item.textContent.trim();
      if (text === 'Dashboard') {
        window.location.hash = '#/dashboard';
      }
    });
  });

  // Close sidebar dropdowns when clicking outside
  document.addEventListener('click', (e) => {
    if (!e.target.closest('.nav-item.has-dropdown') && !e.target.closest('.nav-submenu')) {
      $$('.nav-item.has-dropdown').forEach(item => item.classList.remove('open'));
      $$('.nav-submenu').forEach(menu => menu.classList.remove('show'));
    }
  });

  // Sync sidebar active submenu based on current path
  (function syncSidebarActive() {
    try {
      const path = window.location.pathname || '';
      const norm = path.split('/').pop().toLowerCase();
      // clear previous active
      document.querySelectorAll('.nav-submenu').forEach(s => s.querySelectorAll('.submenu-item').forEach(si => si.classList.remove('active')));
      // find submenu item whose text matches current page
      const targetMap = {
        'demoaccount.html': 'Demo Account',
        'demoaccount': 'Demo Account',
        'swiftbot.html': 'SwiftBot',
        'swiftbot': 'SwiftBot',
        'swiftwallet.html': 'SwiftWallet',
        'swiftearn.html': 'SwiftEarn',
        'swiftearn': 'SwiftEarn',
        'swiftinvest.html': 'SwiftInvest',
        'swiftinvest': 'SwiftInvest',
        'swiftfuture.html': 'SwiftFuture',
        'swiftfuture': 'SwiftFuture',
        '': 'SwiftWallet',
        'wallet': 'SwiftWallet'
      };
      const desired = targetMap[norm];
      if (desired) {
        // clear previous open/active states first
        $$('.nav-item.has-dropdown').forEach(nd => nd.classList.remove('open'));
        $$('.nav-submenu').forEach(menu => menu.classList.remove('show'));
        const el = Array.from(document.querySelectorAll('.submenu-item')).find(i => i.textContent.trim() === desired);
        if (el) {
          el.classList.add('active');
          const parent = el.closest('.nav-submenu');
          if (parent) {
            parent.classList.add('show');
            const dd = parent.id.replace(/-submenu$/, '');
            const navItem = document.querySelector(`.nav-item.has-dropdown[data-dropdown="${dd}"]`);
            if (navItem) navItem.classList.add('open');
          }
        }
      }
    } catch (err) {
      // ignore
    }
  })();

}

// Boot sequence
document.addEventListener('DOMContentLoaded', async () => {
  await loadAllComponents();
  // Give a small delay in case components include images/styles to render
  requestAnimationFrame(() => {
    initUI();
    // start router if available
    if (typeof createHashRouter === 'function' && typeof ROUTE_MAP !== 'undefined') {
      const router = createHashRouter(ROUTE_MAP, { defaultRoute: '/dashboard', activeClass: 'active' });
      router.start('.sidebar-nav');
    }
  });
});
