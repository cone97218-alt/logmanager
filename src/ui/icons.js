// Curated Font Awesome 6 Free icon registry — ZERO native emojis anywhere
LM.icons = (() => {
  const MAP = {
    // Primary toolbar actions
    newChat: 'fa-solid fa-feather-pointed',
    import: 'fa-solid fa-file-arrow-up',
    backups: 'fa-solid fa-clock-rotate-left',
    batch: 'fa-solid fa-list-check',
    themes: 'fa-solid fa-swatchbook',
    patches: 'fa-solid fa-puzzle-piece',
    refresh: 'fa-solid fa-arrows-rotate',
    hotReload: 'fa-solid fa-bolt',
    close: 'fa-solid fa-xmark',

    // Search & filter
    search: 'fa-solid fa-magnifying-glass',
    deepSearch: 'fa-solid fa-book-open-reader',
    clear: 'fa-solid fa-circle-xmark',
    filterAll: 'fa-solid fa-layer-group',
    filterPinned: 'fa-solid fa-thumbtack',
    filterLong: 'fa-solid fa-scroll',

    // Sort modes
    sortRecent: 'fa-solid fa-arrow-down-wide-short',
    sortMessages: 'fa-solid fa-arrow-down-9-1',
    sortSize: 'fa-solid fa-database',
    sortName: 'fa-solid fa-arrow-down-a-z',

    // Layout modes
    viewList: 'fa-solid fa-bars-staggered',
    viewGrid: 'fa-solid fa-table-cells-large',
    viewSplit: 'fa-solid fa-table-columns',

    // Card metadata
    messages: 'fa-regular fa-comment-dots',
    fileSize: 'fa-regular fa-hard-drive',
    calendar: 'fa-regular fa-calendar',
    activeDot: 'fa-solid fa-circle-dot',
    group: 'fa-solid fa-users',
    character: 'fa-solid fa-compass',

    // Card hover actions
    peek: 'fa-regular fa-eye',
    pin: 'fa-solid fa-thumbtack',
    rename: 'fa-solid fa-pen-nib',
    exportJsonl: 'fa-solid fa-file-code',
    exportTxt: 'fa-regular fa-file-lines',
    delete: 'fa-regular fa-trash-can',
    openArrow: 'fa-solid fa-arrow-up-right-from-square',
    chevronRight: 'fa-solid fa-chevron-right',

    // Confirm / inline edit / batch
    check: 'fa-solid fa-check',
    selectAll: 'fa-solid fa-check-double',
    uploadCloud: 'fa-solid fa-cloud-arrow-up',
    plus: 'fa-solid fa-plus',
    code: 'fa-solid fa-code',
    link: 'fa-solid fa-link',
    sparkles: 'fa-solid fa-wand-magic-sparkles',
    empty: 'fa-regular fa-folder-open',
  };

  function render(name, extraClass = '') {
    const cls = MAP[name] || 'fa-solid fa-circle';
    const full = extraClass ? `${cls} ${extraClass}` : cls;
    return `<i class="${full}" aria-hidden="true"></i>`;
  }

  return { MAP, render };
})();
