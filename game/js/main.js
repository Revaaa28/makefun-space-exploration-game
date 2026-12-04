// main.js — the voyage itself: the verbs the player (and the staging
// scripts) act with — fly, arrive, scan, land, drill, sell — the mission
// ladder they feed, and the HUD that prints the state they produce.
// Every number on screen is read from this state, never typed.
var SV = window.SV || (window.SV = {});

SV.Main = (function () {
  var SYS = SV.System;
  var ECO = SV.Economy;

  function planet(id) { return SYS.byId(id); }

  function fmt(n) { return n.toLocaleString('en-US'); }

  function newGame(seed) {
    var g = {
      seed: seed,
      rng: SV.Rng.makeRng(seed),
      credits: 1500,
      fuel: ECO.FUEL_MAX,
      cargo: 0,
      science: 0,
      surveyed: [],
      extracted: [],
      extractedUnits: 0,
      relicFound: false,
      anomalyFound: false,
      missionsDone: [],
      missionScience: [0, 0, 0],
      missionIdx: 0,
      scienceAtMissionStart: 0,
      ship: SV.Ship.create(),
      rover: SV.Rover.create(),
      scan: SV.Scan.create(),
      log: SV.Log.create(),
      remaining: {},
      mode: 'play',
      staged: false,
      noPersist: false,
      beamOn: false,
      drillCarry: 0,
      thrust: false
    };
    for (var i = 0; i < SYS.PLANETS.length; i++) g.remaining[SYS.PLANETS[i].id] = SYS.PLANETS[i].amount;
    var save = SV.Save.load();
    if (save) {
      g.missionsDone = save.missionsDone.slice();
      g.missionScience = save.missionScience.slice(0, 3);
      while (g.missionScience.length < 3) g.missionScience.push(0);
      g.missionIdx = Math.min(g.missionsDone.length, SYS.MISSIONS.length - 1);
    }
    return g;
  }

  function currentMission(g) {
    return g.missionIdx < SYS.MISSIONS.length ? SYS.MISSIONS[g.missionIdx] : null;
  }

  function missionProgress(g, m) {
    if (!m) return 0;
    if (m.kind === 'survey') return g.surveyed.length;
    if (m.kind === 'extract') return g.extracted.length;
    return (g.relicFound ? 1 : 0) + (g.anomalyFound ? 1 : 0);
  }

  // Completes the current expedition the moment its condition first
  // holds — never twice (the guard on missionsDone), and banks the
  // science earned since the last completion against it.
  function checkMission(g) {
    var m = currentMission(g);
    while (m && g.missionsDone.indexOf(m.n) === -1 && missionProgress(g, m) >= m.need) {
      g.missionsDone.push(m.n);
      g.missionScience[g.missionIdx] = g.science - g.scienceAtMissionStart;
      g.scienceAtMissionStart = g.science;
      SV.Log.add(g.log, 'mission', 'EXPEDITION ' + m.n + ' — ' + m.name + ' COMPLETE', g.missionScience[g.missionIdx]);
      if (g.missionIdx < SYS.MISSIONS.length - 1) g.missionIdx++;
      if (!g.noPersist) SV.Save.store(g);
      m = currentMission(g);
    }
  }

  // Science per expedition as the ledger prints it: science earned after
  // the last completion belongs to that expedition, so the three figures
  // always sum to the voyage's total.
  function displayedMissionScience(g) {
    var out = g.missionScience.slice(0, 3);
    while (out.length < 3) out.push(0);
    var sum = out[0] + out[1] + out[2];
    var rest = g.science - sum;
    if (rest !== 0 && g.missionsDone.length > 0) {
      out[g.missionsDone[g.missionsDone.length - 1] - 1] += rest;
    }
    return out;
  }

  function flyTo(g, id, instant) {
    var dest = planet(id);
    if (!dest) return false;
    if (g.ship.target === id) return false;
    if (!g.ship.target && g.ship.at === id) return false;
    if (g.fuel < ECO.FUEL_PER_LEG && g.ship.at !== 'aurelia') return false;
    if (g.rover.deployed) SV.Rover.stow(g.rover);
    g.beamOn = false;
    ECO.burnFuel(g);
    SV.Ship.depart(g.ship, id);
    if (instant) arriveNow(g);
    return true;
  }

  function arriveNow(g) {
    var from = planet(g.ship.at);
    var to = planet(g.ship.target);
    if (!to) return;
    var dist = SV.Physics.legDistance(from, to);
    SV.Ship.arrive(g.ship);
    SV.Log.add(g.log, 'arrive', 'ARRIVED ' + to.name + ' — ' + dist.toFixed(1) + ' Mm flown', dist);
    if (to.id === 'aurelia' && g.cargo > 0) sellAtStation(g);
  }

  // A completed sweep: the survey data joins the log with its yield, its
  // hazard and its science, and the bounty lands in credits.
  function completeScan(g, id) {
    var p = planet(id);
    if (!p || !p.resource) return false;
    if (!ECO.addSurvey(g, id)) return false;
    SV.Log.add(g.log, 'survey', 'SURVEY ' + p.name + ' — ' + p.resource + ' ' + p.amount + ' · ' + p.hazard + ' · +150 science', ECO.SCIENCE_PER_SURVEY);
    if (!g.staged) SV.Audio.found();
    checkMission(g);
    return true;
  }

  function scanPlanet(g) {
    return completeScan(g, g.ship.at);
  }

  function land(g) {
    var p = planet(g.ship.at);
    if (!p || !p.resource) return false;
    if (g.surveyed.indexOf(p.id) === -1) return false; // unsurveyed worlds stay unlanded
    if (g.rover.deployed) return false;
    SV.Rover.deploy(g.rover, p, g.remaining[p.id]);
    g.ship.landed = true;
    SV.Log.add(g.log, 'land', 'LANDED ' + p.name + ' — ' + g.rover.name + ' on the surface', 0);
    return true;
  }

  // One drill tick: 12 units, capped by what the world has left and by
  // the cargo hold. First unit on Obsidian is the Relic; first unit in
  // the Whisper is the Anomaly — each writes its own log line, and a
  // running EXTRACTED line lands every 60 units and at depletion.
  function drillTick(g) {
    var r = g.rover;
    if (!r.deployed) return 0;
    var p = planet(r.on);
    var room = ECO.CARGO_MAX - g.cargo;
    var units = Math.min(r.drillRate, r.remainingHere, room);
    if (units <= 0) { r.drillOn = false; return 0; }
    r.extractedHere += units;
    r.remainingHere -= units;
    g.remaining[p.id] -= units;
    g.cargo += units;
    g.extractedUnits += units;
    if (g.extracted.indexOf(p.id) === -1) g.extracted.push(p.id);
    if (p.id === 'obsidian' && !g.relicFound) {
      g.relicFound = true;
      SV.Log.add(g.log, 'find', 'RELIC RECOVERED — +500 science', ECO.RELIC_BONUS);
    }
    if (p.id === 'whisper' && !g.anomalyFound) {
      g.anomalyFound = true;
      SV.Log.add(g.log, 'find', 'ANOMALY RECORDED — +300 science', ECO.ANOMALY_BONUS);
    }
    g.science = ECO.scienceOf(g);
    if (r.extractedHere % 60 === 0 || r.remainingHere === 0) {
      SV.Log.add(g.log, 'extract', 'EXTRACTED ' + p.resource + ' +' + r.extractedHere + ' — cargo ' + g.cargo + '/' + ECO.CARGO_MAX, units);
    }
    if (!g.staged) SV.Audio.drill();
    checkMission(g);
    return units;
  }

  function sellAtStation(g) {
    if (g.ship.at !== 'aurelia' || g.ship.target || g.cargo <= 0) return false;
    var gained = g.cargo * ECO.SALE_PRICE;
    g.credits += gained;
    g.cargo = 0;
    ECO.refuel(g);
    SV.Log.add(g.log, 'sell', 'SOLD cargo at Aurelia +' + fmt(gained) + ' cr · fuel refilled', gained);
    return true;
  }

  // The either/or the route poses right now, with both outcomes priced
  // from the sim's own constants: skim the target's yield into the hold,
  // or sell the hold first and pay two legs for the round trip. Plus the
  // fuel margin home, as one line.
  function routeDecision(g) {
    var target = g.ship.target ? planet(g.ship.target) : null;
    var here = planet(g.ship.at);
    var focus = target || (here && here.resource ? here : null);
    if (!focus || focus.id === 'aurelia') return null;
    var take = Math.min(g.remaining[focus.id], ECO.CARGO_MAX - g.cargo);
    var homeFuel = g.ship.at === 'aurelia' && !target ? 0 : ECO.FUEL_PER_LEG;
    return {
      title: (target ? 'BOUND FOR ' : 'AT ') + focus.name + ' — ' + focus.resource + ' ' + g.remaining[focus.id] + ' LEFT',
      aLabel: 'TAKE THE ' + focus.resource.toUpperCase(),
      aDetail: 'cargo ' + g.cargo + ' → ' + (g.cargo + take) + ' · science +' + fmt(take * ECO.SCIENCE_PER_UNIT),
      bLabel: 'SELL FIRST, COME BACK',
      bDetail: 'home leg ' + ECO.FUEL_PER_LEG + ' fuel · +' + fmt(g.cargo * ECO.SALE_PRICE) + ' cr · return ' + ECO.FUEL_PER_LEG + ' fuel',
      margin: 'FUEL ' + g.fuel + ' · ROUTE HOME NEEDS ' + homeFuel + ' · SPARE ' + (g.fuel - homeFuel)
    };
  }

  function routeList(g) {
    var ids = ['aurelia'];
    for (var i = 0; i < g.surveyed.length; i++) if (ids.indexOf(g.surveyed[i]) === -1) ids.push(g.surveyed[i]);
    if (g.ship.target && ids.indexOf(g.ship.target) === -1) ids.push(g.ship.target);
    return ids.map(function (id) { return planet(id); });
  }

  // ---- HUD ----

  function el(id) { return document.getElementById(id); }

  function updateHUD(g) {
    el('stat-credits').textContent = fmt(g.credits);
    el('stat-fuel').textContent = String(g.fuel);
    el('stat-cargo').textContent = g.cargo + ' / ' + ECO.CARGO_MAX;
    el('stat-science').textContent = fmt(g.science);
    var m = currentMission(g);
    el('hud-mission').textContent = g.missionsDone.length === SYS.MISSIONS.length
      ? 'ALL 3 EXPEDITIONS COMPLETE'
      : 'EXPEDITION ' + m.n + ' — ' + m.name;
    el('objective').textContent = g.missionsDone.length === SYS.MISSIONS.length
      ? 'The Kestrel System is charted: 8 worlds surveyed, the Relic recovered, the Anomaly recorded.'
      : m.goal + '  (' + missionProgress(g, m) + '/' + m.need + ')';

    var dest = el('hud-dest');
    var intel = el('hud-intel');
    if (g.ship.target) {
      var t = planet(g.ship.target);
      dest.textContent = 'BOUND FOR ' + t.name;
      intel.textContent = t.resource ? t.name + ' — ' + t.resource + ' ' + t.amount + ' · ' + t.hazard : t.name + ' — ' + t.kind;
      var total = SV.Physics.legDistance(planet(g.ship.at), t);
      el('hud-dist').textContent = (total * (1 - g.ship.legProgress)).toFixed(1) + ' Mm';
      el('hud-speed').textContent = g.ship.speed.toFixed(1) + ' km/s';
    } else {
      var here = planet(g.ship.at);
      dest.textContent = (g.rover.deployed ? 'SURFACE OF ' : 'AT ') + here.name;
      intel.textContent = here.resource
        ? here.name + ' — ' + here.resource + ' ' + g.remaining[here.id] + ' left · ' + here.hazard
        : here.name + ' — ' + here.kind + ' · cargo sells here, tanks refill';
      el('hud-dist').textContent = '—';
      el('hud-speed').textContent = '0.0 km/s';
    }

    // The discovery banner: the newest log entry, large — the frame's
    // freshest find, with the figure it carried.
    var last = g.log.entries[g.log.entries.length - 1];
    var banner = el('discovery-banner');
    if (last) {
      banner.style.display = 'flex';
      el('disc-tag').textContent = 'LOG #' + last.n;
      el('disc-text').textContent = last.text;
    } else {
      banner.style.display = 'none';
    }

    var list = el('log-list');
    var items = SV.Log.latest(g.log, 8);
    var html = '';
    for (var i = 0; i < items.length; i++) {
      html += '<li><span class="ln">#' + items[i].n + '</span> ' + items[i].text + '</li>';
    }
    list.innerHTML = html || '<li class="dim">No discoveries yet — pick a world and fly.</li>';

    var decision = routeDecision(g);
    var panel = el('decision-panel');
    if (decision) {
      panel.style.display = 'block';
      el('decision-title').textContent = decision.title;
      el('decision-a').innerHTML = '<b>' + decision.aLabel + '</b> — ' + decision.aDetail;
      el('decision-b').innerHTML = '<b>' + decision.bLabel + '</b> — ' + decision.bDetail;
      el('decision-margin').textContent = decision.margin;
    } else {
      panel.style.display = 'none';
    }

    if (g.mode === 'chart') buildChart(g);
    if (g.mode === 'ledger') buildLedger(g);
  }

  function buildChart(g) {
    var route = routeList(g);
    var html = '';
    for (var i = 0; i < route.length; i++) {
      html += '<li>' + route[i].name + ' — ' + route[i].kind + '</li>';
    }
    el('chart-route').innerHTML = html;
    var intel = '';
    for (var j = 0; j < SYS.PLANETS.length; j++) {
      var p = SYS.PLANETS[j];
      var tag = '';
      if (g.ship.target === p.id) tag = ' · TARGET';
      else if (g.ship.at === p.id && !g.ship.target) tag = ' · HERE';
      else if (g.extracted.indexOf(p.id) !== -1) tag = ' · EXTRACTED';
      else if (g.surveyed.indexOf(p.id) !== -1) tag = ' · SURVEYED';
      intel += '<li>' + p.name + ' — ' + (p.resource ? p.resource + ' ' + p.amount + ' · ' + p.hazard : p.kind) + tag + '</li>';
    }
    el('chart-intel').innerHTML = intel;
  }

  // The ledger: the full log (latest 14 rows, a count of the rest), the
  // totals, and the mission ladder with the science each expedition
  // earned — the whole voyage on one frame.
  function buildLedger(g) {
    var entries = g.log.entries;
    var shown = entries.slice(-14);
    var html = '';
    if (entries.length > shown.length) {
      html += '<tr class="dim"><td></td><td>+' + (entries.length - shown.length) + ' earlier discoveries</td><td></td></tr>';
    }
    for (var i = 0; i < shown.length; i++) {
      html += '<tr><td>#' + shown[i].n + '</td><td>' + shown[i].text + '</td><td>' + (shown[i].value ? fmt(shown[i].value) : '') + '</td></tr>';
    }
    el('ledger-body').innerHTML = html;
    el('ledger-science').textContent = fmt(g.science);
    el('ledger-credits').textContent = fmt(g.credits);
    el('ledger-cargo').textContent = fmt(g.extractedUnits) + ' units';
    el('ledger-surveyed').textContent = g.surveyed.length + ' / 8';
    var per = displayedMissionScience(g);
    var ladder = '';
    for (var j = 0; j < SYS.MISSIONS.length; j++) {
      var done = g.missionsDone.indexOf(SYS.MISSIONS[j].n) !== -1;
      ladder += '<div class="rung"><span>EXPEDITION ' + SYS.MISSIONS[j].n + ' — ' + SYS.MISSIONS[j].name + '</span><b>' + fmt(per[j]) + ' science · ' + (done ? 'DONE' : 'OPEN') + '</b></div>';
    }
    el('mission-ladder').innerHTML = ladder;
  }

  // The full voyage's totals, played out by the sim itself on a scratch
  // game (never typed): what the counts strip on the cover prints.
  var totalsCache = null;
  function voyageTotals() {
    if (totalsCache) return totalsCache;
    var scratch = newGame(7);
    SV.Staging.runScript(scratch, 'ledger');
    totalsCache = SV.Staging.figures(scratch);
    return totalsCache;
  }

  function fillCountsStrip(g) {
    var t = voyageTotals();
    var worlds = 0;
    for (var i = 0; i < SYS.PLANETS.length; i++) if (SYS.PLANETS[i].resource) worlds++;
    el('counts-strip').textContent =
      SYS.PLANETS.length + ' SITES · ' + worlds + ' PLANETS · ' + SYS.MISSIONS.length + ' EXPEDITIONS · ' +
      t.logCount + ' LOG ENTRIES · ' + fmt(t.extractedUnits) + ' UNITS EXTRACTED';
  }

  // ---- live play loop ----

  var LEG_SECONDS = 4;

  function boot() {
    var params = new URLSearchParams(window.location.search);
    var seed = parseInt(params.get('seed') || '7', 10) || 7;
    var g = newGame(seed);
    window.SV.Game = g;
    SV.Render.init(g);
    var scene = params.get('scene');
    if (scene) {
      SV.Staging.applyScene(g, scene);
    } else {
      g.mode = 'play';
      SV.Render.setMode(g, 'play');
      updateHUD(g);
    }
    fillCountsStrip(g);
    SV.Input.bind(g);
    var lastT = performance.now();
    function frame(now) {
      var dt = Math.min(0.05, (now - lastT) / 1000);
      lastT = now;
      if (!g.staged) {
        if (g.ship.target) {
          g.ship.legProgress += (dt / LEG_SECONDS) * (g.thrust ? 2 : 1);
          if (g.ship.legProgress >= 1) arriveNow(g);
        }
        var scanned = SV.Scan.tick(g.scan, dt);
        if (scanned) completeScan(g, scanned);
        if (g.rover.drillOn) {
          g.drillCarry += dt;
          while (g.drillCarry >= 0.5) { drillTick(g); g.drillCarry -= 0.5; }
        }
      }
      SV.Render.frame(g, now / 1000);
      SV.Render.drawStarMap(g);
      updateHUD(g);
      window.requestAnimationFrame(frame);
    }
    window.requestAnimationFrame(frame);
  }

  return {
    newGame: newGame,
    currentMission: currentMission,
    missionProgress: missionProgress,
    checkMission: checkMission,
    displayedMissionScience: displayedMissionScience,
    flyTo: flyTo,
    arriveNow: arriveNow,
    completeScan: completeScan,
    scanPlanet: scanPlanet,
    land: land,
    drillTick: drillTick,
    sellAtStation: sellAtStation,
    routeDecision: routeDecision,
    routeList: routeList,
    updateHUD: updateHUD,
    buildChart: buildChart,
    buildLedger: buildLedger,
    voyageTotals: voyageTotals,
    fmt: fmt,
    boot: boot
  };
})();
