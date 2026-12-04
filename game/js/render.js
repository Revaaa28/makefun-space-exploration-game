// render.js — the 3D Kestrel System (Three.js) and the 2D star map.
// The readable layer comes first: the map rides in every frame with every
// world named, and the camera stays close enough that the ship, the
// worlds and the surface read at a glance, even shrunk.
var SV = window.SV || (window.SV = {});

SV.Render = (function () {
  var SYS = SV.System;
  var R = null;

  // The station holds a parking orbit just off the star — at orbit 0 its
  // chart position is the centre, but the hull berths clear of the glow.
  var STATION_POS = { x: 14, y: 1.5, z: 0 };

  // The lava's breathing range: cooling crust-orange to fresh-melt amber.
  var LAVA_COOL = new THREE.Color(0xff4d12);
  var LAVA_HOT = new THREE.Color(0xffa02a);

  function planetOf(id) { return SYS.byId(id); }

  function angleOf(id) { return R.angles[id]; }

  function worldPos(p) {
    if (p.id === 'aurelia') return { x: STATION_POS.x, y: STATION_POS.y, z: STATION_POS.z };
    return SV.Physics.orbitPos(p, angleOf(p.id));
  }

  function hexCss(n) { return '#' + ('000000' + n.toString(16)).slice(-6); }

  function buildShip() {
    var ship = new THREE.Group();
    var hullMat = new THREE.MeshStandardMaterial({ color: 0x3f8cff, roughness: 0.45, metalness: 0.55 });
    var trimMat = new THREE.MeshStandardMaterial({ color: 0xffb02e, roughness: 0.5, metalness: 0.4 });
    var hull = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.9, 3.2), hullMat);
    ship.add(hull);
    var nose = new THREE.Mesh(new THREE.ConeGeometry(0.62, 2.2, 12), trimMat);
    nose.rotation.x = Math.PI / 2;
    nose.position.set(0, 0, 2.7);
    ship.add(nose);
    var wing = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.18, 1.2), trimMat);
    wing.position.set(0, 0, -0.7);
    ship.add(wing);
    var flame = new THREE.Mesh(
      new THREE.ConeGeometry(0.42, 1.7, 10),
      new THREE.MeshBasicMaterial({ color: 0x7df9ff, transparent: true, opacity: 0.9 })
    );
    flame.rotation.x = -Math.PI / 2;
    flame.position.set(0, 0, -2.4);
    flame.name = 'flame';
    ship.add(flame);
    return ship;
  }

  function buildRover() {
    var rover = new THREE.Group();
    var bodyMat = new THREE.MeshStandardMaterial({ color: 0xff7a1a, roughness: 0.6, metalness: 0.3 });
    var darkMat = new THREE.MeshStandardMaterial({ color: 0x2a2f3a, roughness: 0.8, metalness: 0.2 });
    var body = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.9, 3.0), bodyMat);
    rover.add(body);
    var cab = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.7, 1.1), darkMat);
    cab.position.set(0, 0.75, -0.5);
    rover.add(cab);
    var wheelGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.3, 12);
    [[-1.05, -0.95], [1.05, -0.95], [-1.05, 0.95], [1.05, 0.95]].forEach(function (w) {
      var wheel = new THREE.Mesh(wheelGeo, darkMat);
      wheel.rotation.z = Math.PI / 2;
      wheel.position.set(w[0], -0.55, w[1]);
      rover.add(wheel);
    });
    var beam = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.22, 3.0, 8),
      new THREE.MeshBasicMaterial({ color: 0xffe14d, transparent: true, opacity: 0.9 })
    );
    beam.position.set(0, -0.8, 1.7);
    beam.rotation.x = 0.2;
    beam.name = 'beam';
    rover.add(beam);

    // The drill housing the beam fires from.
    var housing = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.42, 0.62), darkMat);
    housing.position.set(0, 0.05, 1.5);
    rover.add(housing);

    // Mast and sensor head — the rover's face: a post, a head, two eyes.
    var mast = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.95, 8), darkMat);
    mast.position.set(0.45, 1.55, -0.5);
    rover.add(mast);
    var head = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.3, 0.36), darkMat);
    head.position.set(0.45, 2.08, -0.5);
    rover.add(head);
    var eyeMat = new THREE.MeshBasicMaterial({ color: 0xbdf3ff });
    [-0.13, 0.13].forEach(function (ex) {
      var eye = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.04), eyeMat);
      eye.position.set(0.45 + ex, 2.1, -0.3);
      rover.add(eye);
    });

    // Headlights on the drill face.
    var lampMat = new THREE.MeshBasicMaterial({ color: 0xfff2b0 });
    [-0.72, 0.72].forEach(function (lx) {
      var lamp = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.15, 0.06), lampMat);
      lamp.position.set(lx, 0.18, 1.52);
      rover.add(lamp);
    });

    // A whip antenna with a small dish.
    var whip = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.85, 6), darkMat);
    whip.position.set(-0.62, 1.45, -0.95);
    rover.add(whip);
    var dish = new THREE.Mesh(
      new THREE.SphereGeometry(0.3, 12, 8, 0, Math.PI * 2, 0, 0.9),
      new THREE.MeshStandardMaterial({ color: 0xd8dee8, roughness: 0.4, metalness: 0.5, side: THREE.DoubleSide })
    );
    dish.position.set(-0.62, 1.92, -0.95);
    dish.rotation.x = -0.8;
    rover.add(dish);

    // Drill evidence at the beam's ground contact (rover-local (0, -0.95,
    // 1.67), where the beam's axis crosses the surface): the dark bore it
    // is cutting, a hot rim around the cut, sparks and dust while it runs.
    var bore = new THREE.Mesh(
      new THREE.CircleGeometry(0.62, 20),
      new THREE.MeshBasicMaterial({ color: 0x120a05 })
    );
    bore.rotation.x = -Math.PI / 2;
    bore.position.set(0, -0.935, 1.67);
    rover.add(bore);
    var rim = new THREE.Mesh(
      new THREE.RingGeometry(0.62, 0.92, 20),
      new THREE.MeshBasicMaterial({ color: 0xff7a2a, transparent: true, opacity: 0.5, side: THREE.DoubleSide })
    );
    rim.rotation.x = -Math.PI / 2;
    rim.position.set(0, -0.93, 1.67);
    rim.name = 'boreRim';
    rover.add(rim);

    var sparkRng = SV.Rng.makeRng(53);
    function sparkPoints(count, spread, rise, size, color, opacity, additive) {
      var pos = new Float32Array(count * 3);
      for (var i = 0; i < count; i++) {
        var a = sparkRng.range(0, Math.PI * 2);
        var d = sparkRng.range(0, spread);
        pos[i * 3] = Math.cos(a) * d;
        pos[i * 3 + 1] = sparkRng.range(0, rise);
        pos[i * 3 + 2] = Math.sin(a) * d;
      }
      var geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
      var pts = new THREE.Points(geo, new THREE.PointsMaterial({
        color: color, size: size, transparent: true, opacity: opacity,
        depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending
      }));
      pts.position.set(0, -0.9, 1.67);
      return pts;
    }
    var sparks = sparkPoints(46, 0.55, 0.85, 0.16, 0xffc46b, 0.95, true);
    sparks.name = 'sparks';
    rover.add(sparks);
    var dust = sparkPoints(30, 1.25, 0.5, 0.3, 0xc9a184, 0.26, false);
    dust.name = 'dust';
    rover.add(dust);

    // The ore pile beside the rover: a heap and loose chunks of what the
    // drill has already pulled out of the ground. frame() scales it by
    // the rover's real extractedHere, so the pile is the tally.
    var oreMat = new THREE.MeshStandardMaterial({ color: 0xbb844e, roughness: 0.34, metalness: 0.8, emissive: 0x2a1406 });
    var pile = new THREE.Group();
    pile.position.set(2.75, -0.95, 1.05);
    var heap = new THREE.Mesh(new THREE.ConeGeometry(1.18, 0.95, 12), oreMat);
    heap.position.y = 0.42;
    pile.add(heap);
    var chunkRng = SV.Rng.makeRng(67);
    for (var ci = 0; ci < 6; ci++) {
      var chunk = new THREE.Mesh(new THREE.IcosahedronGeometry(chunkRng.range(0.16, 0.34), 0), oreMat);
      var ca = chunkRng.range(0, Math.PI * 2);
      var cd = chunkRng.range(0.55, 1.15);
      chunk.position.set(Math.cos(ca) * cd, 0.14, Math.sin(ca) * cd);
      chunk.rotation.set(chunkRng.range(0, 3), chunkRng.range(0, 3), 0);
      pile.add(chunk);
    }
    var topChunk = new THREE.Mesh(new THREE.IcosahedronGeometry(0.26, 0), oreMat);
    topChunk.position.set(0.15, 0.92, 0.1);
    pile.add(topChunk);
    pile.name = 'orePile';
    rover.add(pile);
    return rover;
  }

  // The parked-ship kit: canopy, tail fins, engine glow, nav lights and
  // landing struts. It rides on the ship but only shows on the ground —
  // in flight the ship keeps exactly the silhouette it always had.
  function buildParkKit() {
    var kit = new THREE.Group();
    var darkMat = new THREE.MeshStandardMaterial({ color: 0x10151f, roughness: 0.18, metalness: 0.7 });
    var trimMat = new THREE.MeshStandardMaterial({ color: 0xffb02e, roughness: 0.5, metalness: 0.4 });
    var canopy = new THREE.Mesh(new THREE.SphereGeometry(0.44, 14, 10), darkMat);
    canopy.scale.set(1, 0.55, 1.7);
    canopy.position.set(0, 0.58, 1.05);
    kit.add(canopy);
    [-1, 1].forEach(function (s) {
      var fin = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.95, 0.72), trimMat);
      fin.position.set(s * 0.74, 0.52, -1.32);
      fin.rotation.z = -s * 0.45;
      kit.add(fin);
      var glowDisc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.25, 0.25, 0.1, 12),
        new THREE.MeshBasicMaterial({ color: 0x7df9ff })
      );
      glowDisc.rotation.x = Math.PI / 2;
      glowDisc.position.set(s * 0.42, 0, -1.64);
      kit.add(glowDisc);
      var strut = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.06, 8), darkMat);
      strut.position.set(s * 0.8, -0.88, 0.35);
      strut.rotation.z = s * 0.4;
      kit.add(strut);
      var pad = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.36, 0.09, 10), darkMat);
      pad.position.set(s * 1.0, -1.36, 0.35);
      kit.add(pad);
    });
    var navL = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), new THREE.MeshBasicMaterial({ color: 0xff2a2a }));
    navL.position.set(-2.2, 0.05, -0.7);
    kit.add(navL);
    var navR = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 8), new THREE.MeshBasicMaterial({ color: 0x2aff5a }));
    navR.position.set(2.2, 0.05, -0.7);
    kit.add(navR);
    kit.visible = false;
    return kit;
  }

  // Procedural regolith: a light, cracked canvas texture the ground
  // material multiplies by the landed world's own colour, so every
  // surface is tinted by its planet and none of them is a flat fill.
  function groundTexture() {
    var cv = document.createElement('canvas');
    cv.width = 512; cv.height = 512;
    var ctx = cv.getContext('2d');
    ctx.fillStyle = '#d9d9d9';
    ctx.fillRect(0, 0, 512, 512);
    var rng = SV.Rng.makeRng(41);
    // Soft tonal blotches.
    for (var i = 0; i < 420; i++) {
      var g = 165 + Math.floor(rng.range(0, 70));
      ctx.fillStyle = 'rgba(' + g + ',' + g + ',' + g + ',0.16)';
      ctx.beginPath();
      ctx.arc(rng.range(0, 512), rng.range(0, 512), rng.range(6, 42), 0, Math.PI * 2);
      ctx.fill();
    }
    // Cracks: seeded random walks that branch as they thin.
    ctx.strokeStyle = 'rgba(52,52,52,0.85)';
    ctx.lineCap = 'round';
    function crack(x, y, ang, len, w) {
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.moveTo(x, y);
      var steps = Math.floor(len / 14);
      for (var s = 0; s < steps; s++) {
        ang += rng.range(-0.5, 0.5);
        x += Math.cos(ang) * 14;
        y += Math.sin(ang) * 14;
        ctx.lineTo(x, y);
        if (w > 1.2 && rng.next() < 0.16) {
          crack(x, y, ang + rng.range(0.6, 1.1) * (rng.next() < 0.5 ? 1 : -1), len * 0.45, w * 0.6);
        }
      }
      ctx.stroke();
    }
    for (var c = 0; c < 30; c++) {
      crack(rng.range(0, 512), rng.range(0, 512), rng.range(0, Math.PI * 2), rng.range(60, 190), rng.range(1.4, 3.2));
    }
    var tex = new THREE.CanvasTexture(cv);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(7, 7);
    return tex;
  }

  // One lava channel: a dark crust ribbon with a molten core ribbon
  // riding in it, both flattened tubes along the same curve.
  function lavaChannel(points, lavaMat, crustMat) {
    var grp = new THREE.Group();
    var curve = new THREE.CatmullRomCurve3(points.map(function (p) {
      return new THREE.Vector3(p[0], 0, p[1]);
    }));
    var crust = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.95, 8), crustMat);
    crust.scale.y = 0.16;
    crust.position.y = 0.02;
    grp.add(crust);
    var lava = new THREE.Mesh(new THREE.TubeGeometry(curve, 48, 0.52, 8), lavaMat);
    lava.scale.y = 0.2;
    lava.position.y = 0.1;
    grp.add(lava);
    return grp;
  }

  function init(g) {
    var canvas = document.getElementById('gl');
    var renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true });
    renderer.setClearColor(0x04060d);
    var scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x04060d, 0.0016);
    var camera = new THREE.PerspectiveCamera(55, 1, 0.1, 3000);
    scene.add(new THREE.AmbientLight(0x8899bb, 0.85));
    var sunLight = new THREE.PointLight(0xfff2cc, 1.6, 0, 0);
    sunLight.position.set(0, 14, 0);
    scene.add(sunLight);

    var rng = SV.Rng.makeRng(7);

    // Starfield: 900 seeded points on a far shell.
    var starPos = new Float32Array(900 * 3);
    for (var i = 0; i < 900; i++) {
      var th = rng.range(0, Math.PI * 2);
      var ph = Math.acos(rng.range(-1, 1));
      var rad = rng.range(500, 900);
      starPos[i * 3] = rad * Math.sin(ph) * Math.cos(th);
      starPos[i * 3 + 1] = rad * Math.cos(ph);
      starPos[i * 3 + 2] = rad * Math.sin(ph) * Math.sin(th);
    }
    var starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    var stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xcfe8ff, size: 2, sizeAttenuation: false, fog: false }));
    scene.add(stars);

    // The star and its glow.
    var sun = new THREE.Mesh(new THREE.SphereGeometry(6, 24, 18), new THREE.MeshBasicMaterial({ color: 0xffd76a }));
    scene.add(sun);
    var glow = new THREE.Mesh(new THREE.SphereGeometry(7.2, 24, 18), new THREE.MeshBasicMaterial({ color: 0xffbf3f, transparent: true, opacity: 0.35 }));
    scene.add(glow);

    // A lone moon for the landed sky: small, pale and far away — a body
    // that belongs in the sky, never on the ground. Hidden everywhere
    // except the landed scene, where frame() hangs it high over the
    // horizon in the camera's line of sight.
    var moon = new THREE.Mesh(new THREE.SphereGeometry(11, 24, 18), new THREE.MeshBasicMaterial({ color: 0xdfe9f5, fog: false }));
    moon.visible = false;
    scene.add(moon);
    var orbitLines = [];

    // Planet angles: Aurelia holds angle 0; the rest fan out seeded.
    var angles = { aurelia: 0 };
    for (var j = 1; j < SYS.PLANETS.length; j++) {
      angles[SYS.PLANETS[j].id] = 0.35 + j * 0.72 + rng.next() * 0.12;
    }

    var groups = {};
    SYS.PLANETS.forEach(function (p) {
      if (p.id === 'aurelia') return;
      var grp = new THREE.Group();
      var pos = SV.Physics.orbitPos(p, angles[p.id]);
      grp.position.set(pos.x, 0, pos.z);
      var mat = new THREE.MeshStandardMaterial({ color: p.color, roughness: 0.9, metalness: 0.05, emissive: p.color, emissiveIntensity: 0.16 });
      grp.add(new THREE.Mesh(new THREE.SphereGeometry(p.size, 26, 20), mat));
      if (p.id === 'ringward') {
        var ring = new THREE.Mesh(
          new THREE.RingGeometry(p.size * 1.4, p.size * 2.3, 48),
          new THREE.MeshBasicMaterial({ color: 0xffe9b0, transparent: true, opacity: 0.85, side: THREE.DoubleSide })
        );
        ring.rotation.x = -Math.PI / 2 + 0.35;
        grp.add(ring);
      }
      if (p.id === 'thalassa') {
        var cap = new THREE.Mesh(new THREE.SphereGeometry(p.size * 0.55, 16, 10), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.7 }));
        cap.scale.y = 0.3;
        cap.position.y = p.size * 0.84;
        grp.add(cap);
      }
      scene.add(grp);
      groups[p.id] = grp;

      // Orbit ring line.
      var pts = [];
      var rr = p.orbit * SV.Physics.SCENE_PER_ORBIT;
      for (var k = 0; k <= 72; k++) {
        var a = (k / 72) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * rr, 0, Math.sin(a) * rr));
      }
      var line = new THREE.Line(
        new THREE.BufferGeometry().setFromPoints(pts),
        new THREE.LineBasicMaterial({ color: 0x2a4a6e, transparent: true, opacity: 0.8 })
      );
      scene.add(line);
      orbitLines.push(line);
    });

    // Aurelia station: core, ring and dock arms, berthed off the star.
    var station = new THREE.Group();
    station.position.set(STATION_POS.x, STATION_POS.y, STATION_POS.z);
    var core = new THREE.Mesh(new THREE.SphereGeometry(1.3, 18, 14), new THREE.MeshStandardMaterial({ color: 0x9fd8ff, roughness: 0.35, metalness: 0.6 }));
    station.add(core);
    var sRing = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.32, 10, 28), new THREE.MeshStandardMaterial({ color: 0x6fb7d9, roughness: 0.4, metalness: 0.6 }));
    sRing.rotation.x = Math.PI / 2;
    station.add(sRing);
    scene.add(station);
    groups.aurelia = station;

    var ship = buildShip();
    var parkKit = buildParkKit();
    ship.add(parkKit);
    scene.add(ship);
    var rover = buildRover();
    rover.visible = false;
    scene.add(rover);

    // Surface terrain: a disc and a ring of rocks, shown only landed.
    var terrain = new THREE.Group();
    var groundTex = groundTexture();
    groundTex.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    var groundMat = new THREE.MeshStandardMaterial({ color: 0x4a3428, roughness: 1, map: groundTex, bumpMap: groundTex, bumpScale: 0.4 });
    var ground = new THREE.Mesh(new THREE.CircleGeometry(60, 36), groundMat);
    ground.rotation.x = -Math.PI / 2;
    terrain.add(ground);
    var rockMat = new THREE.MeshStandardMaterial({ color: 0x6e625a, roughness: 1 });
    var rockRng = SV.Rng.makeRng(11);
    for (var r = 0; r < 26; r++) {
      var rock = new THREE.Mesh(new THREE.IcosahedronGeometry(rockRng.range(0.6, 1.4), 0), rockMat);
      var ra = rockRng.range(0, Math.PI * 2);
      var rd = rockRng.range(20, 50);
      rock.position.set(Math.cos(ra) * rd, 0.4, Math.sin(ra) * rd);
      rock.rotation.set(rockRng.range(0, 3), rockRng.range(0, 3), 0);
      terrain.add(rock);
    }
    // Near rocks, close enough to read in the landed frame.
    var nearRng = SV.Rng.makeRng(31);
    for (var nr = 0; nr < 16; nr++) {
      var nrock = new THREE.Mesh(new THREE.IcosahedronGeometry(nearRng.range(0.3, 0.95), 0), rockMat);
      var na = nearRng.range(0, Math.PI * 2);
      var nd = nearRng.range(6, 19);
      nrock.position.set(Math.cos(na) * nd, nearRng.range(0.1, 0.3), Math.sin(na) * nd);
      nrock.rotation.set(nearRng.range(0, 3), nearRng.range(0, 3), 0);
      terrain.add(nrock);
    }
    // Ore glints: small bright mineral teeth in the regolith, lit with
    // the landed world's own colour (frame() sets the emissive).
    var glintMat = new THREE.MeshStandardMaterial({ color: 0x444a55, roughness: 0.3, metalness: 0.8, emissive: 0xff5a2a, emissiveIntensity: 0.85 });
    var glintGeo = new THREE.TetrahedronGeometry(0.17);
    var glintRng = SV.Rng.makeRng(23);
    for (var gi = 0; gi < 42; gi++) {
      var glint = new THREE.Mesh(glintGeo, glintMat);
      var ga = glintRng.range(0, Math.PI * 2);
      var gd = glintRng.range(3.5, 30);
      glint.position.set(Math.cos(ga) * gd, 0.12, Math.sin(ga) * gd);
      glint.rotation.set(glintRng.range(0, 3), glintRng.range(0, 3), glintRng.range(0, 3));
      var gs = glintRng.range(0.6, 1.7);
      glint.scale.set(gs, gs, gs);
      terrain.add(glint);
    }
    // Lava channels: molten runs in dark crust, with a warm light over
    // the near one. Shown only where the world's hazard says they run
    // (frame() decides) — Veskar's frame already prints "Lava flows".
    var lavaMat = new THREE.MeshBasicMaterial({ color: 0xff5a1a });
    var crustMat = new THREE.MeshStandardMaterial({ color: 0x2e160b, roughness: 1 });
    var lava = new THREE.Group();
    lava.add(lavaChannel([[-5, 11], [3, 8.2], [9.5, 9.8], [17, 7]], lavaMat, crustMat));
    lava.add(lavaChannel([[-17, -2], [-8, -5.5], [0, -4.2], [8, -6.5], [16, -4]], lavaMat, crustMat));
    var lavaLight = new THREE.PointLight(0xff6a2a, 1.1, 34, 0);
    lavaLight.position.set(2, 3, 6);
    lava.add(lavaLight);
    lava.visible = false;
    terrain.add(lava);
    // The rover's tread marks, trailing behind it along its heading
    // (the rover sits at the terrain origin, turned 0.7 like frame()).
    var trackMat = new THREE.MeshBasicMaterial({ color: 0x180d06, transparent: true, opacity: 0.46, depthWrite: false });
    var tracks = new THREE.Group();
    tracks.rotation.y = 0.7;
    [-1.05, 1.05].forEach(function (sideX) {
      for (var seg = 0; seg < 7; seg++) {
        var tread = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 1.25), trackMat);
        tread.rotation.x = -Math.PI / 2;
        tread.position.set(sideX, 0.02, -2.2 - seg * 1.65);
        tracks.add(tread);
      }
    });
    terrain.add(tracks);
    terrain.visible = false;
    scene.add(terrain);

    // The survey ping: a ring that breathes around the world the ship
    // is working — the scan, answering.
    var scanRing = new THREE.Mesh(
      new THREE.RingGeometry(2.1, 2.45, 40),
      new THREE.MeshBasicMaterial({ color: 0x7df9ff, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
    );
    scanRing.rotation.x = -Math.PI / 2;
    scene.add(scanRing);

    R = {
      renderer: renderer, scene: scene, camera: camera, canvas: canvas,
      angles: angles, groups: groups, ship: ship, rover: rover,
      sun: sun, glow: glow, moon: moon, orbitLines: orbitLines,
      terrain: terrain, groundMat: groundMat, scanRing: scanRing,
      flame: ship.getObjectByName('flame'), beam: rover.getObjectByName('beam'),
      parkKit: parkKit, lava: lava, lavaMat: lavaMat, glintMat: glintMat,
      sparks: rover.getObjectByName('sparks'), dust: rover.getObjectByName('dust'),
      boreRim: rover.getObjectByName('boreRim'), orePile: rover.getObjectByName('orePile'),
      w: 0, h: 0
    };
  }

  function setMode(g, mode) {
    g.mode = mode;
    var big = mode === 'chart';
    document.getElementById('map-panel').classList.toggle('big', big);
    var mc = document.getElementById('map-canvas');
    var size = big ? 480 : 240;
    if (mc.width !== size) { mc.width = size; mc.height = size; }
    document.getElementById('chart-overlay').style.display = big ? 'block' : 'none';
    document.getElementById('ledger-panel').style.display = mode === 'ledger' ? 'block' : 'none';
    document.getElementById('log-panel').style.display = mode === 'ledger' ? 'none' : 'flex';
    document.getElementById('counts-strip').style.display = mode === 'cover' ? 'block' : 'none';
  }

  function frame(g, t) {
    if (!R) return;
    var cw = R.canvas.clientWidth, ch = R.canvas.clientHeight;
    if (cw && (cw !== R.w || ch !== R.h)) {
      R.w = cw; R.h = ch;
      R.renderer.setSize(cw, ch, false);
      R.camera.aspect = cw / ch;
      R.camera.updateProjectionMatrix();
    }
    var ship = R.ship;
    var flame = R.flame;

    if (g.rover.deployed) {
      var lp = planetOf(g.rover.on);
      var c = worldPos(lp);
      var len = Math.hypot(c.x, c.z) || 1;
      var tx = c.x + (c.x / len) * 34;
      var tz = c.z + (c.z / len) * 34;
      R.terrain.position.set(tx, 0, tz);
      R.terrain.visible = true;
      // Standing on a world, the system's other bodies leave the
      // ground: from this low camera the world spheres and the star
      // all sit in the surface plane and read as domes sunk into the
      // rock — planets do not rest on terrain. Hide them and their
      // orbit lines; the only body in this sky is the moon, hung high
      // and far away in the camera's line of sight.
      for (var gid in R.groups) R.groups[gid].visible = false;
      R.sun.visible = false;
      R.glow.visible = false;
      R.orbitLines.forEach(function (l) { l.visible = false; });
      R.moon.position.set(tx - 195, 34, tz - 228);
      R.moon.visible = true;
      R.groundMat.color.setHex(lp.color).multiplyScalar(0.32);
      R.rover.position.set(tx, 0.95, tz);
      R.rover.rotation.y = 0.7;
      R.rover.visible = true;
      R.beam.visible = g.beamOn || g.rover.drillOn;
      // The surface dressing: the parked kit on the ship, lava only on
      // worlds whose hazard runs it, glints in the world's own colour,
      // drill sparks while the beam cuts, and the ore pile scaled by
      // what the rover has really extracted here.
      R.parkKit.visible = true;
      R.lava.visible = lp.hazard === 'Lava flows';
      if (R.lava.visible) {
        R.lavaMat.color.lerpColors(LAVA_COOL, LAVA_HOT, SV.Feel.pulse(t, 0.7));
      }
      R.glintMat.emissive.setHex(lp.color);
      var drilling = g.beamOn || g.rover.drillOn;
      R.sparks.visible = drilling;
      R.dust.visible = drilling;
      if (drilling) {
        R.sparks.material.opacity = 0.6 + 0.4 * SV.Feel.pulse(t, 9);
        R.sparks.rotation.y = t * 1.6;
        R.boreRim.material.opacity = 0.35 + 0.3 * SV.Feel.pulse(t, 2.2);
      }
      var pileScale = 0.35 + 0.65 * Math.min(1, g.rover.extractedHere / 90);
      R.orePile.scale.set(pileScale, pileScale, pileScale);
      ship.position.set(tx - 8, 1.4, tz - 4.5);
      ship.rotation.set(0, 0.7, 0);
      flame.visible = false;
      R.scanRing.visible = false;
      R.camera.position.set(tx + 9, 5, tz + 10.5);
      R.camera.lookAt(tx, 1.0, tz);
    } else {
      R.terrain.visible = false;
      R.rover.visible = false;
      R.parkKit.visible = false;
      // Back in space: every world, the star and the orbit lines are
      // in their element again, and the landed sky's moon goes away.
      for (var gid2 in R.groups) R.groups[gid2].visible = true;
      R.sun.visible = true;
      R.glow.visible = true;
      R.orbitLines.forEach(function (l) { l.visible = true; });
      R.moon.visible = false;
      var base;
      if (g.ship.target) {
        var a = worldPos(planetOf(g.ship.at));
        var b = worldPos(planetOf(g.ship.target));
        var pos = SV.Physics.legPoint(a, b, g.ship.legProgress);
        ship.position.set(pos.x, 1.2, pos.z);
        ship.lookAt(b.x, 1.2, b.z);
        flame.visible = true;
        flame.scale.set(1, 0.8 + SV.Feel.pulse(t, 7) * 0.7, 1);
        base = ship.position;
      } else {
        var hp = worldPos(planetOf(g.ship.at));
        ship.position.set(hp.x + 4.6, hp.y + 1.8, hp.z + 2.6);
        ship.lookAt(hp.x, hp.y + 0.4, hp.z);
        flame.visible = false;
        base = ship.position;
      }
      var sp = worldPos(planetOf(g.ship.at));
      R.scanRing.position.set(sp.x, 0, sp.z);
      var s = 1 + SV.Feel.pulse(t, 0.6) * 1.6;
      R.scanRing.scale.set(s, s, s);
      R.scanRing.visible = g.mode !== 'ledger';

      if (g.mode === 'chart') {
        R.camera.position.set(0, 150, 60);
        R.camera.lookAt(0, 0, 0);
      } else if (g.mode === 'ledger') {
        R.camera.position.set(STATION_POS.x + 15, 8, STATION_POS.z + 17);
        R.camera.lookAt(STATION_POS.x, STATION_POS.y, STATION_POS.z);
      } else {
        R.camera.position.set(base.x - 10.5, base.y + 5, base.z + 12.5);
        var look = g.ship.target ? worldPos(planetOf(g.ship.target)) : base;
        R.camera.lookAt(look.x, 1, look.z);
      }
    }
    R.renderer.render(R.scene, R.camera);
    window.__svTriangles = R.renderer.info.render.triangles;
  }

  // ---- the 2D star map ----

  function mapPos(p, cx, scale) {
    if (p.id === 'aurelia') return { x: cx + 7, y: cx }; // never under the sun
    var a = angleOf(p.id);
    return { x: cx + Math.cos(a) * p.orbit * scale, y: cx + Math.sin(a) * p.orbit * scale };
  }

  function drawStarMap(g) {
    var canvas = document.getElementById('map-canvas');
    if (!canvas || !R) return;
    var ctx = canvas.getContext('2d');
    var S = canvas.width;
    var big = S > 300;
    var cx = S / 2;
    var scale = (S / 2 - (big ? 46 : 16)) / 168;
    ctx.fillStyle = '#04060d';
    ctx.fillRect(0, 0, S, S);

    // Orbit rings.
    ctx.strokeStyle = 'rgba(70,120,170,0.35)';
    ctx.lineWidth = 1;
    SYS.PLANETS.forEach(function (p) {
      if (!p.orbit) return;
      ctx.beginPath();
      ctx.arc(cx, cx, p.orbit * scale, 0, Math.PI * 2);
      ctx.stroke();
    });

    // The plotted route: home, the surveyed worlds, the target.
    var route = SV.Main.routeList(g);
    ctx.strokeStyle = '#ffd76a';
    ctx.lineWidth = big ? 2 : 1.5;
    ctx.setLineDash([5, 4]);
    ctx.beginPath();
    route.forEach(function (p, i) {
      var mp = mapPos(p, cx, scale);
      if (i === 0) ctx.moveTo(mp.x, mp.y); else ctx.lineTo(mp.x, mp.y);
    });
    ctx.stroke();
    ctx.setLineDash([]);

    // The star.
    ctx.fillStyle = '#ffd76a';
    ctx.beginPath();
    ctx.arc(cx, cx, big ? 7 : 5, 0, Math.PI * 2);
    ctx.fill();
    if (big) {
      ctx.fillStyle = '#ffd76a';
      ctx.font = 'bold 10px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('KESTREL STAR', cx, cx - 12);
    }

    // Worlds: dots, survey rings, names.
    SYS.PLANETS.forEach(function (p, idx) {
      var mp = mapPos(p, cx, scale);
      ctx.fillStyle = hexCss(p.color);
      ctx.beginPath();
      ctx.arc(mp.x, mp.y, big ? 4.5 : 3, 0, Math.PI * 2);
      ctx.fill();
      if (g.surveyed.indexOf(p.id) !== -1) {
        ctx.strokeStyle = '#7dff9a';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.arc(mp.x, mp.y, (big ? 4.5 : 3) + 3, 0, Math.PI * 2);
        ctx.stroke();
      }
      if (g.ship.target === p.id) {
        ctx.strokeStyle = '#ffd76a';
        ctx.beginPath();
        ctx.arc(mp.x, mp.y, (big ? 4.5 : 3) + 6, 0, Math.PI * 2);
        ctx.stroke();
      }
      // Labels run radially outward, staggered; on the small map a
      // label that would land on the centre cluster is skipped — the
      // names live on the chart frame instead.
      var dx = mp.x - cx, dy = mp.y - cx;
      var dl = Math.hypot(dx, dy) || 1;
      var ux = dx / dl, uy = dy / dl;
      var push = (idx % 2 === 1 ? (big ? 11 : 7) : 0) + (big && p.orbit < 50 ? 9 : 0);
      var lx = mp.x + ux * ((big ? 13 : 9) + push);
      var ly = mp.y + uy * ((big ? 13 : 9) + push);
      if (!big && Math.hypot(lx - cx, ly - cx) < 40) return;
      lx = Math.max(36, Math.min(S - 36, lx));
      ly = Math.max(11, Math.min(S - 5, ly));
      ctx.font = 'bold 11px system-ui, sans-serif';
      ctx.textAlign = ux > 0.3 ? 'left' : (ux < -0.3 ? 'right' : 'center');
      // Keep the whole name on the canvas: an outward label near the
      // edge anchors back by its own measured width.
      var nameW = ctx.measureText(p.name).width;
      if (ctx.textAlign === 'left') lx = Math.min(lx, S - nameW - 4);
      if (ctx.textAlign === 'right') lx = Math.max(lx, nameW + 4);
      ctx.fillStyle = '#dff6ff';
      ctx.fillText(p.name, lx, ly);
      if (big) {
        ctx.font = '9px system-ui, sans-serif';
        ctx.fillStyle = '#9fd8e8';
        ctx.fillText(p.resource ? p.resource + ' ' + p.amount : p.kind, lx, ly + 10);
      }
    });

    // The ship: a white dot on its world, or along its leg.
    var shipMp;
    if (g.ship.target) {
      var pa = mapPos(planetOf(g.ship.at), cx, scale);
      var pb = mapPos(planetOf(g.ship.target), cx, scale);
      shipMp = { x: pa.x + (pb.x - pa.x) * g.ship.legProgress, y: pa.y + (pb.y - pa.y) * g.ship.legProgress };
    } else {
      shipMp = mapPos(planetOf(g.ship.at), cx, scale);
    }
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(shipMp.x, shipMp.y, 2.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.arc(shipMp.x, shipMp.y, 5.5, 0, Math.PI * 2);
    ctx.stroke();
  }

  return { init: init, setMode: setMode, frame: frame, drawStarMap: drawStarMap, worldPos: worldPos };
})();
