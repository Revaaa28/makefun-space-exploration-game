// rover.js — MULE-9, the surface rover: deployed only on a surveyed
// world, it drills that world's resource at a fixed rate per tick.
var SV = window.SV || (window.SV = {});

SV.Rover = (function () {
  var DRILL_RATE = 12; // units per drill tick

  function create() {
    return {
      name: 'MULE-9',
      deployed: false,
      on: null,
      drillOn: false,
      drillRate: DRILL_RATE,
      extractedHere: 0,
      remainingHere: 0
    };
  }

  function deploy(rover, planet, remaining) {
    rover.deployed = true;
    rover.on = planet.id;
    rover.drillOn = false;
    rover.extractedHere = 0;
    rover.remainingHere = remaining;
  }

  function stow(rover) {
    rover.deployed = false;
    rover.on = null;
    rover.drillOn = false;
    rover.extractedHere = 0;
    rover.remainingHere = 0;
  }

  return { DRILL_RATE: DRILL_RATE, create: create, deploy: deploy, stow: stow };
})();
