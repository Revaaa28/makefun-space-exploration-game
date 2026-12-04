// input.js — keyboard and mouse for live play: number keys fly to a
// world, S scans, L lands or stows the rover, D runs the drill, R comes
// home, M opens the star chart, Space is thrust.
var SV = window.SV || (window.SV = {});

SV.Input = (function () {
  function bind(g) {
    window.addEventListener('keydown', function (ev) {
      if (g.staged) return;
      var M = SV.Main;
      if (ev.code === 'Space') { g.thrust = true; ev.preventDefault(); return; }
      if (ev.key >= '1' && ev.key <= '9') {
        var p = SV.System.PLANETS[parseInt(ev.key, 10) - 1];
        if (p) M.flyTo(g, p.id, false);
        return;
      }
      switch (ev.key.toLowerCase()) {
        case 's':
          if (!g.ship.target && !g.scan.inProgress && g.surveyed.indexOf(g.ship.at) === -1) {
            SV.Scan.start(g.scan, g.ship.at);
            SV.Audio.scan();
          }
          break;
        case 'l':
          if (g.rover.deployed) { SV.Rover.stow(g.rover); g.beamOn = false; g.ship.landed = false; }
          else M.land(g);
          break;
        case 'd':
          if (g.rover.deployed) { g.rover.drillOn = !g.rover.drillOn; g.beamOn = g.rover.drillOn; }
          break;
        case 'r':
          M.flyTo(g, 'aurelia', false);
          break;
        case 'm': {
          var next = g.mode === 'chart' ? 'play' : 'chart';
          SV.Render.setMode(g, next);
          M.updateHUD(g);
          break;
        }
      }
    });
    window.addEventListener('keyup', function (ev) {
      if (ev.code === 'Space') g.thrust = false;
    });
  }

  return { bind: bind };
})();
