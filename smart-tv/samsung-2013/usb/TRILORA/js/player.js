// TRILORA TV — media player for videos and music.
// Uses the HTML5 <video> element of the 2013 Orsay browser (H.264/AAC MP4 for
// video, MP3/AAC for music). The remote keys are routed here by Main.keyDown.

var Player = (function () {
  var cfg = window.TRILORA_CONFIG;
  var el = null;
  var current = null;
  var onClose = null;
  var hideLoadingTimer = null;

  function $(id) { return document.getElementById(id); }

  function fmt(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    var m = Math.floor(sec / 60);
    var s = sec % 60;
    return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s;
  }

  function show(id, on) {
    var node = $(id);
    if (!node) { return; }
    node.className = on ? node.className.replace(/\s*hidden\b/g, '') : node.className + ' hidden';
    if (on && node.className.indexOf('hidden') >= 0) {
      node.className = node.className.replace(/\s*hidden\b/g, '');
    }
  }

  function showLoading(on) {
    var node = $('player-loading');
    if (!node) { return; }
    if (on) {
      if (node.className.indexOf('hidden') >= 0) { node.className = node.className.replace(/\s*hidden\b/g, ''); }
    } else if (node.className.indexOf('hidden') < 0) {
      node.className = node.className + ' hidden';
    }
  }

  function setState(text) {
    var node = $('player-state');
    if (node) { node.innerHTML = text; }
  }

  function showError(text) {
    var node = $('player-error');
    if (!node) { return; }
    showLoading(false);
    node.innerHTML = text;
    if (node.className.indexOf('hidden') >= 0) { node.className = node.className.replace(/\s*hidden\b/g, ''); }
  }

  function hideError() {
    var node = $('player-error');
    if (node && node.className.indexOf('hidden') < 0) { node.className = node.className + ' hidden'; }
  }

  function describeError() {
    var code = 0;
    try { code = el && el.error ? el.error.code : 0; } catch (e) { code = 0; }
    if (code === 2) {
      return 'Eroare de rețea. Fișierul media nu a putut fi descărcat de pe serverul TRILORA.<br>Verifică internetul televizorului și încearcă din nou.';
    }
    if (code === 3) {
      return 'Fișierul media este deteriorat sau folosește un codec pe care televizorul nu îl poate decoda.<br>Formatele acceptate sunt documentate în docs/PLAYBACK.md.';
    }
    return 'Televizorul nu poate reda acest fișier.<br>Folosește un fișier MP4 (H.264 + AAC) pentru video sau MP3 / AAC pentru muzică.';
  }

  function updateProgress() {
    var dur = 0, cur = 0;
    try { dur = el.duration || 0; cur = el.currentTime || 0; } catch (e) {}
    var pct = dur > 0 ? Math.min(100, (cur / dur) * 100) : 0;
    var fill = $('player-fill');
    var time = $('player-time');
    if (fill) { fill.style.width = pct.toFixed(1) + '%'; }
    if (time) { time.innerHTML = fmt(cur) + ' / ' + fmt(dur); }
  }

  function bind() {
    el = $('tv-media');
    if (!el) { return; }

    el.addEventListener('loadstart', function () { showLoading(true); }, false);
    el.addEventListener('waiting', function () { showLoading(true); }, false);
    el.addEventListener('stalled', function () { showLoading(true); }, false);
    el.addEventListener('canplay', function () { showLoading(false); hideError(); }, false);
    el.addEventListener('playing', function () {
      showLoading(false);
      hideError();
      setState('PLAY');
    }, false);
    el.addEventListener('pause', function () {
      if (current) { setState('PAUZĂ'); }
    }, false);
    el.addEventListener('timeupdate', function () { updateProgress(); }, false);
    el.addEventListener('ended', function () {
      showLoading(false);
      updateProgress();
      setState('TERMINAT');
    }, false);
    el.addEventListener('error', function () {
      if (current) { showError(describeError() + '<br><br>Apași ENTER pentru a reîncerca sau RETURN pentru a ieși.'); }
    }, false);
  }

  function close() {
    if (!current) { return; }
    try {
      el.pause();
      el.removeAttribute('src');
      el.load();
    } catch (e) {}
    current = null;
    show('player', false);
    var cb = onClose;
    onClose = null;
    if (cb) { cb(); }
  }

  function open(item, closeCb) {
    if (!el) { bind(); }
    if (!el) { return; }

    current = item;
    onClose = closeCb || null;
    hideError();
    showLoading(true);

    var isMusic = item.type === 'music';
    var art = $('player-audio-art');
    if (art) { art.className = isMusic ? '' : 'hidden'; }

    $('player-title').innerHTML = item.title || 'Fără titlu';
    $('player-sub').innerHTML = isMusic
      ? ('&#9835; ' + (item.author && item.author.name ? ' de ' + item.author.name : '') + '  &#183;  ' + fmt(item.duration) + '  &#183;  ' + (item.views || 0) + ' ascultări')
      : ((item.author && item.author.name ? 'de ' + item.author.name : '') + '  &#183;  ' + fmt(item.duration) + '  &#183;  ' + (item.views || 0) + ' vizualizări');
    if (isMusic) { $('player-audio-name').innerHTML = item.title || ''; }
    $('player-state').innerHTML = 'SE ÎNCARCĂ';
    $('player-fill').style.width = '0%';
    $('player-time').innerHTML = '00:00 / ' + fmt(item.duration);

    show('player', true);

    if (!item.url) {
      showError('Acest fișier nu are încă un link de redare pe serverul TRILORA.<br><br>Apași RETURN pentru a ieși.');
      setState('FĂRĂ FIȘIER');
      return;
    }

    // Fallback: show the thumbnail as poster while the stream buffers.
    try {
      if (item.thumb) { el.setAttribute('poster', item.thumb); }
      else { el.removeAttribute('poster'); }
    } catch (ep) {}

    try {
      el.src = item.url;
      el.load();
      var p = el.play();
      if (p && typeof p.catch === 'function') {
        p.catch(function () {
          if (current) { setState('PAUZĂ'); showLoading(false); }
        });
      }
    } catch (e) {
      showError('Redarea nu a putut porni.<br><br>Apași RETURN pentru a ieși.');
    }
  }

  function toggle() {
    if (!current || !el) { return; }
    var errNode = $('player-error');
    if (errNode && errNode.className.indexOf('hidden') < 0) { retry(); return; }
    if (el.paused) {
      hideError();
      showLoading(true);
      try { el.play(); } catch (e) { showError(describeError()); }
    } else {
      el.pause();
    }
  }

  function pause() {
    if (current && el && !el.paused) { try { el.pause(); } catch (e) {} }
  }

  function seekBy(seconds) {
    if (!current || !el || !el.duration) { return; }
    try {
      var target = (el.currentTime || 0) + seconds;
      if (target < 0) { target = 0; }
      if (target > el.duration - 1) { target = Math.max(0, el.duration - 1); }
      el.currentTime = target;
      updateProgress();
    } catch (e) {}
  }

  function retry() {
    if (!current) { return; }
    hideError();
    showLoading(true);
    try {
      el.src = current.url;
      el.load();
      el.play();
    } catch (e) { showError(describeError()); }
  }

  function isOpen() { return !!current; }

  // Remote key handler while the player is open. Returns true when the key was used.
  function handleKey(action) {
    if (!current) { return false; }
    if (action === 'enter' || action === 'play') { toggle(); return true; }
    if (action === 'pause') { pause(); return true; }
    if (action === 'stop' || action === 'return') { close(); return true; }
    if (action === 'ff' || action === 'right') { seekBy(cfg.SEEK_STEP || 10); return true; }
    if (action === 'rw' || action === 'left') { seekBy(-(cfg.SEEK_STEP || 10)); return true; }
    if (action === 'exit') { close(); return true; }
    return true; // swallow UP/DOWN while playing
  }

  return {
    init: bind,
    open: open,
    close: close,
    retry: retry,
    handleKey: handleKey,
    isOpen: isOpen
  };
})();
