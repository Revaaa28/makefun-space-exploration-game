// system.js — the Kestrel System: nine named destinations and the
// three-expedition mission ladder. Pure data; every other module reads
// the system from here.
var SV = window.SV || (window.SV = {});

SV.System = (function () {
  // orbit is in abstract units (physics turns orbit differences into Mm);
  // size is the body's radius in scene units; amount is how much of its
  // resource the world holds.
  var PLANETS = [
    { id: 'aurelia',   name: 'AURELIA',    kind: 'Home Station',   orbit: 0,   size: 2.6, color: 0x9fd8ff, resource: null,          amount: 0,   hazard: 'Safe harbour',    survey: 'Home port of the voyage; cargo sells here and tanks refill.' },
    { id: 'veskar',    name: 'VESKAR',     kind: 'Volcanic',       orbit: 26,  size: 1.7, color: 0xff5a2a, resource: 'Iron',        amount: 120, hazard: 'Lava flows',      survey: 'Active basalt fields; rich iron seams run beside the caldera.' },
    { id: 'thalassa',  name: 'THALASSA',   kind: 'Ocean World',    orbit: 44,  size: 2.1, color: 0x2a9dff, resource: 'Water',       amount: 200, hazard: 'Storm seas',      survey: 'One world ocean under permanent storm; fresh water for the taking.' },
    { id: 'cryopeak',  name: 'CRYOPEAK',   kind: 'Ice World',      orbit: 62,  size: 1.8, color: 0xcfefff, resource: 'Helium-3',    amount: 80,  hazard: 'Deep freeze',     survey: 'Helium-3 frosts the polar regolith, a metre deep and glittering.' },
    { id: 'duneheart', name: 'DUNEHEART',  kind: 'Desert World',   orbit: 82,  size: 2.0, color: 0xe8b45a, resource: 'Silica',      amount: 150, hazard: 'Dust storms',     survey: 'Glass-grade silica dunes, sifted clean by a thousand years of wind.' },
    { id: 'mycelia',   name: 'MYCELIA',    kind: 'Fungal World',   orbit: 102, size: 1.9, color: 0xb46bff, resource: 'Biomass',     amount: 90,  hazard: 'Spore bloom',     survey: 'A single fungal continent; the spores glow where the drill warms them.' },
    { id: 'ringward',  name: 'RINGWARD',   kind: 'Ringed Giant',   orbit: 126, size: 4.6, color: 0xffd27d, resource: 'Helium Gas',  amount: 180, hazard: 'Radiation belts', survey: 'A ringed giant; its upper air is helium, free for a skimming ship.' },
    { id: 'obsidian',  name: 'OBSIDIAN',   kind: 'Dead World',     orbit: 148, size: 1.6, color: 0x5a5f6e, resource: 'Relic',       amount: 1,   hazard: 'Dead calm',       survey: 'No weather, no signal — one black structure, older than the star.' },
    { id: 'whisper',   name: 'THE WHISPER', kind: 'Nebula Anomaly', orbit: 168, size: 3.0, color: 0x7dffd4, resource: 'Anomaly Data', amount: 300, hazard: 'Signal storm',    survey: 'The nebula repeats a pattern every 41 seconds. It is not noise.' }
  ];

  var MISSIONS = [
    { n: 1, name: 'FIRST LIGHT', goal: 'Survey 3 planets', kind: 'survey', need: 3 },
    { n: 2, name: 'HARVEST RUN', goal: 'Extract from 3 planets', kind: 'extract', need: 3 },
    { n: 3, name: 'THE PRIZE', goal: 'Recover the Relic + record the Anomaly', kind: 'prize', need: 2 }
  ];

  function byId(id) {
    for (var i = 0; i < PLANETS.length; i++) if (PLANETS[i].id === id) return PLANETS[i];
    return null;
  }

  return { PLANETS: PLANETS, MISSIONS: MISSIONS, byId: byId };
})();
