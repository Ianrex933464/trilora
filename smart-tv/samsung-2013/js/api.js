// TRILORA TV — API client.
// ES5 only: no fetch, no Promise, no arrow functions, no template strings.
//
// Two transports are used, because some 2013 Orsay firmwares block
// cross-domain XMLHttpRequest (CORS) but still load <script> tags:
//   1. JSONP: a <script> tag calls the gateway with ?callback=name and the
//      gateway answers with "name({...});" (plain JavaScript, no parsing).
//   2. XMLHttpRequest (normal CORS request).
//
// 2013 compatibility mode (cfg.TV_COMPAT) adds ?compat=1&tv=2013 to every
// request. The Supabase gateway then sends an ASCII-only reply (non-ASCII
// letters as \uXXXX) and the app tries JSONP first, because it needs no CORS
// and no UTF-8 decoding. Login still uses XMLHttpRequest only, because it
// sends a password in the request body.

var Api = (function () {
  var cfg = window.TRILORA_CONFIG;
  var jsonpSeq = 0;

  function timeoutMs() {
    return cfg.REQUEST_TIMEOUT || 15000;
  }

  function withMode(query) {
    if (!cfg.TV_COMPAT) { return query; }
    return query + '&compat=1&tv=2013';
  }

  function requestXhr(method, query, body, token, cb) {
    var url = cfg.GATEWAY_URL + withMode(query);
    var xhr = new XMLHttpRequest();
    var finished = false;
    var timer = null;

    function done(err, data) {
      if (finished) { return; }
      finished = true;
      if (timer) { clearTimeout(timer); timer = null; }
      cb(err, data);
    }

    try {
      xhr.open(method, url, true);
    } catch (e) {
      done(new Error('Adresa serverului TRILORA nu este validă: ' + cfg.GATEWAY_URL));
      return;
    }

    try { xhr.timeout = timeoutMs(); } catch (e1) {}

    // Send extra headers only when needed. A GET without custom headers is the
    // easiest request for the old Orsay browser.
    if (body) {
      try { xhr.setRequestHeader('Content-Type', 'application/json'); } catch (e2) {}
    }
    if (token) {
      try { xhr.setRequestHeader('Authorization', 'Bearer ' + token); } catch (e3) {}
    }

    xhr.onreadystatechange = function () {
      if (xhr.readyState !== 4) { return; }
      if (xhr.status === 0) {
        done(new Error('XHR: Serverul TRILORA nu răspunde. Verifică internetul televizorului.'));
        return;
      }
      var data = null;
      try { data = JSON.parse(xhr.responseText); } catch (e4) { data = null; }
      if (xhr.status >= 200 && xhr.status < 300 && data && data.ok) {
        done(null, data);
        return;
      }
      var message = '';
      if (data && data.error) { message = data.error; }
      else { message = 'Serverul TRILORA a răspuns cu eroarea HTTP ' + xhr.status + '.'; }
      done(new Error('XHR: ' + message), data);
    };

    xhr.ontimeout = function () {
      done(new Error('XHR: Timpul de așteptare a expirat. Verifică internetul televizorului.'));
    };
    xhr.onerror = function () {
      done(new Error('XHR: Conexiunea HTTPS la serverul TRILORA a eșuat. Verifică internetul televizorului și data și ora.'));
    };

    // Manual timer too: some old browsers ignore xhr.timeout.
    timer = setTimeout(function () {
      done(new Error('XHR: Timpul de așteptare a expirat. Verifică internetul televizorului.'));
      try { xhr.abort(); } catch (e5) {}
    }, timeoutMs());

    try {
      xhr.send(body ? JSON.stringify(body) : null);
    } catch (e6) {
      done(new Error('XHR: Cererea către serverul TRILORA nu a putut fi trimisă.'));
    }
  }

  function requestJsonp(query, cb) {
    var name = '__triloraCb' + (++jsonpSeq) + '_' + (new Date().getTime());
    var url = cfg.GATEWAY_URL + withMode(query) + '&callback=' + encodeURIComponent(name);
    var script = document.createElement('script');
    var head = document.getElementsByTagName('head')[0] || document.body;
    var finished = false;
    var timer = null;

    function cleanup() {
      if (timer) { clearTimeout(timer); timer = null; }
      script.onload = null;
      script.onerror = null;
      try { if (script.parentNode) { script.parentNode.removeChild(script); } } catch (e1) {}
      try { window[name] = undefined; } catch (e2) {}
    }

    function done(err, data) {
      if (finished) { return; }
      finished = true;
      cleanup();
      cb(err, data);
    }

    window[name] = function (data) {
      if (!data || data.ok !== true) {
        done(new Error('JSONP: ' + ((data && data.error) ? data.error : 'Serverul TRILORA a trimis un răspuns necunoscut.')), data);
        return;
      }
      done(null, data);
    };

    script.onerror = function () {
      done(new Error('JSONP: Conexiunea la serverul TRILORA a eșuat. Verifică internetul televizorului.'));
    };
    script.onload = function () {};

    timer = setTimeout(function () {
      done(new Error('JSONP: Timpul de așteptare a expirat. Verifică internetul televizorului.'));
    }, timeoutMs());

    try {
      script.type = 'text/javascript';
      script.src = url;
      head.appendChild(script);
    } catch (e3) {
      done(new Error('JSONP: Cererea către serverul TRILORA nu a putut fi trimisă.'));
    }
  }

  function both(err1, err2) {
    return new Error(err1.message + ' | ' + err2.message);
  }

  function request(method, query, body, token, cb) {
    var isGet = method === 'GET';
    // JSONP cannot send an Authorization header, so skip it for token calls.
    var canJsonp = isGet && !token;

    // 2013 compatibility mode: JSONP first, then XMLHttpRequest.
    if (canJsonp && cfg.TV_COMPAT) {
      requestJsonp(query, function (errJ, dataJ) {
        if (!errJ) { cb(null, dataJ); return; }
        requestXhr(method, query, body, token, function (errX, dataX) {
          if (!errX) { cb(null, dataX); return; }
          cb(both(errJ, errX));
        });
      });
      return;
    }

    // Normal mode: XMLHttpRequest first, then JSONP.
    requestXhr(method, query, body, token, function (errX, dataX) {
      if (!errX) { cb(null, dataX); return; }
      if (!canJsonp) { cb(errX); return; }
      requestJsonp(query, function (errJ, dataJ) {
        if (!errJ) { cb(null, dataJ); return; }
        cb(both(errX, errJ));
      });
    });
  }

  return {
    // All public TRILORA content (videos, music, images, users) in one small JSON.
    state: function (cb) {
      request('GET', '?action=' + (cfg.TV_COMPAT ? 'compat' : 'state') + '&lang=' + encodeURIComponent(cfg.LANG), null, null, cb);
    },
    // Sign in with a TRILORA username or email.
    login: function (identifier, password, cb) {
      request('POST', '?action=login&lang=' + encodeURIComponent(cfg.LANG),
        { identifier: identifier, password: password }, null, cb);
    },
    // Profile of the signed-in member.
    me: function (token, cb) {
      request('GET', '?action=me&lang=' + encodeURIComponent(cfg.LANG), null, token, cb);
    },
    ping: function (cb) {
      request('GET', '?action=ping', null, null, cb);
    }
  };
})();
