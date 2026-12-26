// TRILORA for Samsung Smart TV 2013 (Orsay / F-series).
// ES5 JavaScript only. All navigation uses the Samsung remote control.
// The initial layout follows the supplied Trilulilu Samsung TV photographs:
// silver rounded frame, dark navy panel, cyan tabs, bright green focus borders,
// colourful logo on the left and a traditional left category list.
// Photo 2/4: music list with a left category column and right-aligned views.
// Photo 3/4: search left panel (box, type tabs, pink CAUTA button) with a
//            thumbnail result grid and a black info box on the focused tile.

var Main = (function () {
  var cfg = window.TRILORA_CONFIG;

  // ------------------------------------------------------------ TV modules
  var widgetAPI = null;
  var pluginAPI = null;
  var tvKey = null;
  try { if (window.Common && window.Common.API && window.Common.API.Widget) { widgetAPI = new Common.API.Widget(); } } catch (e1) {}
  try { if (window.Common && window.Common.API && window.Common.API.Plugin) { pluginAPI = new Common.API.Plugin(); } } catch (e2) {}
  try { if (window.Common && window.Common.API && window.Common.API.TVKeyValue) { tvKey = new Common.API.TVKeyValue(); } } catch (e3) {}

  // -------------------------------------------------------- Remote key map
  // Samsung 2013 key codes (Common.API.TVKeyValue) plus standard browser key
  // codes so the same code works in a desktop browser for quick testing.
  var KEY_ACTIONS = {
    left:   [4, 37],
    right:  [5, 39],
    up:     [29460, 38],
    down:   [29461, 40],
    enter:  [29443, 13],
    'return': [88, 461, 8, 27],
    exit:   [45],
    play:   [415],
    pause:  [19, 10252],
    stop:   [413],
    ff:     [417],
    rw:     [412]
  };
  var KEYMAP = {};
  (function buildKeymap() {
    var actions = ['left', 'right', 'up', 'down', 'enter', 'return', 'exit', 'play', 'pause', 'stop', 'ff', 'rw'];
    var tvNames = {
      left: 'KEY_LEFT', right: 'KEY_RIGHT', up: 'KEY_UP', down: 'KEY_DOWN', enter: 'KEY_ENTER',
      'return': 'KEY_RETURN', exit: 'KEY_EXIT', play: 'KEY_PLAY', pause: 'KEY_PAUSE',
      stop: 'KEY_STOP', ff: 'KEY_FF', rw: 'KEY_RW'
    };
    for (var i = 0; i < actions.length; i++) {
      var name = actions[i];
      if (tvKey && tvKey[tvNames[name]] !== undefined) { KEYMAP[tvKey[tvNames[name]]] = name; }
      var codes = KEY_ACTIONS[name];
      for (var j = 0; j < codes.length; j++) { KEYMAP[codes[j]] = name; }
    }
    // Some 2013 models report the old RW name KEY_REW instead of KEY_RW.
    if (tvKey && tvKey.KEY_REW !== undefined) { KEYMAP[tvKey.KEY_REW] = 'rw'; }
  })();

  // --------------------------------------------------------------- Content
  var TABS = [
    { id: 'video', label: 'Video' },
    { id: 'music', label: 'Muzic\u0103' },
    { id: 'images', label: 'Imagini' },
    { id: 'search', label: 'Caut\u0103' }
  ];

  var SECTIONS = {
    video: {
      title: 'Video',
      side: [
        { label: 'Cele mai tari', kind: 'hot' },
        { label: 'Cele mai recente', kind: 'recent' },
        { label: 'Categorii', kind: 'cats' },
        { label: 'Toate videoclipurile', kind: 'all' },
        { label: 'Amuzante', kind: 'cat', cat: 'funny', q: 'amuzant' },
        { label: 'Animale', kind: 'cat', cat: 'animals', q: 'animale' },
        { label: 'Sport', kind: 'cat', cat: 'sports', q: 'sport' },
        { label: 'C\u0103l\u0103torii', kind: 'cat', cat: 'travel', q: 'calator' },
        { label: 'Ora\u0219', kind: 'cat', cat: 'city', q: 'oras' },
        { label: 'M\u00e2ncare', kind: 'cat', cat: 'food', q: 'mancare' },
        { label: 'Dans', kind: 'cat', cat: 'dance', q: 'dans' },
        { label: 'Folk', kind: 'cat', cat: 'folk', q: 'folk' },
        { label: 'Rock', kind: 'cat', cat: 'rock', q: 'rock' },
        { label: 'Pop', kind: 'cat', cat: 'pop', q: 'pop' },
        { label: 'Natur\u0103', kind: 'cat', cat: 'nature', q: 'natur' },
        { label: 'Toamn\u0103', kind: 'cat', cat: 'autumn', q: 'toamna' },
        { label: 'Retro', kind: 'cat', cat: 'retro', q: 'retro' },
        { label: 'Cultur\u0103', kind: 'cat', cat: 'culture', q: 'cultur' },
        { label: 'Muzic\u0103', kind: 'cat', cat: 'music', q: 'muzic' }
      ]
    },
    music: {
      title: 'Muzic\u0103',
      side: [
        { label: 'Cele mai tari', kind: 'hot' },
        { label: 'Cele mai recente', kind: 'recent' },
        { label: 'Categorii', kind: 'cats' },
        { label: 'Toate melodiile', kind: 'all' },
        { label: 'Acustic', kind: 'cat', q: 'acustic' },
        { label: 'Ambientale', kind: 'cat', q: 'ambiental' },
        { label: 'Animale', kind: 'cat', cat: 'animals', q: 'animale' },
        { label: 'Animele', kind: 'cat', q: 'animatie' },
        { label: 'Auto-Moto', kind: 'cat', cat: 'sports', q: 'auto' },
        { label: 'Blues', kind: 'cat', cat: 'blues', q: 'blues' },
        { label: 'C\u0103l\u0103torii', kind: 'cat', cat: 'travel', q: 'calator' },
        { label: 'Clasic\u0103', kind: 'cat', cat: 'classical', q: 'clasic' },
        { label: 'Colinde', kind: 'cat', cat: 'colinde', q: 'colind' },
        { label: 'Cultur\u0103 & Educa\u021bie', kind: 'cat', cat: 'culture', q: 'cultur' },
        { label: 'Dance', kind: 'cat', cat: 'dance', q: 'dans' },
        { label: 'Folk', kind: 'cat', cat: 'folk', q: 'folk' },
        { label: 'Hip-Hop', kind: 'cat', cat: 'hiphop', q: 'hip' },
        { label: 'Jazz', kind: 'cat', cat: 'jazz', q: 'jazz' },
        { label: 'Manele', kind: 'cat', cat: 'manele', q: 'manele' },
        { label: 'Pop', kind: 'cat', cat: 'pop', q: 'pop' },
        { label: 'Rock', kind: 'cat', cat: 'rock', q: 'rock' },
        { label: 'Soundtrack', kind: 'cat', cat: 'soundtrack', q: 'soundtrack' }
      ]
    },
    images: {
      title: 'Imagini',
      side: [
        { label: 'Populare', kind: 'hot' },
        { label: 'Recente', kind: 'recent' },
        { label: 'Categorii', kind: 'cats' },
        { label: 'Toate imaginile', kind: 'all' },
        { label: 'Natur\u0103', kind: 'cat', cat: 'nature', q: 'natur' },
        { label: 'Ora\u0219', kind: 'cat', cat: 'city', q: 'oras' },
        { label: 'C\u0103l\u0103torii', kind: 'cat', cat: 'travel', q: 'calator' },
        { label: 'M\u00e2ncare', kind: 'cat', cat: 'food', q: 'mancare' },
        { label: 'Toamn\u0103', kind: 'cat', cat: 'autumn', q: 'toamna' },
        { label: 'Animale', kind: 'cat', cat: 'animals', q: 'animale' },
        { label: 'Retro', kind: 'cat', cat: 'retro', q: 'retro' }
      ]
    }
  };

  var SEARCH_TYPES = [
    { id: 'video', label: 'Video' },
    { id: 'music', label: 'Muzic\u0103' },
    { id: 'images', label: 'Imagini' },
    { id: 'users', label: 'Utilizatori' }
  ];

  var KB_ROWS = [
    ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'],
    ['I', 'J', 'K', 'L', 'M', 'N', 'O', 'P'],
    ['Q', 'R', 'S', 'T', 'U', 'V', 'W', 'X'],
    ['Y', 'Z', '0', '1', '2', '3', '4', '5'],
    ['6', '7', '8', '9', '\u0103', '\u00e2', '\u00ee', '\u0219'],
    ['\u021b', '-', '_', '.', '!', '?', '*', '/'],
    [
      { k: 'OK', label: 'CAUT\u0102' },
      { k: 'SPACE', label: 'SPA\u021aIU' },
      { k: 'DEL', label: '\u0218TERGE' },
      { k: 'CLR', label: 'GOL' },
      { k: 'CANCEL', label: 'RENUN\u021a\u0102' }
    ]
  ];

  // --------------------------------------------------------------- State
  var DATA = { media: [], users: [] };
  var S = {
    status: 'loading',
    error: '',
    tab: 'video',
    lastTab: 'video',
    tabFocus: 0,
    zone: 'side',            // tabs | side | main
    sideIndex: { video: 0, music: 0, images: 0 },
    sideStart: { video: 0, music: 0, images: 0 },
    focus: 0,                // item index in the main area
    searchSide: 0,           // 0 input, 1..4 type, 5 CAUTA button
    view: 'grid',            // grid | list | cats | viewer | search
    viewerList: [],
    viewerIndex: 0,
    searchType: 'video',
    searchQuery: '',
    searchResults: [],
    kb: { open: false, row: 0, col: 0, text: '' }
  };

  var SIDE_VISIBLE = 11;
  var GRID_COLS = 4;
  var GRID_PER_PAGE = 12;
  var LIST_PER_PAGE = 10;
  var CAT_COLS = 5;
  var SEARCH_COLS = 4;
  var SEARCH_PER_PAGE = 12;

  // ------------------------------------------------------------- Helpers
  function $(id) { return document.getElementById(id); }

  function esc(value) {
    return String(value === null || value === undefined ? '' : value)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function fold(value) {
    var map = { '\u0103': 'a', '\u00e2': 'a', '\u00ee': 'i', '\u0219': 's', '\u021b': 't', '\u015f': 's', '\u0163': 't' };
    return String(value || '').toLowerCase().replace(/[\u0103\u00e2\u00ee\u0219\u021b\u015f\u0163]/g, function (c) { return map[c] || c; });
  }

  function byClass(root, cls) {
    if (!root) { return []; }
    if (root.getElementsByClassName) { return root.getElementsByClassName(cls); }
    return root.querySelectorAll('.' + cls);
  }

  function setFocusClass(containerId, cssClass, attr, value) {
    var nodes = byClass($(containerId), cssClass);
    for (var i = 0; i < nodes.length; i++) {
      var on = value !== null && value !== '' && String(nodes[i].getAttribute(attr)) === String(value);
      var has = (' ' + nodes[i].className + ' ').indexOf(' focus ') >= 0;
      if (on && !has) { nodes[i].className = nodes[i].className + ' focus'; }
      else if (!on && has) { nodes[i].className = nodes[i].className.replace(/\s*\bfocus\b/g, ''); }
    }
  }

  function fmtNum(n) {
    var s = String(Math.max(0, Math.floor(Number(n) || 0)));
    var out = '';
    while (s.length > 3) { out = '.' + s.slice(-3) + out; s = s.slice(0, -3); }
    return s + out;
  }

  function fmtDur(sec) {
    sec = Math.max(0, Math.floor(Number(sec) || 0));
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  function timeOf(item) {
    var t = Date.parse(item.createdAt || '');
    return isNaN(t) ? 0 : t;
  }

  function byViews(a, b) {
    if (b.views !== a.views) { return b.views - a.views; }
    if (b.likes !== a.likes) { return b.likes - a.likes; }
    return timeOf(b) - timeOf(a);
  }

  function byDate(a, b) { return timeOf(b) - timeOf(a); }

  function thumbOf(item) {
    if (item.type === 'image') { return item.thumb || item.url || 'images/placeholder.png'; }
    return item.thumb || 'images/placeholder.png';
  }

  function tabIndex(id) {
    for (var i = 0; i < TABS.length; i++) { if (TABS[i].id === id) { return i; } }
    return 0;
  }

  // ------------------------------------------------------- Data filtering
  function matchesCategory(item, entry) {
    if (entry.cat && item.category === entry.cat) { return true; }
    var q = fold(entry.q || entry.label);
    if (!q) { return false; }
    var hay = fold((item.title || '') + ' ' + (item.description || '') + ' ' +
      (item.tags ? item.tags.join(' ') : '') + ' ' + (item.category || ''));
    return hay.indexOf(q) >= 0;
  }

  function buildList(tab, entry) {
    var type = tab === 'images' ? 'image' : tab;
    var out = [];
    for (var i = 0; i < DATA.media.length; i++) {
      var m = DATA.media[i];
      if (m.type !== type) { continue; }
      if (entry.kind === 'cat' && !matchesCategory(m, entry)) { continue; }
      out.push(m);
    }
    out.sort(entry.kind === 'hot' ? byViews : byDate);
    return out;
  }

  function currentSideEntry() {
    var sec = SECTIONS[S.tab];
    if (!sec) { return null; }
    return sec.side[S.sideIndex[S.tab]] || sec.side[0];
  }

  function currentItems() {
    var entry = currentSideEntry();
    if (!entry) { return []; }
    return buildList(S.tab, entry);
  }

  function categoryEntries(tab) {
    var sec = SECTIONS[tab];
    var out = [];
    if (!sec) { return out; }
    for (var i = 0; i < sec.side.length; i++) {
      if (sec.side[i].kind === 'cat') { out.push({ index: i, entry: sec.side[i] }); }
    }
    return out;
  }

  function viewForTab(tab) {
    if (tab === 'search') { return 'search'; }
    var entry = currentSideEntry();
    if (entry && entry.kind === 'cats') { return 'cats'; }
    return tab === 'music' ? 'list' : 'grid';
  }

  // ---------------------------------------------------------------- Tabs
  function renderTabs() {
    var html = '';
    for (var i = 0; i < TABS.length; i++) {
      var cls = 'tab';
      if (TABS[i].id === S.tab) { cls += ' active'; }
      if (S.zone === 'tabs' && i === S.tabFocus) { cls += ' focus'; }
      html += '<div class="' + cls + '" data-tab="' + TABS[i].id + '">' + TABS[i].label + '<span class="tab-arrow"></span></div>';
    }
    $('tabs').innerHTML = html;
  }

  function syncTabs() {
    var nodes = byClass($('tabs'), 'tab');
    for (var i = 0; i < nodes.length; i++) {
      var id = nodes[i].getAttribute('data-tab');
      var cls = 'tab';
      if (id === S.tab) { cls += ' active'; }
      if (S.zone === 'tabs' && i === S.tabFocus) { cls += ' focus'; }
      nodes[i].className = cls;
    }
  }

  // -------------------------------------------------------------- Sidebar
  function ensureSideVisible() {
    var idx = S.sideIndex[S.tab];
    var start = S.sideStart[S.tab];
    var total = SECTIONS[S.tab].side.length;
    if (idx < start) { start = idx; }
    if (idx > start + SIDE_VISIBLE - 1) { start = idx - SIDE_VISIBLE + 1; }
    if (start > total - SIDE_VISIBLE) { start = total - SIDE_VISIBLE; }
    if (start < 0) { start = 0; }
    S.sideStart[S.tab] = start;
  }

  function renderSearchSide() {
    var side = $('side');
    side.className = 'search-side';
    $('main').style.left = '322px';
    var val = S.kb.open ? S.kb.text : S.searchQuery;
    var html = '<div class="s-label">Caut\u0103</div>';
    html += '<div id="s-input" class="s-input" data-sf="0">' +
      (val ? esc(val) : '<span class="s-hint">scrie un cuv\u00e2nt</span>') +
      (S.kb.open ? '<span class="s-caret">|</span>' : '') + '</div>';
    for (var i = 0; i < SEARCH_TYPES.length; i++) {
      var cls = 's-type' + (S.searchType === SEARCH_TYPES[i].id ? ' active' : '');
      html += '<div class="' + cls + '" data-sf="' + (i + 1) + '">' + SEARCH_TYPES[i].label + '</div>';
    }
    html += '<div id="s-go" class="s-go" data-sf="' + (SEARCH_TYPES.length + 1) + '">CAUT\u0102</div>';
    side.innerHTML = html;
  }

  function syncSearchSide() {
    var side = $('side');
    if (!side) { return; }
    var input = $('s-input');
    if (input) {
      input.className = 's-input' + (S.zone === 'side' && S.searchSide === 0 ? ' focus' : '');
    }
    var types = byClass(side, 's-type');
    for (var i = 0; i < types.length; i++) {
      var cls = 's-type';
      if (SEARCH_TYPES[i] && SEARCH_TYPES[i].id === S.searchType) { cls += ' active'; }
      if (S.zone === 'side' && S.searchSide === i + 1) { cls += ' focus'; }
      types[i].className = cls;
    }
    var go = $('s-go');
    if (go) {
      go.className = 's-go' + (S.zone === 'side' && S.searchSide === SEARCH_TYPES.length + 1 ? ' focus' : '');
    }
  }

  function renderSide() {
    var side = $('side');
    if (S.tab === 'search') { renderSearchSide(); return; }
    var sec = SECTIONS[S.tab];
    if (!sec) {
      side.className = 'hidden';
      $('main').style.left = '0px';
      return;
    }
    side.className = '';
    $('main').style.left = '322px';
    ensureSideVisible();
    var start = S.sideStart[S.tab];
    var end = Math.min(sec.side.length, start + SIDE_VISIBLE);
    var html = '';
    if (start > 0) { html += '<div class="side-up">&#9650;</div>'; }
    for (var i = start; i < end; i++) {
      html += '<div class="side-item" data-side="' + i + '">' + esc(sec.side[i].label) + '</div>';
    }
    $('side').innerHTML = html;
    if (end < sec.side.length) {
      $('side').innerHTML += '<div class="side-down">&#9660;</div>';
    }
  }

  // ------------------------------------------------------------ Head / hint
  function headHtml(title, sub) {
    return '<div class="main-head">' + esc(title) + (sub ? '<small>' + esc(sub) + '</small>' : '') + '</div>';
  }

  function emptyHtml(text, sub) {
    return '<div class="empty">' + esc(text) + (sub ? '<span class="empty-sub">' + esc(sub) + '</span>' : '') + '</div>';
  }

  function setFooter(hint, info) {
    $('hint').innerHTML = hint || '';
    $('pageinfo').innerHTML = info || '';
  }

  // ----------------------------------------------------------- Grid (video /
  // images)
  function tileHtml(item, absIndex, playable) {
    var html = '<div class="tile" data-focus="' + absIndex + '">';
    html += '<div class="tile-inner"><img src="' + esc(thumbOf(item)) + '" alt=""></div>';
    if (playable) { html += '<div class="badge-play">&#9654;</div>'; }
    html += '<div class="cap"><div class="cap-title">' + esc(item.title) + '</div>' +
      '<div class="cap-meta">' + esc(item.author ? item.author.name : 'TRILORA') + ' &#183; ' +
      fmtNum(item.views) + ' vizualiz\u0103ri</div></div>';
    return html + '</div>';
  }

  function renderGrid() {
    var sec = SECTIONS[S.tab];
    var entry = currentSideEntry();
    var list = buildList(S.tab, entry);
    var main = $('main');
    var title = sec.title + ' \u2014 ' + entry.label;
    if (!list.length) {
      main.innerHTML = headHtml(title, '0 rezultate') +
        emptyHtml('Niciun rezultat \u00een aceast\u0103 categorie.', 'Alege alt\u0103 categorie din lista din st\u00e2nga.');
      setFooter('Alege o alt\u0103 categorie cu \u25B2 \u25BC. RETURN revine.', 'Pagina 0/0');
      return;
    }
    if (S.focus >= list.length) { S.focus = list.length - 1; }
    if (S.focus < 0) { S.focus = 0; }
    var page = Math.floor(S.focus / GRID_PER_PAGE);
    var pages = Math.ceil(list.length / GRID_PER_PAGE);
    var start = page * GRID_PER_PAGE;
    var html = headHtml(title, list.length + ' rezultate');
    html += '<div id="grid">';
    for (var i = start; i < Math.min(start + GRID_PER_PAGE, list.length); i++) {
      var pos = i - start;
      var col = pos % GRID_COLS;
      var row = Math.floor(pos / GRID_COLS);
      html += tileHtml(list[i], i, S.tab === 'video').replace('class="tile"',
        'class="tile" style="left:' + (16 + col * 340) + 'px;top:' + (8 + row * 216) + 'px"');
    }
    html += '</div>';
    main.innerHTML = html;
    setFocusClass('grid', 'tile', 'data-focus', S.zone === 'main' ? S.focus : '');
    setFooter('ENTER deschide. \u25C0 din prima coloan\u0103 trece \u00een lista din st\u00E2nga.', 'Pagina ' + (page + 1) + '/' + pages + '  &#183;  ' + fmtNum(list.length) + ' rezultate');
  }

  // ------------------------------------------------------ List (music etc.)
  // Photo 2/4: title on the left, views number over "vizualizari" on the right.
  function rowHtml(item, absIndex) {
    var html = '<div class="row" data-focus="' + absIndex + '">';
    html += '<span class="row-title">' + esc(item.title) + '</span>';
    html += '<span class="row-views"><span class="rv-num">' + fmtNum(item.views) + '</span>' +
      '<span class="rv-lbl">vizualiz\u0103ri</span></span>';
    return html + '</div>';
  }

  function renderList() {
    var sec = SECTIONS[S.tab];
    var entry = currentSideEntry();
    var list = buildList(S.tab, entry);
    var main = $('main');
    var title = sec.title + ' \u2014 ' + entry.label;
    if (!list.length) {
      main.innerHTML = headHtml(title, '0 rezultate') +
        emptyHtml('Nicio melodie \u00een aceast\u0103 categorie.', 'Alege alt\u0103 categorie din lista din st\u00E2nga.');
      setFooter('Alege o alt\u0103 categorie cu \u25B2 \u25BC. RETURN revine.', 'Pagina 0/0');
      return;
    }
    if (S.focus >= list.length) { S.focus = list.length - 1; }
    if (S.focus < 0) { S.focus = 0; }
    var page = Math.floor(S.focus / LIST_PER_PAGE);
    var pages = Math.ceil(list.length / LIST_PER_PAGE);
    var start = page * LIST_PER_PAGE;
    var html = headHtml(title, list.length + ' melodii');
    html += '<div id="list">';
    for (var i = start; i < Math.min(start + LIST_PER_PAGE, list.length); i++) {
      html += rowHtml(list[i], i);
    }
    html += '</div>';
    main.innerHTML = html;
    setFocusClass('list', 'row', 'data-focus', S.zone === 'main' ? S.focus : '');
    setFooter('ENTER red\u0103 melodia. RETURN revine.', 'Pagina ' + (page + 1) + '/' + pages + '  &#183;  ' + fmtNum(list.length) + ' melodii');
  }

  // ------------------------------------------------- Category buttons view
  function renderCats() {
    var cats = categoryEntries(S.tab);
    var main = $('main');
    var title = SECTIONS[S.tab].title + ' \u2014 Categorii';
    var html = headHtml(title, cats.length + ' categorii');
    html += '<div id="cats">';
    for (var i = 0; i < cats.length; i++) {
      html += '<div class="cat-btn" data-focus="' + i + '">' + esc(cats[i].entry.label) + '</div>';
    }
    html += '</div>';
    main.innerHTML = html;
    if (S.focus >= cats.length) { S.focus = cats.length - 1; }
    if (S.focus < 0) { S.focus = 0; }
    setFocusClass('cats', 'cat-btn', 'data-focus', S.zone === 'main' ? S.focus : '');
    setFooter('Alege o categorie cu ENTER. RETURN revine \u00een list\u0103.', 'Categorii');
  }

  // ------------------------------------------------------- Image viewer
  function renderViewer() {
    var main = $('main');
    var list = S.viewerList;
    if (!list.length) { S.view = viewForTab(S.tab); renderMain(); return; }
    if (S.viewerIndex < 0) { S.viewerIndex = list.length - 1; }
    if (S.viewerIndex >= list.length) { S.viewerIndex = 0; }
    var item = list[S.viewerIndex];
    var title = S.tab === 'search' ? 'Imagini' : SECTIONS[S.tab].title;
    var html = '<div id="viewer">';
    html += '<div id="viewer-title">' + esc(title) + ' ' + esc(item.title) + ' ' + (S.viewerIndex + 1) + '/' + list.length + '</div>';
    html += '<div id="viewer-stage">';
    html += '<img src="' + esc(thumbOf(item)) + '" alt="">';
    html += '<div class="viewer-arrow up"></div><div class="viewer-arrow down"></div>';
    html += '</div>';
    html += '<div id="viewer-thumbs">';
    var start = Math.floor(S.viewerIndex / 4) * 4;
    for (var i = start; i < Math.min(start + 4, list.length); i++) {
      html += '<div class="vthumb" data-focus="' + i + '"><img src="' + esc(thumbOf(list[i])) + '" alt="">' +
        '<span class="vthumb-no">' + (i + 1) + '</span></div>';
    }
    html += '</div>';
    html += '<div id="viewer-caption">' + esc(item.author ? item.author.name : 'TRILORA') + '  &#183;  ' +
      fmtNum(item.views) + ' vizualiz\u0103ri  &#183;  ' + esc(item.category || '') + '</div>';
    html += '</div>';
    main.innerHTML = html;
    setFocusClass('viewer-thumbs', 'vthumb', 'data-focus', S.viewerIndex);
    setFooter('\u25C0 \u25B2 imaginea anterioar\u0103  &#183;  \u25B6 \u25BC imaginea urm\u0103toare  &#183;  RETURN \u00eenapoi.', (S.viewerIndex + 1) + ' / ' + list.length);
  }

  function openViewer(list, index) {
    if (!list.length) { return; }
    S.viewerList = list;
    S.viewerIndex = index;
    S.view = 'viewer';
    S.zone = 'main';
    renderAll();
  }

  function closeViewer() {
    S.view = S.tab === 'search' ? 'search' : viewForTab(S.tab);
    S.zone = 'main';
    renderAll();
  }

  // --------------------------------------------------------------- Search
  function computeSearch() {
    var q = fold(S.searchQuery);
    var out = [];
    if (!q) { return out; }
    var i;
    if (S.searchType === 'users') {
      for (i = 0; i < DATA.users.length; i++) {
        var u = DATA.users[i];
        var uhay = fold((u.name || '') + ' ' + (u.username || '') + ' ' + (u.location || ''));
        if (uhay.indexOf(q) >= 0) { out.push({ kind: 'user', user: u }); }
      }
      return out;
    }
    var type = S.searchType === 'images' ? 'image' : S.searchType;
    for (i = 0; i < DATA.media.length; i++) {
      var m = DATA.media[i];
      if (m.type !== type) { continue; }
      var hay = fold((m.title || '') + ' ' + (m.description || '') + ' ' + (m.category || '') + ' ' +
        (m.tags ? m.tags.join(' ') : '') + ' ' + (m.author ? m.author.name + ' ' + m.author.username : ''));
      if (hay.indexOf(q) >= 0) { out.push({ kind: 'item', item: m }); }
    }
    return out;
  }

  function renderKeyboard() {
    var html = '<div id="keyboard">';
    for (var r = 0; r < KB_ROWS.length; r++) {
      html += '<div class="kb-row">';
      for (var c = 0; c < KB_ROWS[r].length; c++) {
        var key = KB_ROWS[r][c];
        var label = typeof key === 'string' ? key : key.label;
        var cls = 'kb-key' + (typeof key === 'string' ? '' : ' kb-wide');
        if (S.kb.row === r && S.kb.col === c) { cls += ' focus'; }
        html += '<div class="' + cls + '">' + esc(label === ' ' ? '\u2423' : label) + '</div>';
      }
      html += '</div>';
    }
    return html + '</div>';
  }

  // Photo 3/4: thumbnail results with a black info box on the focused tile.
  function searchTileHtml(item, absIndex) {
    var html = '<div class="tile" data-focus="' + absIndex + '">';
    html += '<div class="tile-inner"><img src="' + esc(thumbOf(item)) + '" alt=""></div>';
    if (item.type !== 'image') { html += '<div class="badge-play">&#9654;</div>'; }
    html += '<div class="cap"><div class="cap-title">' + esc(item.title) + '</div>' +
      '<div class="cap-meta">' + fmtNum(item.views) + ' vizualiz\u0103ri</div></div>';
    return html + '</div>';
  }

  function renderSearch() {
    var main = $('main');

    if (S.kb.open) {
      main.innerHTML = '<div id="search-results" class="kb-mode">' + renderKeyboard() + '</div>';
      setFooter('Alege litera cu s\u0103ge\u021Bile. OK caut\u0103. RENUN\u021A\u0102 revine.', 'Tastatur\u0103');
      return;
    }

    var results = S.searchResults;
    if (!S.searchQuery) {
      main.innerHTML = '<div id="search-results">' +
        emptyHtml('Scrie un cuv\u00E2nt \u0219i apas\u0103 CAUT\u0102.', 'Caut\u0103 videoclipuri, muzic\u0103, imagini sau utilizatori.') + '</div>';
      setFooter('Scrie \u00een caseta din st\u00E2nga. ENTER deschide tastatura de pe ecran.', '');
      return;
    }
    if (!results.length) {
      main.innerHTML = '<div id="search-results">' +
        emptyHtml('Niciun rezultat pentru \u201E' + S.searchQuery + '\u201D.', '\u00CEncearc\u0103 un cuv\u00E2nt mai scurt sau alt tip de con\u021Binut.') + '</div>';
      setFooter('Schimb\u0103 tipul sau cuv\u00E2ntul \u00een panoul din st\u00E2nga.', '0 rezultate');
      return;
    }

    if (S.focus >= results.length) { S.focus = results.length - 1; }
    if (S.focus < 0) { S.focus = 0; }
    var isUsers = S.searchType === 'users';
    var per = isUsers ? LIST_PER_PAGE : SEARCH_PER_PAGE;
    var page = Math.floor(S.focus / per);
    var pages = Math.ceil(results.length / per);
    var start = page * per;
    var end = Math.min(start + per, results.length);
    var i;

    var html = '<div class="search-head">' + fmtNum(results.length) + ' rezultate pentru \u201E' + esc(S.searchQuery) + '\u201D' +
      (pages > 1 ? '<small>Pagina ' + (page + 1) + '/' + pages + '</small>' : '') + '</div>';

    if (isUsers) {
      html += '<div id="search-results" class="list-mode">';
      for (i = start; i < end; i++) {
        var u = results[i].user;
        html += '<div class="urow" data-focus="' + i + '">' +
          '<span class="u-name">' + esc(u.name || u.username) + '</span>' +
          '<span class="u-user">@' + esc(u.username) + '</span>' +
          '<span class="u-loc">' + esc(u.location || 'Rom\u00E2nia') + '</span>' +
          '<span class="u-views">' + fmtNum(u.followers) + ' urm\u0103ritori  &#183;  ' + fmtNum(u.following) + ' urm\u0103re\u0219te</span>' +
          '</div>';
      }
      html += '</div>';
    } else {
      html += '<div id="search-results" class="grid-mode">';
      for (i = start; i < end; i++) {
        var pos = i - start;
        var col = pos % SEARCH_COLS;
        var row = Math.floor(pos / SEARCH_COLS);
        html += searchTileHtml(results[i].item, i).replace('class="tile"',
          'class="tile" style="left:' + (16 + col * 340) + 'px;top:' + (8 + row * 216) + 'px"');
      }
      html += '</div>';
    }
    main.innerHTML = html;
    setFocusClass('search-results', 'tile', 'data-focus', S.zone === 'main' ? S.focus : '');
    setFocusClass('search-results', 'urow', 'data-focus', S.zone === 'main' ? S.focus : '');
    setFooter('ENTER deschide. \u25C0 din prima coloan\u0103 revine la panoul de c\u0103utare.', 'Pagina ' + (page + 1) + '/' + pages + '  &#183;  ' + fmtNum(results.length) + ' rezultate');
  }

  function setSearchType(id, jumpToResults) {
    S.searchType = id;
    S.searchResults = computeSearch();
    S.focus = 0;
    if (jumpToResults && S.searchResults.length) { S.zone = 'main'; }
    renderAll();
  }

  function runSearch() {
    S.searchQuery = S.searchQuery.replace(/^\s+|\s+$/g, '');
    S.searchResults = computeSearch();
    S.focus = 0;
    if (S.searchResults.length) { S.zone = 'main'; }
    renderAll();
  }

  function openKeyboard() {
    S.kb.open = true;
    S.kb.text = S.searchQuery;
    S.kb.row = 0;
    S.kb.col = 0;
    renderAll();
  }

  function closeKeyboard(apply) {
    S.kb.open = false;
    if (apply) { S.searchQuery = S.kb.text.replace(/^\s+|\s+$/g, ''); }
    S.searchResults = computeSearch();
    S.focus = 0;
    S.zone = 'side';
    S.searchSide = apply ? SEARCH_TYPES.length + 1 : 0;
    renderAll();
  }

  // ------------------------------------------------------ Render everything
  function renderStatus() {
    var node = $('status');
    if (S.status === 'ok') {
      if (node.className.indexOf('hidden') < 0) { node.className = 'hidden'; }
      return;
    }
    node.className = '';
    if (S.status === 'loading') {
      $('status-spinner').className = 'spinner';
      $('status-title').innerHTML = 'TRILORA';
      $('status-text').innerHTML = 'Se \u00EEncarc\u0103 videoclipurile, muzica \u0219i imaginile de pe serverul TRILORA...';
    } else {
      $('status-spinner').className = 'spinner hidden';
      $('status-title').innerHTML = 'Serverul TRILORA nu r\u0103spunde';
      var compatLine = '';
      try {
        if (window.TRILORA_COMPAT && window.TRILORA_COMPAT.text) {
          compatLine = '<br>Televizor: ' + esc(window.TRILORA_COMPAT.text());
        }
      } catch (ec) { compatLine = ''; }
      $('status-text').innerHTML = esc(S.error || 'Eroare necunoscut\u0103.') +
        '<br><br>Adresa gateway-ului: ' + esc(cfg.GATEWAY_URL) + compatLine +
        '<br>Apas\u0103 ENTER pentru a re\u00EEncerca. Apas\u0103 EXIT pentru a ie\u0219i.';
    }
  }

  function renderMain() {
    $('main').style.left = '322px';
    if (S.view === 'viewer') { renderViewer(); return; }
    if (S.tab === 'search') { renderSearch(); return; }
    if (S.view === 'cats') { renderCats(); return; }
    if (S.view === 'list') { renderList(); return; }
    renderGrid();
  }

  function renderAll() {
    renderTabs();
    renderSide();
    if (S.status === 'ok') { renderMain(); syncFocus(); }
    else { $('main').innerHTML = ''; $('hint').innerHTML = ''; $('pageinfo').innerHTML = ''; }
    renderStatus();
  }

  function syncFocus() {
    syncTabs();
    if (S.tab === 'search') {
      syncSearchSide();
      setFocusClass('search-results', 'tile', 'data-focus', S.zone === 'main' ? S.focus : '');
      setFocusClass('search-results', 'urow', 'data-focus', S.zone === 'main' ? S.focus : '');
      return;
    }
    setFocusClass('side', 'side-item', 'data-side', S.zone === 'side' ? S.sideIndex[S.tab] : '');
    var active = S.zone === 'main';
    if (S.view === 'viewer') {
      setFocusClass('viewer-thumbs', 'vthumb', 'data-focus', S.viewerIndex);
    } else if (S.view === 'cats') {
      setFocusClass('cats', 'cat-btn', 'data-focus', active ? S.focus : '');
    } else if (S.view === 'list') {
      setFocusClass('list', 'row', 'data-focus', active ? S.focus : '');
    } else {
      setFocusClass('grid', 'tile', 'data-focus', active ? S.focus : '');
    }
  }

  // ------------------------------------------------------------- Navigation
  function switchTab(id) {
    if (id !== 'search') { S.lastTab = id; }
    S.tab = id;
    S.focus = 0;
    S.searchSide = 0;
    S.zone = 'side';
    S.view = viewForTab(id);
    renderAll();
  }

  function applySideChange() {
    S.focus = 0;
    S.view = viewForTab(S.tab);
    renderAll();
  }

  function activateMain() {
    if (S.status !== 'ok') { return; }
    var list = currentItems();
    if (S.view === 'cats') {
      var cats = categoryEntries(S.tab);
      var chosen = cats[S.focus];
      if (chosen) {
        S.sideIndex[S.tab] = chosen.index;
        S.zone = 'side';
        S.focus = 0;
        S.view = viewForTab(S.tab);
        renderAll();
      }
      return;
    }
    var item = list[S.focus];
    if (!item) { return; }
    if (S.view === 'viewer') { return; }
    if (item.type === 'image') {
      openViewer(list, S.focus);
    } else {
      Player.open(item, function () { S.zone = 'main'; renderAll(); });
    }
  }

  function activateSearch() {
    if (S.zone === 'side') {
      if (S.searchSide === 0) { openKeyboard(); return; }
      if (S.searchSide <= SEARCH_TYPES.length) { setSearchType(SEARCH_TYPES[S.searchSide - 1].id, false); return; }
      runSearch();
      return;
    }
    var res = S.searchResults[S.focus];
    if (!res || res.kind === 'user') { return; }
    var item = res.item;
    if (item.type === 'image') {
      var images = [];
      var idx = 0;
      for (var i = 0; i < S.searchResults.length; i++) {
        if (S.searchResults[i].kind === 'item' && S.searchResults[i].item.type === 'image') {
          if (S.searchResults[i].item.id === item.id) { idx = images.length; }
          images.push(S.searchResults[i].item);
        }
      }
      openViewer(images, idx);
    } else {
      Player.open(item, function () { S.zone = 'main'; renderAll(); });
    }
  }

  function moveMainList(action) {
    var list = currentItems();
    var len = list.length;
    if (!len) { return; }
    var before = S.focus;
    var cols = S.view === 'grid' ? GRID_COLS : 1;
    var per = S.view === 'grid' ? GRID_PER_PAGE : LIST_PER_PAGE;
    if (action === 'left') {
      if (S.focus % cols > 0) { S.focus--; }
      else { S.zone = 'side'; S.focus = before; syncFocus(); setFooter('ENTER alege din list\u0103 sau deschide elementul selectat.', $('pageinfo').innerHTML); return; }
    } else if (action === 'right') {
      if (S.focus < len - 1 && S.focus % cols < cols - 1) { S.focus++; }
    } else if (action === 'up') {
      if (S.focus >= cols) { S.focus -= cols; }
      else { S.zone = 'tabs'; S.tabFocus = tabIndex(S.tab); syncFocus(); return; }
    } else if (action === 'down') {
      if (S.focus + cols < len) { S.focus += cols; }
    } else {
      return;
    }
    if (Math.floor(S.focus / per) !== Math.floor(before / per)) { renderAll(); }
    else { syncFocus(); }
  }

  function moveCats(action) {
    var cats = categoryEntries(S.tab);
    var len = cats.length;
    if (!len) { return; }
    var cols = CAT_COLS;
    if (action === 'left') {
      if (S.focus % cols > 0) { S.focus--; }
      else { S.zone = 'side'; syncFocus(); return; }
    } else if (action === 'right') {
      if (S.focus < len - 1 && S.focus % cols < cols - 1) { S.focus++; }
    } else if (action === 'up') {
      if (S.focus >= cols) { S.focus -= cols; }
      else { S.zone = 'tabs'; S.tabFocus = tabIndex(S.tab); syncFocus(); return; }
    } else if (action === 'down') {
      if (S.focus + cols < len) { S.focus += cols; }
    } else { return; }
    syncFocus();
  }

  function moveViewer(action) {
    var len = S.viewerList.length;
    if (!len) { return; }
    if (action === 'left' || action === 'up') { S.viewerIndex = (S.viewerIndex + len - 1) % len; renderAll(); }
    else if (action === 'right' || action === 'down') { S.viewerIndex = (S.viewerIndex + 1) % len; renderAll(); }
  }

  function moveSearch(action) {
    if (S.kb.open) { moveKb(action); return; }

    if (S.zone === 'side') {
      var maxSide = SEARCH_TYPES.length + 1;
      if (action === 'up') {
        if (S.searchSide > 0) { S.searchSide--; syncFocus(); }
        else { S.zone = 'tabs'; S.tabFocus = tabIndex('search'); syncFocus(); }
      } else if (action === 'down') {
        if (S.searchSide < maxSide) { S.searchSide++; syncFocus(); }
      } else if (action === 'right') {
        if (S.searchResults.length) { S.zone = 'main'; S.focus = 0; syncFocus(); }
      }
      return;
    }

    // zone === 'main'
    var results = S.searchResults;
    var len = results.length;
    if (!len) { return; }
    var cols = S.searchType === 'users' ? 1 : SEARCH_COLS;
    var per = S.searchType === 'users' ? LIST_PER_PAGE : SEARCH_PER_PAGE;
    var before = S.focus;
    if (action === 'left') {
      if (S.focus % cols > 0) { S.focus--; }
      else { S.zone = 'side'; syncFocus(); return; }
    } else if (action === 'right') {
      if (S.focus < len - 1 && S.focus % cols < cols - 1) { S.focus++; }
    } else if (action === 'up') {
      if (S.focus >= cols) { S.focus -= cols; }
      else { S.zone = 'tabs'; S.tabFocus = tabIndex('search'); syncFocus(); return; }
    } else if (action === 'down') {
      if (S.focus + cols < len) { S.focus += cols; }
    } else {
      return;
    }
    if (Math.floor(S.focus / per) !== Math.floor(before / per)) { renderSearch(); syncFocus(); }
    else { syncFocus(); }
  }

  function moveKb(action) {
    var rows = KB_ROWS;
    if (action === 'up') {
      S.kb.row = (S.kb.row + rows.length - 1) % rows.length;
      if (S.kb.col >= rows[S.kb.row].length) { S.kb.col = rows[S.kb.row].length - 1; }
    } else if (action === 'down') {
      S.kb.row = (S.kb.row + 1) % rows.length;
      if (S.kb.col >= rows[S.kb.row].length) { S.kb.col = rows[S.kb.row].length - 1; }
    } else if (action === 'left') {
      var n = rows[S.kb.row].length;
      S.kb.col = (S.kb.col + n - 1) % n;
    } else if (action === 'right') {
      var n2 = rows[S.kb.row].length;
      S.kb.col = (S.kb.col + 1) % n2;
    } else { return; }
    renderAll();
  }

  function pressKbKey() {
    var key = KB_ROWS[S.kb.row][S.kb.col];
    if (typeof key === 'string') {
      if (S.kb.text.length < 40) { S.kb.text += key; }
      renderAll();
      return;
    }
    if (key.k === 'OK') { closeKeyboard(true); }
    else if (key.k === 'CANCEL') { closeKeyboard(false); }
    else if (key.k === 'SPACE') { if (S.kb.text.length < 40) { S.kb.text += ' '; } renderAll(); }
    else if (key.k === 'DEL') { S.kb.text = S.kb.text.slice(0, -1); renderAll(); }
    else if (key.k === 'CLR') { S.kb.text = ''; renderAll(); }
  }

  function moveTabs(action) {
    if (action === 'left') { S.tabFocus = (S.tabFocus + TABS.length - 1) % TABS.length; syncTabs(); }
    else if (action === 'right') { S.tabFocus = (S.tabFocus + 1) % TABS.length; syncTabs(); }
    else if (action === 'down') {
      S.zone = 'side';
      S.searchSide = 0;
      syncFocus();
    }
  }

  function moveSide(action) {
    var sec = SECTIONS[S.tab];
    if (!sec) { return; }
    var idx = S.sideIndex[S.tab];
    if (action === 'up') {
      if (idx > 0) { S.sideIndex[S.tab] = idx - 1; applySideChange(); }
      else { S.zone = 'tabs'; S.tabFocus = tabIndex(S.tab); syncFocus(); }
    } else if (action === 'down') {
      if (idx < sec.side.length - 1) { S.sideIndex[S.tab] = idx + 1; applySideChange(); }
    } else if (action === 'right' || action === 'enter') {
      S.zone = 'main';
      S.focus = 0;
      if (S.view === 'cats' || S.view === 'grid' || S.view === 'list') { S.view = viewForTab(S.tab); }
      renderAll();
    }
  }

  // -------------------------------------------------------- Exit to Smart Hub
  function exitToSmartHub() {
    try { if (widgetAPI && widgetAPI.sendReturnEvent) { widgetAPI.sendReturnEvent(); return; } } catch (e) {}
    try { if (widgetAPI && widgetAPI.sendExitEvent) { widgetAPI.sendExitEvent(); } } catch (e2) {}
  }

  function exitApp() {
    Player.close();
    try { if (widgetAPI && widgetAPI.sendExitEvent) { widgetAPI.sendExitEvent(); return; } } catch (e) {}
    exitToSmartHub();
  }

  function handleReturn() {
    if (S.status === 'error') { exitToSmartHub(); return; }
    if (S.view === 'viewer') { closeViewer(); return; }
    if (S.tab === 'search') {
      if (S.kb.open) { closeKeyboard(false); return; }
      if (S.zone === 'main') {
        S.zone = 'side';
        S.searchSide = S.searchResults.length ? SEARCH_TYPES.length + 1 : 0;
        syncFocus();
        return;
      }
      if (S.zone === 'side') { S.zone = 'tabs'; S.tabFocus = tabIndex('search'); syncFocus(); return; }
      exitToSmartHub();
      return;
    }
    if (S.zone === 'main') {
      S.zone = 'side';
      S.view = viewForTab(S.tab);
      renderAll();
      return;
    }
    if (S.zone === 'side') {
      S.zone = 'tabs';
      S.tabFocus = tabIndex(S.tab);
      syncFocus();
      return;
    }
    exitToSmartHub();
  }

  function handleAction(action) {
    if (!action) { return; }
    if (S.status === 'loading') { return; }

    // Player overlay takes all keys while it is open.
    if (Player.isOpen()) {
      if (Player.handleKey(action)) { return; }
    }

    if (S.status === 'error') {
      if (action === 'enter') { loadState(); }
      else if (action === 'exit') { exitApp(); }
      else if (action === 'return') { handleReturn(); }
      return;
    }

    if (action === 'exit') { exitApp(); return; }
    if (action === 'return') { handleReturn(); return; }
    if (action === 'stop') { return; }
    if (action === 'play' || action === 'pause') {
      // PLAY / PAUSE without an open player: act like ENTER on the focused item.
      if (S.zone === 'main' && S.tab !== 'search' && S.view !== 'viewer') { action = 'enter'; }
      else { return; }
    }
    if (action === 'ff') { action = 'right'; }
    if (action === 'rw') { action = 'left'; }

    if (S.zone === 'tabs') {
      if (action === 'enter') { switchTab(TABS[S.tabFocus].id); return; }
      moveTabs(action);
      return;
    }

    if (S.view === 'viewer') {
      if (action === 'enter') { return; }
      moveViewer(action);
      return;
    }

    if (S.tab === 'search') {
      if (S.kb.open) {
        if (action === 'enter') { pressKbKey(); }
        else { moveKb(action); }
        return;
      }
      if (action === 'enter') { activateSearch(); return; }
      moveSearch(action);
      return;
    }

    if (S.zone === 'side') { moveSide(action); return; }

    // zone === 'main'
    if (action === 'enter') { activateMain(); return; }
    if (S.view === 'cats') { moveCats(action); return; }
    moveMainList(action);
  }

  // ------------------------------------------------------------ Lifecycle
  function loadState() {
    S.status = 'loading';
    S.error = '';
    renderAll();
    Api.state(function (err, data) {
      if (err) {
        S.status = 'error';
        S.error = err.message || 'Eroare necunoscut\u0103.';
        renderAll();
        return;
      }
      DATA.media = data.media || [];
      DATA.users = data.users || [];
      S.status = 'ok';
      S.tab = 'video';
      S.lastTab = 'video';
      S.zone = 'side';
      S.focus = 0;
      S.searchSide = 0;
      S.sideIndex = { video: 0, music: 0, images: 0 };
      S.sideStart = { video: 0, music: 0, images: 0 };
      S.searchType = 'video';
      S.searchQuery = '';
      S.searchResults = [];
      S.kb = { open: false, row: 0, col: 0, text: '' };
      S.view = viewForTab('video');
      renderAll();
    });
  }

  function onLoad() {
    try { if (widgetAPI && widgetAPI.sendReadyEvent) { widgetAPI.sendReadyEvent(); } } catch (e) {}
    try {
      if (pluginAPI && tvKey && tvKey.KEY_TOOLS && pluginAPI.registKey) { pluginAPI.registKey(tvKey.KEY_TOOLS); }
    } catch (e2) {}
    try { var a = $('anchor'); if (a && a.focus) { a.focus(); } } catch (e3) {}
    Player.init();
    renderAll();
    loadState();
  }

  function keyDown(event) {
    var e = event || window.event;
    if (!e) { return true; }
    var code = e.keyCode !== undefined ? e.keyCode : e.which;
    var action = KEYMAP[code];
    if (!action) { return true; }
    try { if (e.preventDefault) { e.preventDefault(); } else { e.returnValue = false; } } catch (err) {}
    try { handleAction(action); } catch (err2) {}
    return false;
  }

  return {
    onLoad: onLoad,
    keyDown: keyDown,
    onDestroy: function () { try { Player.close(); } catch (e) {} },
    onShow: function () { try { var a = $('anchor'); if (a && a.focus) { a.focus(); } } catch (e) {} },
    onHide: function () { try { if (Player.isOpen()) { Player.close(); } } catch (e) {} },
    // Exposed for the browser test harness only.
    _state: function () { return S; },
    _data: function () { return DATA; }
  };
})();

// Samsung Orsay lifecycle hooks.
window.onShow = function () { Main.onShow(); };
window.onHide = function () { Main.onHide(); };
window.onDestroy = function () { Main.onDestroy(); };
