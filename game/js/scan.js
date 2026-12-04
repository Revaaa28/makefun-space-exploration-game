// scan.js — the survey scanner: a scan takes two seconds of sweep, then
// answers with the world's survey data. A world must be surveyed before
// the rover may land on it.
var SV = window.SV || (window.SV = {});

SV.Scan = (function () {
  var SWEEP_PER_SECOND = 0.5; // a full scan in 2 s

  function create() {
    return { inProgress: false, progress: 0, target: null };
  }

  function start(scan, planetId) {
    scan.inProgress = true;
    scan.progress = 0;
    scan.target = planetId;
  }

  // Advances the sweep; returns the planet id on the tick the scan
  // completes, null otherwise.
  function tick(scan, dt) {
    if (!scan.inProgress) return null;
    scan.progress += dt * SWEEP_PER_SECOND;
    if (scan.progress < 1) return null;
    var done = scan.target;
    scan.inProgress = false;
    scan.progress = 0;
    scan.target = null;
    return done;
  }

  return { create: create, start: start, tick: tick };
})();
