// feel.js — small motion helpers the renderer shares: clamping, easing
// between two values, and a pulse for flames and beacons.
var SV = window.SV || (window.SV = {});

SV.Feel = (function () {
  function clamp(v, lo, hi) {
    return v < lo ? lo : (v > hi ? hi : v);
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  // 0..1 wave at hz cycles per second, for anything that should breathe.
  function pulse(t, hz) {
    return 0.5 + 0.5 * Math.sin(t * hz * Math.PI * 2);
  }

  return { clamp: clamp, lerp: lerp, pulse: pulse };
})();
