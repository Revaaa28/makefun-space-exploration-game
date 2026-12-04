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
    return rover;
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
    scene.add(ship);
    var rover = buildRover();
    rover.visible = false;
    scene.add(rover);

    // Surface terrain: a disc and a ring of rocks, shown only landed.
    var terrain = new THREE.Group();
    var groundMat = new THREE.MeshStandardMaterial({ color: 0x4a3428, roughness: 1 });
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
      terrain: terrain, groundMat: groundMat, scanRing: scanRing,
      flame: ship.getObjectByName('flame'), beam: rover.getObjectByName('beam'),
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
      R.groundMat.color.setHex(lp.color).multiplyScalar(0.32);
      R.rover.position.set(tx, 0.95, tz);
      R.rover.rotation.y = 0.7;
      R.rover.visible = true;
      R.beam.visible = g.beamOn || g.rover.drillOn;
      ship.position.set(tx - 8, 1.4, tz - 4.5);
      ship.rotation.set(0, 0.7, 0);
      flame.visible = false;
      R.scanRing.visible = false;
      R.camera.position.set(tx + 9, 5, tz + 10.5);
      R.camera.lookAt(tx, 1.0, tz);
    } else {
      R.terrain.visible = false;
      R.rover.visible = false;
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
