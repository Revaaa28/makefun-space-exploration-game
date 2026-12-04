// ship.js — SS KESTREL, the voyage's ship: where she is, where she is
// bound, and how far along the leg she has flown.
var SV = window.SV || (window.SV = {});

SV.Ship = (function () {
  var CRUISE_SPEED = 18.4; // km/s, shown on the HUD while a leg is flown

  function create() {
    return {
      name: 'SS KESTREL',
      at: 'aurelia',
      target: null,
      legProgress: 0,
      speed: 0,
      angle: 0,
      docked: true,
      landed: false
    };
  }

  function depart(ship, targetId) {
    ship.target = targetId;
    ship.legProgress = 0;
    ship.speed = CRUISE_SPEED;
    ship.docked = false;
    ship.landed = false;
  }

  function arrive(ship) {
    ship.at = ship.target;
    ship.target = null;
    ship.legProgress = 0;
    ship.speed = 0;
    ship.docked = ship.at === 'aurelia';
  }

  return { CRUISE_SPEED: CRUISE_SPEED, create: create, depart: depart, arrive: arrive };
})();
