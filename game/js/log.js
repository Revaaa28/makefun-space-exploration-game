// log.js — the discovery log: the numbered record of everything the
// voyage found. Every entry carries its number and the figure it stands
// for; the log is the score, so nothing enters it that did not happen.
var SV = window.SV || (window.SV = {});

SV.Log = (function () {
  function create() {
    return { entries: [] };
  }

  function add(log, kind, text, value) {
    var entry = { n: log.entries.length + 1, kind: kind, text: text, value: value || 0 };
    log.entries.push(entry);
    return entry;
  }

  // Newest first, as the HUD panel shows it.
  function latest(log, n) {
    return log.entries.slice(-n).reverse();
  }

  return { create: create, add: add, latest: latest };
})();
