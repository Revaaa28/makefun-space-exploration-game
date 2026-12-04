// save.js — the mission ladder's memory: which expeditions are done and
// the science each one earned, kept in localStorage between sessions.
// Guarded throughout: a browser that refuses storage never breaks a game.
var SV = window.SV || (window.SV = {});

SV.Save = (function () {
  var KEY = 'starfall-voyage-save-v1';

  function load() {
    try {
      var raw = window.localStorage.getItem(KEY);
      if (!raw) return null;
      var data = JSON.parse(raw);
      if (!data || !Array.isArray(data.missionsDone) || !Array.isArray(data.missionScience)) return null;
      return {
        missionsDone: data.missionsDone,
        missionScience: data.missionScience,
        totalScience: data.totalScience || 0
      };
    } catch (err) {
      return null;
    }
  }

  function store(g) {
    try {
      window.localStorage.setItem(KEY, JSON.stringify({
        missionsDone: g.missionsDone,
        missionScience: g.missionScience,
        totalScience: g.science
      }));
    } catch (err) {
      // Storage unavailable: the voyage simply does not persist.
    }
  }

  return { KEY: KEY, load: load, store: store };
})();
