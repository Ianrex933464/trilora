// TRILORA TV — API client.
// ES5 only, XMLHttpRequest only. No fetch, no Promise, no arrow functions:
// the 2013 Orsay JavaScript engine does not support them.

var Api = (function () {
  var cfg = window.TRILORA_CONFIG;

  function request(method, query, body, token, cb) {
    var url = cfg.GATEWAY_URL + query;
    var xhr = new XMLHttpRequest();
    var finished = false;

    function done(err, data) {
      if (finished) { return; }
      finished = true;
      cb(err, data);
    }

    try {
      xhr.open(method, url, true);
    } catch (e) {
      done(new Error('Adresa serverului TRILORA nu este validă: ' + cfg.GATEWAY_URL));
      return;
    }

    try { xhr.timeout = cfg.REQUEST_TIMEOUT || 20000; } catch (e1) {}
    xhr.setRequestHeader('Accept', 'application/json');
    if (body) { xhr.setRequestHeader('Content-Type', 'application/json'); }
    if (token) { xhr.setRequestHeader('Authorization', 'Bearer ' + token); }

    xhr.onreadystatechange = function () {
      if (xhr.readyState !== 4) { return; }
      var data = null;
      try { data = JSON.parse(xhr.responseText); } catch (e2) { data = null; }
      if (xhr.status >= 200 && xhr.status < 300 && data && data.ok) {
        done(null, data);
        return;
      }
      var message = '';
      if (data && data.error) { message = data.error; }
      else if (xhr.status === 0) { message = 'Serverul TRILORA nu răspunde. Verifică internetul televizorului.'; }
      else { message = 'Serverul TRILORA a răspuns cu eroarea HTTP ' + xhr.status + '.'; }
      done(new Error(message), data);
    };

    xhr.ontimeout = function () {
      done(new Error('Timpul de așteptare a expirat. Verifică internetul televizorului.'));
    };
    xhr.onerror = function () {
      done(new Error('Conexiunea HTTPS la serverul TRILORA a eșuat. Verifică internetul televizorului și data și ora.'));
    };

    try {
      xhr.send(body ? JSON.stringify(body) : null);
    } catch (e3) {
      done(new Error('Cererea către serverul TRILORA nu a putut fi trimisă.'));
    }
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
