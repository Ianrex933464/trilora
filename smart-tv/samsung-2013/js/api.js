// TRILORA TV — API client.
// ES5 only: no fetch, no Promise, no arrow functions, no template strings.
//
// Two transports are used, because some 2013 Orsay firmwares block
// cross-domain XMLHttpRequest (CORS) but still load <script> tags:
//   1. XMLHttpRequest (normal CORS request).
//   2. JSONP: a <script> tag calls the gateway with ?callback=name and the
//      gateway answers with "name({...});".
// GET actions (state, ping, me) try XHR first and then JSONP. Login uses XHR
// only, because it sends a password in the request body.

var Api = (function () {
  var cfg = window.TRILORA_CONFIG;
  var jsonpSeq = 0;

  function timeoutMs() {
    return cfg.REQUEST_TIMEOUT || 20000;
  }

  function requestXhr(method, query, body, token, cb) {
    var url = cfg.GATEWAY_URL + query;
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
        done(new Error('Serverul TRILORA nu răspunde. Verifică internetul televizorului.'));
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
      done(new Error(message), data);
    };

    xhr.ontimeout = function () {
      done(new Error('Timpul de așteptare a expirat. Verifică internetul televizorului.'));
    };
    xhr.onerror = function () {
      done(new Error('Conexiunea HTTPS la serverul TRILORA a eșuat. Verifică internetul televizorului și data și ora.'));
    };

    // Manual timer too: some old browsers ignore xhr.timeout.
    timer = setTimeout(function () {
      done(new Error('Timpul de așteptare a expirat. Verifică internetul televizorului.'));
      try { xhr.abort(); } catch (e5) {}
    }, timeoutMs());

    try {
      xhr.send(body ? JSON.stringify(body) : null);
    } catch (e6) {
      done(new Error('Cererea către serverul TRILORA nu a putut fi trimisă.'));
    }
  }

  function requestJsonp(query, cb) {
    var name = '__triloraCb' + (++jsonpSeq) + '_' + (new Date().getTime());
    var url = cfg.GATEWAY_URL + query + '&callback=' + encodeURIComponent(name);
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
        done(new Error((data && data.error) ? data.error : 'Serverul TRILORA a trimis un răspuns necunoscut.'), data);
        return;
      }
      done(null, data);
    };

    script.onerror = function () {
      done(new Error('Conexiunea la serverul TRILORA a eșuat. Verifică internetul televizorului.'));
    };
    script.onload = function () {};

    timer = setTimeout(function () {
      done(new Error('Timpul de așteptare a expirat. Verifică internetul televizorului.'));
    }, timeoutMs());

    try {
      script.type = 'text/javascript';
      script.src = url;
      head.appendChild(script);
    } catch (e3) {
      done(new Error('Cererea către serverul TRILORA nu a putut fi trimisă.'));
    }
  }

  function request(method, query, body, token, cb) {
    var isGet = method === 'GET';
    requestXhr(method, query, body, token, function (err, data) {
      if (!err) { cb(null, data); return; }
      // JSONP cannot send an Authorization header, so skip it for token calls.
      if (!isGet || token) { cb(err); return; }
      requestJsonp(query, function (err2, data2) {
        if (!err2) { cb(null, data2); return; }
        cb(new Error(err.message + ' (' + err2.message + ')'));
      });
    });
  }

  return {
    // All public TRILORA content (videos, music, images, users) in one small JSON.
    state: function (cb) {
      request('GET', '?action=state&lang=' + encodeURIComponent(cfg.LANG), null, null, cb);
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
