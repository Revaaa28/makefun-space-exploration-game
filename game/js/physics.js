// physics.js — the system's geometry: where a planet sits on its orbit,
// how long a leg between two worlds is in megametres, and where along a
// leg the ship flies. Distances are honest: the HUD prints what this
// module computes.
var SV = window.SV || (window.SV = {});

SV.Physics = (function () {
  var MM_PER_ORBIT_UNIT = 1.9;
  var SCENE_PER_ORBIT = 0.55; // scene units per orbit unit, for the 3D view

  function orbitPos(planet, angle) {
    var r = planet.orbit * SCENE_PER_ORBIT;
    return { x: Math.cos(angle) * r, y: 0, z: Math.sin(angle) * r, r: r };
  }

  function legDistance(a, b) {
    return Math.round(Math.abs(a.orbit - b.orbit) * MM_PER_ORBIT_UNIT * 10) / 10;
  }

  function legPoint(pa, pb, t) {
    return {
      x: pa.x + (pb.x - pa.x) * t,
      y: pa.y + (pb.y - pa.y) * t,
      z: pa.z + (pb.z - pa.z) * t
    };
  }

  return {
    MM_PER_ORBIT_UNIT: MM_PER_ORBIT_UNIT,
    SCENE_PER_ORBIT: SCENE_PER_ORBIT,
    orbitPos: orbitPos,
    legDistance: legDistance,
    legPoint: legPoint
  };
})();
