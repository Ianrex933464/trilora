// TRILORA TV — model and firmware compatibility.
// ES5 only. Best-effort detection: many 2013 Orsay firmwares report the model
// and firmware in the user agent, some do not. TRILORA never needs the firmware
// version to run; this info is shown on the connection error screen to help
// diagnose HTTPS / playback problems.

var TriloraCompat = (function () {
  // Known Orsay 2013 firmware families. TRILORA runs the same HTML/ES5 package
  // on all of them; the profiles only describe the hardware class and the
  // media formats that the 2013 TV decoders are known to support.
  var PROFILES = [
    {
      match: /^T-MST12DEUC/i,
      family: 'MST',
      models: 'F5xxx / F6xxx (Europe)',
      video: 'H.264 Main/High up to 1080p30 + AAC (MP4)',
      audio: 'MP3 / AAC (M4A) / PCM (WAV)',
      note: 'Common 2013 F-series firmware family.'
    },
    {
      match: /^T-FXPDEUC/i,
      family: 'FX',
      models: 'F7xxx / F8xxx (Europe)',
      video: 'H.264 Main/High up to 1080p30 + AAC (MP4)',
      audio: 'MP3 / AAC (M4A) / PCM (WAV)',
      note: 'Common 2013 F-series firmware family.'
    },
    {
      match: /^T-MST12AKUC/i,
      family: 'MST',
      models: 'F5xxx / F6xxx (North America)',
      video: 'H.264 Main/High up to 1080p30 + AAC (MP4)',
      audio: 'MP3 / AAC (M4A) / PCM (WAV)',
      note: 'North American 2013 F-series firmware family.'
    },
    {
      match: /^T-MST12/i,
      family: 'MST',
      models: '2013 F-series (MST class)',
      video: 'H.264 Main/High up to 1080p30 + AAC (MP4)',
      audio: 'MP3 / AAC (M4A) / PCM (WAV)',
      note: 'Firmware reported without a full model code.'
    },
    {
      match: /^T-FXP/i,
      family: 'FX',
      models: '2013 F-series (FX class)',
      video: 'H.264 Main/High up to 1080p30 + AAC (MP4)',
      audio: 'MP3 / AAC (M4A) / PCM (WAV)',
      note: 'Firmware reported without a full model code.'
    }
  ];

  function readSystem() {
    var out = { model: '', firmware: '', source: 'none', ua: '' };
    try { out.ua = navigator.userAgent || ''; } catch (e1) {}

    // Model: UE40F6400, UN46F5500, UA40F5500, etc.
    var mm = out.ua.match(/\b((?:UE|UN|UA|UC|UF|UB)\d{2}[A-Z]\d{3,4}[A-Z0-9]*)\b/i);
    if (mm) { out.model = mm[1].toUpperCase(); out.source = 'user-agent'; }

    // Firmware: T-MST12DEUC-1113.0, T-FXPDEUC-1102.4, T-MST12AKUC-2230.0
    var fm = out.ua.match(/\b(T-(?:MST12|FXP)[A-Z0-9]{2,6})[-_ ]?(\d{3,4}\.\d)\b/i);
    if (fm) {
      out.firmware = fm[1].toUpperCase() + '-' + fm[2];
      out.source = 'user-agent';
    } else {
      var fp = out.ua.match(/\b(T-(?:MST12|FXP)[A-Z0-9]{2,6})\b/i);
      if (fp) { out.firmware = fp[1].toUpperCase(); out.source = 'user-agent'; }
    }

    // Some firmwares expose the model through Samsung's legacy Device module.
    try {
      if (window.Common && window.Common.API && window.Common.API.Device) {
        var dev = new Common.API.Device();
        if (!out.model && dev.getModel && typeof dev.getModel === 'function') {
          var m = dev.getModel();
          if (m && typeof m === 'string') { out.model = String(m).toUpperCase(); out.source = 'device-api'; }
        }
        if (!out.firmware && dev.getFirmware && typeof dev.getFirmware === 'function') {
          var f = dev.getFirmware();
          if (f && typeof f === 'string') { out.firmware = String(f).toUpperCase(); out.source = 'device-api'; }
        }
      }
    } catch (e2) {}

    if (!out.model) { out.model = 'unknown'; }
    if (!out.firmware) { out.firmware = 'unknown'; }
    return out;
  }

  function findProfile(firmware) {
    for (var i = 0; i < PROFILES.length; i++) {
      if (PROFILES[i].match.test(firmware)) { return PROFILES[i]; }
    }
    return null;
  }

  var info = readSystem();
  var profile = findProfile(info.firmware) || {
    family: '',
    models: '2013 Samsung F-series (Orsay)',
    video: 'H.264 Main/High up to 1080p30 + AAC (MP4)',
    audio: 'MP3 / AAC (M4A) / PCM (WAV)',
    note: 'Firmware not reported. TRILORA uses the common ES5 app and the standard HTML5 player.'
  };

  return {
    info: info,
    profile: profile,
    // Short text for error screens and logs.
    text: function () {
      return 'Model: ' + info.model + ' | Firmware: ' + info.firmware +
        ' | Family: ' + (profile.family || 'unknown');
    }
  };
})();

window.TRILORA_COMPAT = TriloraCompat;
