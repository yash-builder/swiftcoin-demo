(function(){
  // Lightweight shared UI utilities for filters, dropdowns, CSV export, debounce
  function debounce(fn, wait = 200) {
    let t;
    return (...args) => {
      clearTimeout(t);
      t = setTimeout(() => fn(...args), wait);
    };
  }

  function downloadCSV(headers, rows, filename = 'export.csv') {
    const csv = [headers.join(',')];
    rows.forEach(r => {
      const line = r.map(c => '"' + String(c || '').replace(/"/g, '""') + '"').join(',');
      csv.push(line);
    });
    const blob = new Blob([csv.join('\n')], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function initSelectorDropdown(triggerEl, menuEl, optionSelector, onSelect) {
    if (!triggerEl || !menuEl) return;
    function closeMenu() {
      menuEl.classList.remove('show');
      triggerEl.setAttribute('aria-expanded', 'false');
      menuEl.style.position = '';
      menuEl.style.top = '';
      menuEl.style.left = '';
      menuEl.style.minWidth = '';
    }
    function openMenu(positionFixed = true) {
      menuEl.classList.add('show');
      triggerEl.setAttribute('aria-expanded', 'true');
      if (positionFixed) {
        const rect = triggerEl.getBoundingClientRect();
        menuEl.style.position = 'fixed';
        menuEl.style.top = (rect.bottom + 6) + 'px';
        menuEl.style.left = rect.left + 'px';
        menuEl.style.minWidth = rect.width + 'px';
      }
    }
    triggerEl.addEventListener('click', (e) => {
      e.stopPropagation();
      if (menuEl.classList.contains('show')) closeMenu(); else openMenu(true);
    });
    menuEl.querySelectorAll(optionSelector).forEach(opt => {
      opt.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const v = opt.getAttribute('data-value') || opt.textContent.trim();
        if (typeof onSelect === 'function') onSelect(v, opt);
        // mark active
        menuEl.querySelectorAll(optionSelector).forEach(o => o.classList.remove('active'));
        opt.classList.add('active');
        closeMenu();
      });
    });
    document.addEventListener('click', (e) => {
      if (!e.target.closest || !triggerEl.contains(e.target)) {
        if (!menuEl.contains(e.target)) closeMenu();
      }
    });
    window.addEventListener('resize', () => { if (menuEl.classList.contains('show')) { const rect = triggerEl.getBoundingClientRect(); menuEl.style.top = (rect.bottom + 6) + 'px'; menuEl.style.left = rect.left + 'px'; menuEl.style.minWidth = rect.width + 'px'; } });
  }

  // create a simple filter menu (list of options) inside a filter element
  function createFilterMenu(containerEl, options, onSelect) {
    if (!containerEl) return;
    const menu = containerEl.querySelector('.filter-menu');
    if (!menu) return;
    menu.innerHTML = '';
    options.forEach(opt => {
      const div = document.createElement('div');
      div.className = 'filter-option';
      div.textContent = opt;
      div.addEventListener('click', (e) => { e.stopPropagation(); if (typeof onSelect === 'function') onSelect(opt, div); menu.classList.remove('open'); });
      menu.appendChild(div);
    });
  }

  // create a reusable date-range-picker inside a filter container
  function createDateRangePicker(containerEl, opts = {}) {
    if (!containerEl) return null;
    let picker = containerEl.querySelector('.date-range-picker');
    const onApply = typeof opts.onApply === 'function' ? opts.onApply : function(){};
    const onClear = typeof opts.onClear === 'function' ? opts.onClear : function(){};
    const presets = Array.isArray(opts.presets) ? opts.presets : ['Today','This Week','This Month','Last 7 Days','Last 30 Days','Custom'];

    if (!picker) {
      picker = document.createElement('div');
      picker.className = 'date-range-picker';
      picker.setAttribute('aria-hidden', 'true');

      const presetWrap = document.createElement('div');
      presetWrap.className = 'date-presets';
      presets.forEach(p => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'preset-btn';
        b.dataset.range = p.toLowerCase().replace(/[^a-z0-9]+/g,'_');
        b.textContent = p;
        presetWrap.appendChild(b);
      });

      const inputs = document.createElement('div'); inputs.className = 'date-inputs';
      const labelFrom = document.createElement('label'); labelFrom.textContent = 'From '; const inputFrom = document.createElement('input'); inputFrom.type = 'date'; inputFrom.className = 'date-from'; labelFrom.appendChild(inputFrom);
      const labelTo = document.createElement('label'); labelTo.textContent = 'To '; const inputTo = document.createElement('input'); inputTo.type = 'date'; inputTo.className = 'date-to'; labelTo.appendChild(inputTo);
      inputs.appendChild(labelFrom); inputs.appendChild(labelTo);

      const actions = document.createElement('div'); actions.className = 'date-actions';
      const applyBtn = document.createElement('button'); applyBtn.className = 'date-apply'; applyBtn.type = 'button'; applyBtn.disabled = true; applyBtn.textContent = 'Apply';
      const clearBtn = document.createElement('button'); clearBtn.className = 'date-clear'; clearBtn.type = 'button'; clearBtn.textContent = 'Clear';
      actions.appendChild(applyBtn); actions.appendChild(clearBtn);

      picker.appendChild(presetWrap); picker.appendChild(inputs); picker.appendChild(actions);
      containerEl.appendChild(picker);
    }

    const presetBtns = picker.querySelectorAll('.preset-btn');
    function clearActivePresets(){ presetBtns.forEach(b=>b.classList.remove('active')); }

    function toISO(d){ return d.toISOString().split('T')[0]; }
    function getThisMonthRange(){ const now=new Date(); const start=new Date(now.getFullYear(), now.getMonth(),1); const end=new Date(now.getFullYear(), now.getMonth()+1,0); return {start,end}; }
    function getWeekRange(d){ const dt=new Date(d); const day = dt.getDay(); const diff = dt.getDate() - day + (day===0? -6:1); const start = new Date(dt.setDate(diff)); const end = new Date(start); end.setDate(start.getDate()+6); return {start,end}; }

    // preset handling
    presetBtns.forEach(btn => {
      btn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        const range = btn.dataset.range;
        clearActivePresets(); btn.classList.add('active');
        const now = new Date(); let r=null;
        if (range === 'today') r = { start: new Date(now.getFullYear(),now.getMonth(),now.getDate()), end: new Date(now.getFullYear(),now.getMonth(),now.getDate()) };
        else if (range === 'this_week') r = getWeekRange(new Date());
        else if (range === 'this_month') r = getThisMonthRange();
        else if (range === 'last_7_days') { const end=new Date(now.getFullYear(),now.getMonth(),now.getDate()); const start=new Date(end); start.setDate(end.getDate()-6); r={start,end}; }
        else if (range === 'last_30_days') { const end=new Date(now.getFullYear(),now.getMonth(),now.getDate()); const start=new Date(end); start.setDate(end.getDate()-29); r={start,end}; }
        else if (range === 'custom') { if (inputFrom) inputFrom.focus(); clearActivePresets(); return; }
        if (r) { if (inputFrom) inputFrom.value = toISO(r.start); if (inputTo) inputTo.value = toISO(r.end); if (applyBtn) applyBtn.disabled = false; onApply(r.start, r.end, btn.textContent); picker.classList.remove('open'); }
      });
    });

    // input change validation
    [picker.querySelector('.date-from'), picker.querySelector('.date-to')].forEach(inp => { if (!inp) return; inp.addEventListener('input', (ev) => { clearActivePresets(); const f = picker.querySelector('.date-from').value; const t = picker.querySelector('.date-to').value; if (f && t && new Date(f) <= new Date(t)) { picker.querySelector('.date-apply').disabled = false; } else { picker.querySelector('.date-apply').disabled = true; } }); });

    // apply/clear
    const applyBtn = picker.querySelector('.date-apply'); if (applyBtn) applyBtn.addEventListener('click', (ev) => { ev.stopPropagation(); const f = picker.querySelector('.date-from').value; const t = picker.querySelector('.date-to').value; if (f && t) { onApply(new Date(f), new Date(t), `${f} → ${t}`); } picker.classList.remove('open'); });
    const clearBtn = picker.querySelector('.date-clear'); if (clearBtn) clearBtn.addEventListener('click', (ev) => { ev.stopPropagation(); if (picker.querySelector('.date-from')) picker.querySelector('.date-from').value=''; if (picker.querySelector('.date-to')) picker.querySelector('.date-to').value=''; clearActivePresets(); onClear(); picker.classList.remove('open'); });

    // ensure max dates
    const todayISO = (new Date()).toISOString().split('T')[0]; if (picker.querySelector('.date-from')) picker.querySelector('.date-from').max = todayISO; if (picker.querySelector('.date-to')) picker.querySelector('.date-to').max = todayISO;

    // positioning helper
    function adjust(){ const rect = containerEl.getBoundingClientRect(); const pickerWidth = picker.offsetWidth||320; const viewportWidth = window.innerWidth; if (rect.left + pickerWidth > viewportWidth - 8) { picker.style.left = 'auto'; picker.style.right = '0px'; } else { picker.style.left = '0px'; picker.style.right = ''; } const viewportHeight = window.innerHeight; const pickerHeight = picker.offsetHeight || 200; const spaceBelow = viewportHeight - rect.bottom; if (spaceBelow < pickerHeight + 16) { picker.style.top = 'auto'; picker.style.bottom = 'calc(100% + 8px)'; } else { picker.style.top = 'calc(100% + 8px)'; picker.style.bottom = ''; } }
    window.addEventListener('resize', () => { if (picker.classList.contains('open')) adjust(); }); document.addEventListener('scroll', () => { if (picker.classList.contains('open')) adjust(); }, true);

    // toggle
    containerEl.addEventListener('click', (e) => { if (e.target.closest('.date-range-picker')) return; e.stopPropagation(); picker.classList.toggle('open'); if (picker.classList.contains('open')) setTimeout(() => adjust(), 10); });

    return { picker, onApply, onClear };
  }

  // Expose
  window.UIUtils = {
    debounce,
    downloadCSV,
    initSelectorDropdown,
    createFilterMenu,
    createDateRangePicker,
  };
})();
