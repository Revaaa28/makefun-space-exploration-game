// audio.js — tiny WebAudio bleeps for the scanner, a find and the drill.
// Lazily created on first use and fully guarded: no audio device, no
// problem, the game stays silent and plays on.
var SV = window.SV || (window.SV = {});

SV.Audio = (function () {
  var ctx = null;

  function ac() {
    if (ctx) return ctx;
    try {
      var AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    } catch (err) {
      return null;
    }
    return ctx;
  }

  function tone(freq, dur, type, when) {
    var c = ac();
    if (!c) return;
    try {
      var t0 = c.currentTime + (when || 0);
      var osc = c.createOscillator();
      var gain = c.createGain();
      osc.type = type || 'sine';
      osc.frequency.setValueAtTime(freq, t0);
      gain.gain.setValueAtTime(0.06, t0);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(c.destination);
      osc.start(t0);
      osc.stop(t0 + dur);
    } catch (err) {
      // Silent on any audio failure.
    }
  }

  return {
    scan: function () { tone(880, 0.12, 'sine', 0); },
    found: function () { tone(660, 0.1, 'sine', 0); tone(990, 0.16, 'sine', 0.09); },
    drill: function () { tone(180, 0.08, 'square', 0); }
  };
})();
