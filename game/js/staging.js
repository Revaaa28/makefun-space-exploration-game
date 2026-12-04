// staging.js — the four staged scenes (?scene=cover|chart|landing|ledger).
// Each scene plays the voyage's real verbs on a seed-7 game, so every
// figure in the frame is state-true: the smoke driver reads them back
// with figures() and asserts them against the render. Staged games never
// persist and never advance on their own — the loop only renders them.
var SV = window.SV || (window.SV = {});

SV.Staging = (function () {
  // main.js loads after this file, so SV.Main is resolved lazily, at
  // call time, never captured while the scripts are still loading.
  var M = null;
  var ECO = SV.Economy;
  function main() { if (!M) M = SV.Main; return M; }

  function resetLadder(g) {
    g.missionsDone = [];
    g.missionScience = [0, 0, 0];
    g.missionIdx = 0;
    g.scienceAtMissionStart = 0;
  }

  // Drill the rover's world dry (or fill the hold), then stop the drill.
  function drillOut(g) {
    var guard = 0;
    while (main().drillTick(g) > 0 && guard++ < 80) { /* ticks are the work */ }
    g.rover.drillOn = false;
  }

  function drillTicks(g, n) {
    for (var i = 0; i < n; i++) main().drillTick(g);
    g.rover.drillOn = false;
  }

  // The cover state: two worlds harvested, a third just surveyed — and
  // the ship frozen mid-leg to Ringward, the route decision live.
  function coverScript(g) {
    main().flyTo(g, 'veskar', true);
    main().scanPlanet(g);
    main().land(g);
    drillOut(g);
    main().flyTo(g, 'thalassa', true);
    main().scanPlanet(g);
    main().land(g);
    drillOut(g);
    main().flyTo(g, 'cryopeak', true);
    main().scanPlanet(g);
    // Depart for Ringward by hand — never the instant-arrive path, or
    // the log would claim an arrival that has not happened.
    ECO.burnFuel(g);
    SV.Ship.depart(g.ship, 'ringward');
    g.ship.legProgress = 0.55;
    g.ship.speed = SV.Ship.CRUISE_SPEED;
  }

  // The landing state: MULE-9 mid-drill on Veskar, five ticks in, the
  // beam still lit on the seam it is cutting.
  function landingScript(g) {
    main().flyTo(g, 'veskar', true);
    main().scanPlanet(g);
    main().land(g);
    drillTicks(g, 5);
    g.beamOn = true;
  }

  // The whole voyage, end to end: three worlds harvested and sold, the
  // outer system charted, the Relic lifted, the Anomaly recorded, the
  // hold sold home. Ten legs; the tanks end full at the dock.
  function ledgerScript(g) {
    main().flyTo(g, 'veskar', true);
    main().scanPlanet(g);
    main().land(g);
    drillOut(g);
    main().flyTo(g, 'thalassa', true);
    main().scanPlanet(g);
    main().land(g);
    drillOut(g);
    main().flyTo(g, 'cryopeak', true);
    main().scanPlanet(g);
    main().land(g);
    drillOut(g);
    main().flyTo(g, 'aurelia', true); // arrival sells the 400 units aboard
    main().flyTo(g, 'duneheart', true);
    main().scanPlanet(g);
    main().land(g);
    drillOut(g);
    main().flyTo(g, 'mycelia', true);
    main().scanPlanet(g);
    main().land(g);
    drillOut(g);
    main().flyTo(g, 'ringward', true);
    main().scanPlanet(g); // a gas giant is skimmed from orbit, never landed on in this run
    main().flyTo(g, 'obsidian', true);
    main().scanPlanet(g);
    main().land(g);
    drillTicks(g, 1); // the Relic is a single unit
    main().flyTo(g, 'whisper', true);
    main().scanPlanet(g);
    main().land(g);
    drillOut(g); // the hold fills at 259 of 300 — the cap is the story
    main().flyTo(g, 'aurelia', true); // arrival sells the full hold
  }

  function runScript(g, name) {
    resetLadder(g);
    g.noPersist = true;
    g.staged = true;
    if (name === 'cover' || name === 'chart') coverScript(g);
    else if (name === 'landing') landingScript(g);
    else if (name === 'ledger') ledgerScript(g);
    return g;
  }

  function applyScene(g, name) {
    runScript(g, name);
    g.mode = name;
    SV.Render.setMode(g, name);
    main().updateHUD(g);
    return g;
  }

  // Every staged figure, read from live state — the smoke driver asserts
  // the rendered HUD against exactly this object.
  function figures(g) {
    return {
      credits: g.credits,
      fuel: g.fuel,
      cargo: g.cargo,
      cargoMax: ECO.CARGO_MAX,
      science: g.science,
      surveyed: g.surveyed.length,
      extractedPlanets: g.extracted.length,
      extractedUnits: g.extractedUnits,
      logCount: g.log.entries.length,
      relic: g.relicFound,
      anomaly: g.anomalyFound,
      at: g.ship.at,
      target: g.ship.target,
      legProgress: g.ship.legProgress,
      missionsDone: g.missionsDone.slice(),
      missionScience: main().displayedMissionScience(g),
      logLatest: SV.Log.latest(g.log, 3).map(function (e) { return '#' + e.n + ' ' + e.text; })
    };
  }

  return { runScript: runScript, applyScene: applyScene, figures: figures, drillOut: drillOut };
})();
