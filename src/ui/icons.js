// Curated Font Awesome 6 Free icon registry — sleek fa-regular outlines & refined geometric solids, ZERO emojis
LM.icons = (() => {
  const MAP = {
    // Primary toolbar actions
    newChat: 'fa-solid fa-plus',
    import: 'fa-solid fa-arrow-up-from-bracket',
    backups: 'fa-solid fa-clock-rotate-left',
    batch: 'fa-regular fa-square-check',
    themes: 'fa-regular fa-gem',
    patches: 'fa-solid fa-sliders',
    refresh: 'fa-solid fa-rotate',
    hotReload: 'fa-solid fa-bolt',
    close: 'fa-solid fa-xmark',
    more: 'fa-solid fa-ellipsis',
    switchChar: 'fa-regular fa-address-card',

    // Search & filter
    search: 'fa-solid fa-magnifying-glass',
    deepSearch: 'fa-solid fa-book-open-reader',
    warn: 'fa-solid fa-triangle-exclamation',
    clear: 'fa-regular fa-circle-xmark',
    filterAll: 'fa-regular fa-compass',
    filterPinned: 'fa-regular fa-bookmark',
    filterLong: 'fa-regular fa-file-lines',
    statsPulse: 'fa-regular fa-clock',

    // Sort modes
    sortRecent: 'fa-solid fa-arrow-down-wide-short',
    sortMessages: 'fa-solid fa-arrow-down-9-1',
    sortSize: 'fa-regular fa-hard-drive',
    sortName: 'fa-solid fa-arrow-down-a-z',

    // Layout modes
    viewList: 'fa-solid fa-bars-staggered',
    viewGrid: 'fa-solid fa-table-cells-large',
    viewSplit: 'fa-solid fa-table-columns',

    // Card metadata
    messages: 'fa-regular fa-comment',
    fileSize: 'fa-regular fa-hard-drive',
    calendar: 'fa-regular fa-clock',
    activeDot: 'fa-solid fa-circle-dot',
    group: 'fa-solid fa-users',
    character: 'fa-regular fa-compass',
    verified: 'fa-solid fa-certificate',

    // Card actions & bottom sheet
    peek: 'fa-regular fa-eye',
    pin: 'fa-solid fa-thumbtack',
    bookmark: 'fa-regular fa-bookmark',
    bookmarkSolid: 'fa-solid fa-bookmark',
    rename: 'fa-solid fa-pen-nib',
    cover: 'fa-regular fa-image',
    exportJsonl: 'fa-regular fa-file-code',
    exportTxt: 'fa-regular fa-file-lines',
    restore: 'fa-solid fa-rotate-left',
    delete: 'fa-regular fa-trash-can',
    openArrow: 'fa-solid fa-arrow-up-right-from-square',
    chevronRight: 'fa-solid fa-chevron-right',

    // Confirm / inline edit / batch / studio
    check: 'fa-solid fa-check',
    selectAll: 'fa-solid fa-check-double',
    uploadCloud: 'fa-solid fa-cloud-arrow-up',
    plus: 'fa-solid fa-plus',
    sparkles: 'fa-solid fa-wand-magic-sparkles',
    luxMode: 'fa-regular fa-moon',
    insMode: 'fa-solid fa-wand-magic-sparkles',
    modeAuto: 'fa-solid fa-circle-half-stroke',
    modeLight: 'fa-solid fa-sun',
    modeDark: 'fa-solid fa-moon',
    empty: 'fa-regular fa-folder-open',
  };

  function render(name, extraClass = '') {
    const cls = MAP[name] || 'fa-regular fa-circle';
    const full = extraClass ? `fa-fw ${cls} ${extraClass}` : `fa-fw ${cls}`;
    return `<i class="${full}" aria-hidden="true"></i>`;
  }

  return { MAP, render };
})();
