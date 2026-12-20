import * as THREE from '../vendor/three.module.js';
import { CFG, esc, fill, fullName, safeUrl } from './util.js';
import { makePerson, animatePerson, mat, setOutfit } from './people.js';
import * as TX from './textures.js';
import { createConcertAudio } from './audio.js';
import { createLaptop } from './laptop.js';
import { vcMaterial, isPlain, bake, concat } from './merge.js';

const $ = id => document.getElementById(id);
const ACCENT = '#00ff80';
const ROOM_R = 16;      // brain dome radius
const WALK_R = 13.8;    // how far from the centre you can walk
const EYE = 1.62;
const PLAYER_R = 0.35;

// Area centres (x, z)
const AREA = {
  desk: { x: 0, z: -9.6 },
  wood: { x: 8.2, z: -8.2 },
  running: { x: 11.6, z: 0 },
  photos: { x: -12.3, z: -2 },
  family: { x: -8.6, z: 8.4 },
  concert: { x: 3, z: 11.6 },
  center: { x: 0, z: 0 },
  telescope: { x: 9.8, z: 6.2 }
};

// Hole in the top of the brain (astronomy corner): a direction 32° from the top, above the
// telescope, and its angular radius in radians.
const HOLE_R = 0.19;
const HOLE_DIR = (() => {
  const az = Math.atan2(AREA.telescope.z, AREA.telescope.x), pol = 32 * Math.PI / 180;
  return new THREE.Vector3(Math.sin(pol) * Math.cos(az), Math.cos(pol), Math.sin(pol) * Math.sin(az));
})();
const mulberry = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const nearHole = (v, margin = 0.08) => v.clone().normalize().angleTo(HOLE_DIR) < HOLE_R + margin;

export function createWorld(container, { isTouch = false, theme = 'light', onSlow = null } = {}) {
  /* ------------------------------------------------ renderer / scene */
  const renderer = new THREE.WebGLRenderer({ antialias: !isTouch, powerPreference: 'high-performance' });
  const maxPR = Math.min(window.devicePixelRatio || 1, isTouch ? 1.5 : 2);
  let pixelRatio = maxPR;
  renderer.setPixelRatio(pixelRatio);
  renderer.setSize(container.clientWidth, container.clientHeight);
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(isTouch ? 75 : 70, container.clientWidth / container.clientHeight, 0.05, 80);
  camera.rotation.order = 'YXZ';

  const hemi = new THREE.HemisphereLight(0xfff4f6, 0xc07890, 2.4);
  scene.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 1.4);
  sun.position.set(4, 10, 6);
  scene.add(sun);

  const mix = { main: 0.75, low: 0, mid: 0, high: 0 };
  const spots = {};
  let meAvatar = null, meCollider = null;   // where my avatar goes during its daily loop: { x, z, yaw, approach: [x, z] }   // mixer settings the visitor can change
  const colliders = [];
  const interactives = [];
  const animated = [];         // { update(t, dt) }
  const people = [];
  const addBox = (cx, cz, w, d) => colliders.push({ box: true, minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2 });
  const addCircle = (x, z, r) => colliders.push({ x, z, r });
  const interactive = (obj, kind, label, extra = {}) => {
    obj.userData.interactive = { kind, label, range: 6.5, ...extra };
    interactives.push(obj);
    return obj;
  };
  const box = (w, h, d, color, x = 0, y = 0, z = 0, parent = scene) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), typeof color === 'string' ? mat(color) : color);
    m.position.set(x, y, z); parent.add(m); return m;
  };
  const cyl = (rt, rb, h, color, x = 0, y = 0, z = 0, parent = scene, seg = 14) => {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), typeof color === 'string' ? mat(color) : color);
    m.position.set(x, y, z); parent.add(m); return m;
  };
  const areaSign = (title, sub, x, z, y = 3.1) => {
    const s = TX.textSprite(title, { size: 0.5, sub, bg: 'rgba(10,30,20,0.85)', color: ACCENT });
    s.position.set(x, y, z); scene.add(s);
    animated.push({ update: t => {
      s.position.y = y + Math.sin(t * 1.3 + x) * 0.08;
      // fade out when you stand right under it, so it doesn't cover the screen
      const d = Math.hypot(camera.position.x - x, camera.position.z - z);
      s.material.opacity = THREE.MathUtils.clamp((d - 2.5) / 3, 0, 1);
      s.visible = s.material.opacity > 0.02;
    } });
    return s;
  };

  /* ------------------------------------------------ brain dome + floor */
  {
    // Geometry gives the folds some relief; the colours and outlines of the folds are
    // computed per pixel in the shader, so they stay crisp at any screen resolution.
    const geo = new THREE.SphereGeometry(ROOM_R, 160, 60, 0, Math.PI * 2, 0, Math.PI / 2);
    const pos = geo.attributes.position, n = new THREE.Vector3();
    const fold = v => 0.55 * Math.sin(v.x * 13 + Math.sin(v.z * 9) * 1.6) * Math.cos(v.z * 12 + Math.sin(v.y * 10) * 1.4)
      + 0.25 * Math.sin(v.y * 22 + v.x * 7);
    for (let i = 0; i < pos.count; i++) {
      n.fromBufferAttribute(pos, i).normalize();
      const r = ROOM_R + fold(n) * 0.3;
      pos.setXYZ(i, n.x * r, n.y * r, n.z * r);
    }
    geo.computeVertexNormals();
    const brainMat = new THREE.MeshLambertMaterial({ color: '#ffffff', side: THREE.BackSide });
    const uni = {
      uRidge: { value: new THREE.Color('#f5aabd') },
      uGroove: { value: new THREE.Color('#e3869f') },
      uLine: { value: new THREE.Color('#a8445f') },
      uHoleDir: { value: HOLE_DIR },
      uHoleR: { value: HOLE_R }
    };
    brainMat.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, uni);
      sh.vertexShader = sh.vertexShader
        .replace('#include <common>', '#include <common>\nvarying vec3 vDir;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvDir = normalize(position);');
      sh.fragmentShader = sh.fragmentShader
        .replace('#include <common>', `#include <common>
          varying vec3 vDir;
          uniform vec3 uRidge, uGroove, uLine, uHoleDir;
          uniform float uHoleR;
          float fold(vec3 v) {
            return 0.55 * sin(v.x * 13.0 + sin(v.z * 9.0) * 1.6) * cos(v.z * 12.0 + sin(v.y * 10.0) * 1.4)
                 + 0.25 * sin(v.y * 22.0 + v.x * 7.0);
          }`)
        .replace('#include <color_fragment>', `
          vec3 nd = normalize(vDir);
          // torn hole that shows the night sky: ragged edge with a dark rim
          vec3 ht1 = normalize(cross(uHoleDir, vec3(0.0, 1.0, 0.0)));
          vec3 ht2 = cross(uHoleDir, ht1);
          float ha = atan(dot(nd, ht2), dot(nd, ht1));
          float hEdge = uHoleR + 0.014 * sin(ha * 7.0) + 0.009 * sin(ha * 13.0 + 1.3) + 0.005 * sin(ha * 23.0);
          float hTh = acos(clamp(dot(nd, uHoleDir), -1.0, 1.0));
          if (hTh < hEdge) discard;
          float rim = 1.0 - smoothstep(0.022, 0.022 + fwidth(hTh) * 1.5, hTh - hEdge);
          float d = fold(nd);
          float aa = fwidth(d) + 1e-4;
          vec3 col = mix(uGroove, uRidge, smoothstep(-aa, aa, d - 0.12));
          // dark outline along the folds
          float line = 1.0 - smoothstep(0.035, 0.035 + aa * 1.5, abs(d + 0.25));
          col = mix(col, uLine, line);
          col = mix(col, uLine * 0.7, rim);
          diffuseColor.rgb *= col;`);
    };
    scene.add(new THREE.Mesh(geo, brainMat));

    // floor
    const S = 34, W = 2048;
    const toPx = (x, z) => [(x + S / 2) / S * W, (z + S / 2) / S * W];
    const floorTex = TX.canvasTex(W, W, g => {
      g.fillStyle = '#e59aae'; g.fillRect(0, 0, W, W);
      g.strokeStyle = 'rgba(160,60,90,0.18)'; g.lineWidth = 10;
      for (let r = 80; r < W / 2; r += 110) { g.beginPath(); g.arc(W / 2, W / 2, r, 0, 7); g.stroke(); }
    });
    const floor = new THREE.Mesh(new THREE.CircleGeometry(ROOM_R + 1, 72), new THREE.MeshLambertMaterial({ map: floorTex }));
    floor.rotation.x = -Math.PI / 2;
    scene.add(floor);
  }

  /* ------------------------------------------------ neurons on the ceiling (accent green) */
  {
    const pts = [];
    for (let i = 0; i < 34; i++) {
      const th = Math.random() * Math.PI * 2, ph = 0.15 + Math.random() * 0.95;
      const v = new THREE.Vector3(Math.sin(ph) * Math.cos(th), Math.cos(ph), Math.sin(ph) * Math.sin(th));
      if (nearHole(v, 0.12)) { i--; continue; }
      pts.push(v.multiplyScalar(ROOM_R - 1.1));
    }
    const nodeGeo = new THREE.SphereGeometry(0.16, 8, 6), nodeMat = new THREE.MeshBasicMaterial({ color: ACCENT });
    pts.forEach(p => { const m = new THREE.Mesh(nodeGeo, nodeMat); m.position.copy(p); scene.add(m); });
    const links = [];
    for (let i = 0; i < pts.length; i++) for (let j = i + 1; j < pts.length; j++)
      if (pts[i].distanceTo(pts[j]) < 5.2 && !nearHole(pts[i].clone().add(pts[j]), 0.1)) links.push([pts[i], pts[j]]);
    const lg = new THREE.BufferGeometry().setFromPoints(links.flat());
    scene.add(new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: ACCENT, transparent: true, opacity: 0.45 })));
    const pulseGeo = new THREE.SphereGeometry(0.1, 6, 4), pulseMat = new THREE.MeshBasicMaterial({ color: '#eafff3' });
    for (let k = 0; k < 14 && links.length; k++) {
      const m = new THREE.Mesh(pulseGeo, pulseMat); m.userData.dynamic = true; scene.add(m);
      let link = links[(Math.random() * links.length) | 0], s = Math.random();
      const speed = 0.25 + Math.random() * 0.4;
      animated.push({ update: (t, dt) => {
        s += dt * speed;
        if (s >= 1) { s = 0; link = links[(Math.random() * links.length) | 0]; }
        m.position.lerpVectors(link[0], link[1], s);
      } });
    }
  }

  /* ------------------------------------------------ ASTRONOMY: night sky behind the hole + telescope */
  // scope = what the telescope looks at; filled in below, used by the "look through" view
  const scope = { on: false, eye: new THREE.Vector3(), aim: new THREE.Vector3(), yaw: 0, pitch: 0, baseYaw: 0, basePitch: 0, maxOff: 0.16 };
  {
    const sky = new THREE.Group(); sky.userData.dynamic = true; scene.add(sky);
    const SKY_R = 62;
    // deep blue gradient dome far outside the brain (only visible through the hole)
    const skyTex = TX.canvasTex(16, 256, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, '#050816'); gr.addColorStop(0.5, '#0b1433'); gr.addColorStop(1, '#1b2a5c');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    });
    sky.add(new THREE.Mesh(new THREE.SphereGeometry(SKY_R, 32, 16), new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, depthWrite: false, fog: false })));

    // round, crisp star sprites (pixel-sized, so they stay sharp when zoomed in)
    const dot = TX.canvasTex(32, 32, (g, w) => { g.fillStyle = '#fff'; g.beginPath(); g.arc(w / 2, w / 2, w / 2 - 1, 0, 7); g.fill(); });
    const tint = ['#ffffff', '#fff4dc', '#dce8ff', '#ffe0c0', '#cfe0ff'];
    const starLayer = (n, size, dirFn) => {
      const pos = [], col = [], c = new THREE.Color();
      for (let i = 0; i < n; i++) {
        const v = dirFn();
        pos.push(v.x * (SKY_R - 2), v.y * (SKY_R - 2), v.z * (SKY_R - 2));
        c.set(tint[(Math.random() * tint.length) | 0]).multiplyScalar(0.55 + Math.random() * 0.45);
        col.push(c.r, c.g, c.b);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
      const pts = new THREE.Points(geo, new THREE.PointsMaterial({ size, sizeAttenuation: false, map: dot, alphaTest: 0.5, vertexColors: true, fog: false }));
      pts.frustumCulled = false; sky.add(pts); return pts;
    };
    const anyDir = () => { const v = new THREE.Vector3(Math.random() * 2 - 1, Math.random() * 1.1 - 0.1, Math.random() * 2 - 1); return v.lengthSq() > 1 || v.lengthSq() < 0.01 ? anyDir() : v.normalize(); };
    starLayer(2600, 1.6, anyDir);
    starLayer(500, 2.6, anyDir);

    // telescope on its tripod, aimed at the middle of the hole
    const { x: tx, z: tz } = AREA.telescope;
    const tel = new THREE.Group(); tel.position.set(tx, 0, tz); scene.add(tel);
    const head = new THREE.Vector3(0, 1.3, 0);
    for (let k = 0; k < 3; k++) {   // tripod legs
      const a = k * Math.PI * 2 / 3 + 0.3, foot = new THREE.Vector3(Math.cos(a) * 0.5, 0, Math.sin(a) * 0.5);
      const len = foot.distanceTo(head);
      const leg = cyl(0.025, 0.035, len, '#2b2b33', 0, 0, 0, tel, 8);
      leg.position.copy(head).add(foot).multiplyScalar(0.5);
      leg.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), head.clone().sub(foot).normalize());
      cyl(0.04, 0.04, 0.03, '#111', foot.x, 0.015, foot.z, tel, 8);
    }
    cyl(0.12, 0.1, 0.12, '#3a3a44', 0, 1.3, 0, tel);
    box(0.07, 0.22, 0.12, '#55555f', 0, 1.45, 0, tel);
    const target = HOLE_DIR.clone().multiplyScalar(ROOM_R);
    const pivot = new THREE.Vector3(tx, 1.55, tz);
    const u = target.clone().sub(pivot).normalize();
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), u);
    const tube = new THREE.Group(); tube.position.set(0, 1.55, 0); tube.quaternion.copy(q); tel.add(tube);
    cyl(0.1, 0.1, 1.5, '#f2f2f0', 0, 0.25, 0, tube, 20);           // main tube
    cyl(0.125, 0.125, 0.42, '#1d1d24', 0, 1.0, 0, tube, 20);        // dew shield
    cyl(0.112, 0.112, 0.06, '#c8a04a', 0, -0.25, 0, tube, 20);      // gold ring
    cyl(0.07, 0.09, 0.16, '#1d1d24', 0, -0.58, 0, tube, 14);        // focuser
    box(0.11, 0.11, 0.11, '#2b2b33', 0, -0.7, 0, tube);             // star diagonal
    const ep = cyl(0.035, 0.035, 0.16, '#111', 0, -0.7, 0.12, tube, 10); ep.rotation.x = Math.PI / 2; // eyepiece
    cyl(0.03, 0.03, 0.5, '#1d1d24', 0.15, 0.35, 0, tube, 10);      // finder scope
    const lensM = new THREE.MeshBasicMaterial({ color: '#2c4fa8' });
    const lens = cyl(0.1, 0.1, 0.01, lensM, 0, 1.2, 0, tube, 20);
    interactive(tel, 'telescope', 'Telescope: look through it');
    addCircle(tx, tz, 0.55);
    areaSign('Astronomy', 'look through the telescope', tx - 0.3, tz - 0.3, 2.9);

    // where the telescope looks: from the top of the tube, along its axis
    scope.eye.copy(pivot).addScaledVector(u, 1.3);
    scope.aim.copy(u);
    scope.baseYaw = Math.atan2(-u.x, -u.z);
    scope.basePitch = Math.asin(u.y);
    // how far you can pan before the hole's edge fills the view
    scope.maxOff = Math.atan((HOLE_R * ROOM_R * 0.8) / target.distanceTo(scope.eye));

    // things to find through the telescope: Saturn in the middle, the Moon and a star cluster nearby
    const along = (yawOff, pitchOff, dist) => {
      const yaw = scope.baseYaw + yawOff, pitch = scope.basePitch + pitchOff;
      return new THREE.Vector3(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(dist).add(scope.eye);
    };
    const satTex = TX.canvasTex(256, 128, (g, w, h) => {
      const bands = ['#e9d3a1', '#d9b97a', '#f0dfb5', '#c99f62', '#e6cc95', '#b98d55', '#efe0bb', '#d6b37a'];
      for (let i = 0; i < 16; i++) { g.fillStyle = bands[i % bands.length]; g.fillRect(0, i * h / 16, w, h / 16 + 1); }
    });
    const saturn = new THREE.Group(); saturn.position.copy(along(0, 0, 52)); sky.add(saturn);
    saturn.add(new THREE.Mesh(new THREE.SphereGeometry(0.75, 32, 20), new THREE.MeshBasicMaterial({ map: satTex, fog: false })));
    const ringTex = TX.canvasTex(256, 8, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, w, 0);
      gr.addColorStop(0, 'rgba(210,190,150,0.0)'); gr.addColorStop(0.05, 'rgba(210,190,150,0.9)'); gr.addColorStop(0.45, 'rgba(236,220,180,1)');
      gr.addColorStop(0.55, 'rgba(20,20,30,0.15)'); gr.addColorStop(0.62, 'rgba(225,205,165,0.95)'); gr.addColorStop(0.95, 'rgba(200,180,140,0.8)'); gr.addColorStop(1, 'rgba(200,180,140,0)');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
    });
    const ringGeo = new THREE.RingGeometry(1.0, 1.75, 96, 1);
    { // map texture u along the radius
      const p = ringGeo.attributes.position, uv = ringGeo.attributes.uv;
      for (let i = 0; i < p.count; i++) uv.setXY(i, (Math.hypot(p.getX(i), p.getY(i)) - 1.0) / 0.75, 0.5);
    }
    const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ map: ringTex, side: THREE.DoubleSide, alphaTest: 0.35, fog: false }));
    saturn.lookAt(scope.eye); ring.rotation.x = Math.PI / 2 - 0.42; ring.rotation.y = 0.25; saturn.add(ring); saturn.scale.setScalar(0.62);

    const moonTex = TX.canvasTex(512, 256, (g, w, h) => {
      g.fillStyle = '#d8d8d2'; g.fillRect(0, 0, w, h);
      const rnd = mulberry(7);
      g.fillStyle = '#b4b4ae';
      for (let i = 0; i < 9; i++) { g.beginPath(); g.ellipse(rnd() * w, h * 0.2 + rnd() * h * 0.6, 20 + rnd() * 50, 14 + rnd() * 30, rnd() * 3, 0, 7); g.fill(); }
      for (let i = 0; i < 70; i++) {
        const x = rnd() * w, y = rnd() * h, r = 2 + rnd() * 9;
        g.fillStyle = '#a8a8a2'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
        g.fillStyle = '#ecece6'; g.beginPath(); g.arc(x - r * 0.25, y - r * 0.25, r * 0.6, 0, 7); g.fill();
      }
    });
    const moon = new THREE.Mesh(new THREE.SphereGeometry(1.5, 40, 24), new THREE.MeshBasicMaterial({ map: moonTex, fog: false }));
    moon.position.copy(along(0.12, 0.05, 56)); moon.lookAt(scope.eye); sky.add(moon);

    // a dense little star cluster next to Saturn, only really visible through the telescope
    const cdir = along(-0.09, -0.06, 1).sub(scope.eye).normalize();
    starLayer(260, 1.6, () => {
      const v = cdir.clone().add(new THREE.Vector3((Math.random() - 0.5), (Math.random() - 0.5), (Math.random() - 0.5)).multiplyScalar(0.07 * Math.random()));
      return v.normalize();
    });

    animated.push({ update: t => { lensM.color.setHSL(0.6, 0.6, 0.3 + 0.05 * Math.sin(t * 2)); } });
  }

  /* ------------------------------------------------ people helper */
  const SPOTS = {
    desk: [[-2.4, -7.7], [2.5, -7.8], [-4.0, -7.5], [-3.4, -11.6], [2.6, -11.9], [-1.2, -12.2]],
    running: [[10.0, 2.2], [10.0, -2.3], [9.0, 0.9]],
    photos: [[-10.6, -5.0], [-10.5, 1.1], [-9.6, -5.6]],
    wood: [[10.2, -6.0], [6.2, -9.4]],
    family: [[-7.0, 7.0], [-9.9, 6.8], [-6.6, 9.4], [-10.3, 9.6]],
    concert: [[-0.8, 7.2], [6.8, 7.6], [-0.5, 9.0]],
    center: [[2.5, 1.8], [-2.5, 2.2], [-1.5, -3.5], [3.2, -2.8]]
  };
  const used = {};
  const facing = (o, tx, tz) => { o.rotation.y = Math.atan2(tx - o.position.x, tz - o.position.z); };
  function placePerson(p, area, opts) {
    const a = SPOTS[area] ? area : 'center';
    used[a] = (used[a] || 0);
    const spots = SPOTS[a];
    let x, z;
    if (used[a] < spots.length) [x, z] = spots[used[a]];
    else { const ang = Math.random() * 6.28; x = AREA[a].x * 0.8 + Math.cos(ang) * 2.5; z = AREA[a].z * 0.8 + Math.sin(ang) * 2.5; }
    used[a]++;
    const pers = makePerson(p, opts);
    pers.position.set(x, 0, z);
    // look half-way between the area and the room centre
    facing(pers, AREA[a].x * 0.45, AREA[a].z * 0.45);
    scene.add(pers);
    if (pers.userData.interactive) interactives.push(pers);
    people.push(pers);
    addCircle(x, z, 0.3);
    return pers;
  }

  /* ------------------------------------------------ DESK + LAPTOP + CV */
  let screenTex;
  {
    const { x, z } = AREA.desk;
    const wood = '#8a5a3c';
    box(2.6, 0.06, 1.2, wood, x, 0.75, z);
    for (const [dx, dz] of [[-1.22, -0.52], [1.22, -0.52], [-1.22, 0.52], [1.22, 0.52]]) box(0.06, 0.75, 0.06, '#5d3b26', x + dx, 0.375, z + dz);
    addBox(x, z, 2.7, 1.3);

    // laptop (screen faces the chair on the north side, the lid's back faces the visitors)
    const lap = new THREE.Group();
    lap.position.set(x, 0.78, z + 0.05);
    lap.rotation.y = Math.PI;
    lap.scale.setScalar(1.7);
    scene.add(lap);
    box(0.36, 0.018, 0.25, '#cbc8c1', 0, 0.009, 0, lap);
    box(0.32, 0.002, 0.13, '#2b2d33', 0, 0.019, 0.02, lap);   // keyboard
    const hinge = new THREE.Group(); hinge.position.set(0, 0.018, -0.125); hinge.rotation.x = -0.28; lap.add(hinge);
    box(0.36, 0.24, 0.01, '#cbc8c1', 0, 0.12, 0, hinge);
    screenTex = TX.laptopScreenTex();
    const screen = new THREE.Mesh(new THREE.PlaneGeometry(0.33, 0.21), new THREE.MeshBasicMaterial({ map: screenTex }));
    screen.position.set(0, 0.125, 0.0056); hinge.add(screen);
    const back = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.24), new THREE.MeshLambertMaterial({ map: TX.laptopBackTex() }));
    back.position.set(0, 0.12, -0.0056); back.rotation.y = Math.PI; hinge.add(back);
    interactive(lap, 'laptop', `Laptop: chat with ${CFG.chat?.botName || 'the assistant'} or send me an email`);

    // CV paper
    const cv = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.42), new THREE.MeshLambertMaterial({ map: TX.paperTex() }));
    cv.rotation.x = -Math.PI / 2; cv.rotation.z = 0.25; cv.position.set(x + 0.85, 0.785, z + 0.2);
    scene.add(cv);
    interactive(cv, 'cv', 'My CV: open or download');

    // mug, lamp, plant, chair
    cyl(0.05, 0.045, 0.11, ACCENT, x - 0.75, 0.835, z + 0.15);
    cyl(0.1, 0.12, 0.03, '#333', x - 1.0, 0.795, z - 0.35);
    const arm = cyl(0.015, 0.015, 0.5, '#333', x - 1.0, 1.05, z - 0.35); arm.rotation.z = 0.25;
    const shade = cyl(0.05, 0.14, 0.14, ACCENT, x - 0.9, 1.3, z - 0.35); shade.rotation.z = -0.4;
    cyl(0.12, 0.09, 0.2, '#c96a4b', x + 1.05, 0.88, z - 0.35);
    const leaves = new THREE.Mesh(new THREE.IcosahedronGeometry(0.2, 0), mat('#3c9a5f', { flatShading: true }));
    leaves.position.set(x + 1.05, 1.1, z - 0.35); scene.add(leaves);
    box(0.5, 0.06, 0.5, '#2b2d33', x, 0.48, z - 1.0);
    box(0.5, 0.6, 0.06, '#2b2d33', x, 0.8, z - 1.25);
    cyl(0.03, 0.03, 0.45, '#555', x, 0.225, z - 1.0);
    addCircle(x, z - 1.0, 0.35);
    spots.desk = { x, z: z - 1.0, yaw: 0, anim: 'type', approach: [[-1.8, z + 1.6], [-1.8, z - 1.0]] };

    areaSign('Work', 'click the laptop · CV on the desk', x, z, 3.0);
    // ---- server room (my projects): 2 rows x 5 tall racks facing a cold aisle,
    //      spaghetti cabling, one server pulled out with an Alveo U55C inside ----
    {
      const RW = 0.72, RH = 2.3, RD = 1.1, N = 5;
      const z0 = z - 2.0;                         // first rack centre (z), racks go towards +z
      const rows = [{ x: -5.1, face: -1 }, { x: -7.7, face: 1 }];   // face: +1 = front looks +x
      const racks = new THREE.Group(); scene.add(racks);
      const frontTex = TX.rackFrontTex();
      const leds = [];
      const cableCols = ['#3fa9ff', '#ffd21f', '#ff3b30', '#2ee66b', '#ff8c1a', '#f2f2f2', '#b36bff', '#3cf0e0'];
      const cableMats = cableCols.map(c => mat(c));
      // a messy cable: random droopy curve between two points on a rack face
      const cable = (parent, a, b, sag, col) => {
        const mid = a.clone().lerp(b, 0.5); mid.y -= sag; mid.z += 0.05 + Math.random() * 0.12;
        const curve = new THREE.CatmullRomCurve3([a, a.clone().lerp(mid, 0.5).add(new THREE.Vector3((Math.random() - 0.5) * 0.1, 0, 0.04)), mid, b]);
        parent.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.007, 5), cableMats[col % cableMats.length]));
      };
      rows.forEach((row, ri) => {
        for (let k = 0; k < N; k++) {
          const rz = z0 + k * RW;
          const r = new THREE.Group(); r.position.set(row.x, 0, rz); r.rotation.y = row.face * Math.PI / 2; racks.add(r); // local +z = front
          box(RW, RH, RD, '#16171a', 0, RH / 2, 0, r);
          box(RW + 0.02, 0.05, RD + 0.02, '#26282c', 0, RH + 0.02, 0, r);
          const front = new THREE.Mesh(new THREE.PlaneGeometry(RW - 0.06, RH - 0.1), new THREE.MeshLambertMaterial({ map: frontTex }));
          front.position.set(0, RH / 2, RD / 2 + 0.001); r.add(front);
          for (let i = 0; i < 16; i++) {
            const led = new THREE.Object3D();   // marker; all LEDs are drawn by two instanced meshes below
            led.position.set(RW / 2 - 0.09, 0.15 + i * 0.13, RD / 2 + 0.004); led.userData.blue = i % 4 === 0; r.add(led); leds.push(led);
          }
          // spaghetti: patch cables looping across the front
          const F = RD / 2 + 0.01;
          for (let c = 0; c < 9; c++) {
            const y1 = 0.3 + Math.random() * (RH - 0.5), y2 = 0.3 + Math.random() * (RH - 0.5);
            cable(r, new THREE.Vector3(-RW / 2 + 0.06 + Math.random() * 0.25, y1, F), new THREE.Vector3(RW / 2 - 0.06 - Math.random() * 0.25, y2, F), 0.15 + Math.random() * 0.35, c + k);
          }
          // the pulled-out server: front row, middle rack
          if (ri === 0 && k === 2) {
            box(RW - 0.06, 0.09, 0.01, '#050506', 0, 1.2, RD / 2 + 0.003, r);
            const srv = new THREE.Group(); srv.position.set(0, 1.2, RD / 2 + 0.36); r.add(srv);
            const SW = RW - 0.14;
            box(SW, 0.012, 0.75, '#9aa0a8', 0, -0.038, 0, srv);
            for (const sx of [-SW / 2, SW / 2]) box(0.01, 0.085, 0.75, '#9aa0a8', sx, 0, 0, srv);
            box(SW, 0.085, 0.01, '#d9dce1', 0, 0, 0.375, srv);
            for (const sx of [-SW / 2 - 0.012, SW / 2 + 0.012]) box(0.012, 0.03, 1.25, '#6d727a', sx, -0.02, -0.3, srv);
            box(SW - 0.04, 0.004, 0.5, '#1f6b3a', 0, -0.03, -0.08, srv);
            for (let i = 0; i < 7; i++) cyl(0.03, 0.03, 0.04, '#222', -SW / 2 + 0.06 + i * (SW - 0.12) / 6, 0.005, 0.22, srv, 12).rotation.x = Math.PI / 2;
            box(0.12, 0.012, 0.1, '#b0b5bc', -0.12, -0.02, -0.08, srv);
            for (let i = 0; i < 8; i++) box(0.006, 0.03, 0.12, '#2b2d33', 0.03 + i * 0.016, -0.01, -0.08, srv);
            const card = new THREE.Group(); card.position.set(0.1, 0.008, -0.24); card.scale.setScalar(1.4); srv.add(card);
            box(0.17, 0.004, 0.112, '#1c5a2e', 0, -0.012, 0, card);
            card.add(new THREE.Mesh(new THREE.BoxGeometry(0.168, 0.018, 0.11), [mat('#111'), mat('#111'), new THREE.MeshLambertMaterial({ map: TX.alveoTex() }), mat('#111'), mat('#111'), mat('#111')]));
            box(0.004, 0.022, 0.112, '#c0c4ca', 0.088, 0, 0, card);
            interactive(srv, 'servers', 'Pulled-out server with an Alveo U55C: my projects');
            addBox(row.x - 0.95, rz, 0.75, 0.6);
          }
        }
        addBox(row.x, z0 + (N - 1) * RW / 2, RD + 0.05, N * RW + 0.05);
      });
      // blinking LEDs: one instanced mesh per colour (2 draw calls for all of them)
      racks.updateMatrixWorld(true);
      const ledGeo = new THREE.BoxGeometry(0.014, 0.014, 0.004), zero = new THREE.Matrix4().makeScale(0, 0, 0);
      const ledSets = [false, true].map(blue => {
        const list = leds.filter(l => l.userData.blue === blue);
        const im = new THREE.InstancedMesh(ledGeo, new THREE.MeshBasicMaterial({ color: blue ? '#3fa9ff' : ACCENT }), list.length);
        list.forEach((l, i) => im.setMatrixAt(i, l.matrixWorld));
        im.userData.dynamic = true; im.frustumCulled = false; scene.add(im);
        return { im, list };
      });
      let ledT = 0;
      animated.push({ update: (t, dt) => {
        ledT += dt; if (ledT < 0.15) return; ledT = 0;
        for (const { im, list } of ledSets) { list.forEach((l, i) => im.setMatrixAt(i, Math.random() > 0.35 ? l.matrixWorld : zero)); im.instanceMatrix.needsUpdate = true; }
      } });
      interactive(racks, 'servers', 'Server racks: my projects');
      areaSign('Projects', 'click the servers', -6.4, z0 + 1.4, 3.1);
    }

    // ---- small electronics lab on the other side of the desk (decoration only) ----
    {
      const lx = x + 4.3, lz = z;
      const lab = new THREE.Group(); lab.position.set(lx, 0, lz); lab.rotation.y = -Math.PI / 2; scene.add(lab); // front faces -x (the desk)
      // bench with a blue ESD mat and a shelf
      box(2.4, 0.06, 0.85, '#d9dce1', 0, 0.88, 0, lab);
      box(2.3, 0.005, 0.75, '#3d7ea6', 0, 0.913, 0.02, lab);
      for (const [dx, dz] of [[-1.15, -0.38], [1.15, -0.38], [-1.15, 0.38], [1.15, 0.38]]) box(0.05, 0.88, 0.05, '#6d727a', dx, 0.44, dz, lab);
      for (const dx of [-1.15, 1.15]) box(0.05, 0.7, 0.05, '#6d727a', dx, 1.26, -0.38, lab);
      box(2.4, 0.04, 0.4, '#d9dce1', 0, 1.6, -0.22, lab);
      // oscilloscope on the bench, with a live waveform
      const osc = new THREE.Group(); osc.position.set(-0.55, 0.915, -0.15); lab.add(osc);
      box(0.42, 0.24, 0.16, '#d4d0c8', 0, 0.12, 0, osc);
      const scopeTex = TX.canvasTex(256, 160, () => {});
      const drawScope = t => {
        const g = scopeTex.userData.canvas.getContext('2d');
        g.fillStyle = '#071a12'; g.fillRect(0, 0, 256, 160);
        g.strokeStyle = 'rgba(120,200,160,0.25)'; g.lineWidth = 1;
        for (let i = 1; i < 10; i++) { g.beginPath(); g.moveTo(i * 25.6, 0); g.lineTo(i * 25.6, 160); g.stroke(); }
        for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(0, i * 20); g.lineTo(256, i * 20); g.stroke(); }
        g.lineWidth = 2.5;
        g.strokeStyle = '#ffe14d'; g.beginPath();
        for (let px = 0; px <= 256; px += 2) g.lineTo(px, 55 + Math.sin(px * 0.08 + t * 6) * 28);
        g.stroke();
        g.strokeStyle = '#3fd9ff'; g.beginPath();
        for (let px = 0; px <= 256; px += 2) g.lineTo(px, 118 + (Math.sin(px * 0.05 + t * 3) > 0 ? -16 : 16));
        g.stroke();
        scopeTex.needsUpdate = true;
      };
      drawScope(0);
      const scr = new THREE.Mesh(new THREE.PlaneGeometry(0.22, 0.14), new THREE.MeshBasicMaterial({ map: scopeTex }));
      scr.position.set(-0.07, 0.13, 0.081); osc.add(scr);
      for (let i = 0; i < 6; i++) cyl(0.012, 0.012, 0.015, i % 2 ? '#e0b84a' : '#333', 0.1 + (i % 2) * 0.05, 0.2 - Math.floor(i / 2) * 0.05, 0.085, osc, 10).rotation.x = Math.PI / 2;
      for (let i = 0; i < 4; i++) cyl(0.008, 0.008, 0.012, ['#ffe14d', '#3fd9ff', '#ff4fd8', '#2ee66b'][i], -0.15 + i * 0.05, 0.03, 0.085, osc, 8).rotation.x = Math.PI / 2;
      let scopeT = 0;
      animated.push({ update: (t, dt) => { scopeT += dt; if (scopeT > 0.1) { scopeT = 0; drawScope(t); } } });
      // probe leads from the scope to a PCB
      const probe = (from, to, col) => {
        const c = new THREE.CatmullRomCurve3([from, from.clone().add(new THREE.Vector3(0.05, -0.04, 0.12)), to.clone().add(new THREE.Vector3(-0.05, 0.05, 0)), to]);
        lab.add(new THREE.Mesh(new THREE.TubeGeometry(c, 16, 0.004, 5), mat(col)));
      };
      probe(new THREE.Vector3(-0.7, 0.945, -0.06), new THREE.Vector3(-0.2, 0.93, 0.18), '#ffe14d');
      probe(new THREE.Vector3(-0.65, 0.945, -0.06), new THREE.Vector3(-0.12, 0.93, 0.22), '#3fd9ff');
      // instruments on the shelf: bench power supply, function generator, multimeter
      const psu = new THREE.Group(); psu.position.set(-0.6, 1.62, -0.22); lab.add(psu);
      box(0.3, 0.16, 0.25, '#2b2d33', 0, 0.08, 0, psu);
      box(0.1, 0.04, 0.005, '#ff3b30', -0.07, 0.11, 0.126, psu); box(0.1, 0.04, 0.005, '#2ee66b', 0.07, 0.11, 0.126, psu);
      for (const dx of [-0.07, 0.07]) cyl(0.015, 0.015, 0.02, '#ccc', dx, 0.045, 0.13, psu, 10).rotation.x = Math.PI / 2;
      const fg = new THREE.Group(); fg.position.set(0.05, 1.62, -0.22); lab.add(fg);
      box(0.36, 0.12, 0.25, '#e4e2dd', 0, 0.06, 0, fg);
      box(0.14, 0.06, 0.005, '#4fc3ff', -0.08, 0.07, 0.126, fg);
      for (let i = 0; i < 5; i++) box(0.025, 0.02, 0.01, '#555', 0.04 + i * 0.03, 0.04, 0.127, fg);
      const dmm = new THREE.Group(); dmm.position.set(0.55, 1.62, -0.15); dmm.rotation.x = -0.25; lab.add(dmm);
      box(0.1, 0.18, 0.04, '#f2c12e', 0, 0.09, 0, dmm);
      box(0.07, 0.04, 0.005, '#9fb59a', 0, 0.14, 0.021, dmm);
      cyl(0.025, 0.025, 0.012, '#222', 0, 0.075, 0.022, dmm, 12).rotation.x = Math.PI / 2;
      // PCBs on the mat
      const pcb = (px, pz, w, d, col, rot) => {
        const b = new THREE.Group(); b.position.set(px, 0.92, pz); b.rotation.y = rot; lab.add(b);
        box(w, 0.004, d, col, 0, 0, 0, b);
        for (let i = 0; i < 6; i++) box(0.02 + Math.random() * 0.03, 0.006, 0.02 + Math.random() * 0.02, i % 3 ? '#1a1a1a' : '#c0c4ca', (Math.random() - 0.5) * (w - 0.05), 0.005, (Math.random() - 0.5) * (d - 0.05), b);
        box(w * 0.8, 0.008, 0.012, '#222', 0, 0.006, d / 2 - 0.01, b);   // header pins
      };
      pcb(-0.15, 0.2, 0.18, 0.12, '#1f6b3a', 0.2);
      pcb(0.25, 0.1, 0.12, 0.08, '#1f3d8a', -0.4);
      pcb(0.5, 0.25, 0.1, 0.1, '#1f6b3a', 0.7);
      // soldering station + iron
      box(0.14, 0.08, 0.12, '#c0392b', 0.85, 0.955, -0.2, lab);
      box(0.06, 0.02, 0.005, '#ff3b30', 0.85, 0.97, -0.139, lab);
      const iron = cyl(0.008, 0.004, 0.2, '#333', 0.8, 0.96, 0.05, lab, 8); iron.rotation.z = Math.PI / 2.3; iron.rotation.y = 0.5;
      // smart glasses taken apart: front frame, lenses, temple arms, flex PCB, battery, screws, screwdriver
      const gl = new THREE.Group(); gl.position.set(0.2, 0.918, -0.12); gl.rotation.y = 0.15; lab.add(gl);
      const rim = new THREE.TorusGeometry(0.028, 0.004, 6, 20);
      for (const dx of [-0.033, 0.033]) { const r = new THREE.Mesh(rim, mat('#151515')); r.rotation.x = -Math.PI / 2; r.position.set(dx, 0.004, 0); gl.add(r); }
      box(0.012, 0.005, 0.005, '#151515', 0, 0.004, -0.02, gl);
      const lensM = new THREE.MeshLambertMaterial({ color: '#bfe7ff', transparent: true, opacity: 0.6 });
      for (const [dx, dz] of [[-0.03, 0.08], [0.05, 0.09]]) { const l = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.003, 20), lensM); l.position.set(dx, 0.002, dz); gl.add(l); }
      for (const [dx, dz, ry] of [[-0.12, -0.02, 0.4], [0.13, 0.04, -0.3]]) { const t = box(0.13, 0.006, 0.008, '#151515', dx, 0.004, dz, gl); t.rotation.y = ry; }
      box(0.06, 0.002, 0.012, '#d98a1f', 0.0, 0.003, 0.05, gl);                      // flex PCB
      box(0.03, 0.008, 0.015, '#9aa0a8', 0.1, 0.005, 0.1, gl);                         // tiny battery
      for (let i = 0; i < 4; i++) cyl(0.003, 0.003, 0.004, '#c0c4ca', -0.09 + i * 0.012, 0.003, 0.1, gl, 6);
      const sd = new THREE.Group(); sd.position.set(-0.12, 0.006, 0.12); sd.rotation.y = 0.8; gl.add(sd);
      cyl(0.008, 0.008, 0.06, '#ff8c1a', 0, 0, 0, sd, 8).rotation.z = Math.PI / 2;
      cyl(0.002, 0.002, 0.05, '#c0c4ca', 0.055, 0, 0, sd, 6).rotation.z = Math.PI / 2;
      // stool
      cyl(0.18, 0.18, 0.05, '#2b2d33', lx - 0.85, 0.65, lz + 0.3);
      cyl(0.025, 0.025, 0.62, '#777', lx - 0.85, 0.32, lz + 0.3);
      addBox(lx, lz, 0.9, 2.45);
      addCircle(lx - 0.85, lz + 0.3, 0.25);
      areaSign('Lab', '', lx, lz, 2.6);
    }

  }

  /* ------------------------------------------------ WOODWORKING */
  {
    const { x, z } = AREA.wood;
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = -0.6; scene.add(g);
    box(2.0, 0.12, 0.85, '#c8975a', 0, 0.88, 0, g);
    for (const [dx, dz] of [[-0.9, -0.35], [0.9, -0.35], [-0.9, 0.35], [0.9, 0.35]]) box(0.1, 0.82, 0.1, '#8a5a3c', dx, 0.41, dz, g);
    box(1.9, 0.05, 0.7, '#a77a48', 0, 0.25, 0, g);
    box(1.2, 0.04, 0.18, '#e0b47a', -0.2, 0.96, 0.15, g).rotation.y = 0.1;
    box(0.9, 0.04, 0.14, '#d9a066', 0.3, 1.0, -0.12, g).rotation.y = -0.2;
    // hand saw
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.002, 0.13), mat('#c0c6cc')); blade.position.set(0.55, 0.955, 0.25); g.add(blade);
    box(0.14, 0.03, 0.09, '#b03a2e', 0.9, 0.965, 0.25, g);
    // mallet
    box(0.16, 0.09, 0.09, '#8a5a3c', -0.75, 0.99, -0.2, g);
    cyl(0.015, 0.015, 0.3, '#d9a066', -0.75, 0.97, -0.05, g).rotation.x = Math.PI / 2;
    // a finished little shelf on the floor
    box(0.8, 0.03, 0.25, '#c8975a', 1.4, 0.3, 0.5, g); box(0.8, 0.03, 0.25, '#c8975a', 1.4, 0.6, 0.5, g);
    box(0.03, 0.62, 0.25, '#c8975a', 1.0, 0.31, 0.5, g); box(0.03, 0.62, 0.25, '#c8975a', 1.8, 0.31, 0.5, g);
    // wood shavings
    for (let i = 0; i < 10; i++) { const s = cyl(0.05, 0.05, 0.02, '#f0cf98', (Math.random() - 0.5) * 2, 0.01, 0.6 + Math.random() * 0.4, g, 6); s.scale.z = 0.4; }
    interactive(g, 'wood', 'Woodworking');
    addCircle(x, z, 1.15);
    areaSign('Woodworking', 'click the workbench', x, z, 2.7);
  }

  /* ------------------------------------------------ RUNNING WARDROBE */
  {
    const R = CFG.interests?.running || {};
    const main = R.teamColors?.main || '#ffd21f', acc = R.teamColors?.accent || '#1f4fbf';
    const { x, z } = AREA.running;
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = -Math.PI / 2; scene.add(g);
    const W = 2.6, H = 2.4, D = 0.75, woodC = '#f1efe9';
    box(W, H, 0.05, woodC, 0, H / 2, -D / 2, g);
    box(0.06, H, D, woodC, -W / 2, H / 2, 0, g); box(0.06, H, D, woodC, W / 2, H / 2, 0, g);
    box(W, 0.06, D, woodC, 0, H, 0, g); box(W, 0.06, D, woodC, 0, 0.03, 0, g);
    box(W, 0.04, D, woodC, 0, 0.42, 0, g);
    // open doors
    const doorL = box(W / 2, H - 0.05, 0.04, acc, 0, 0, 0, g); doorL.geometry.translate(W / 4, H / 2, 0); doorL.position.set(-W / 2, 0, D / 2); doorL.rotation.y = -2.55;
    const doorR = box(W / 2, H - 0.05, 0.04, acc, 0, 0, 0, g); doorR.geometry.translate(-W / 4, H / 2, 0); doorR.position.set(W / 2, 0, D / 2); doorR.rotation.y = 2.55;
    cyl(0.02, 0.02, W - 0.1, '#888', 0, 2.05, 0, g).rotation.z = Math.PI / 2;
    // team t-shirts on hangers
    const shirtTex = TX.shirtTex(main, acc, R.team);
    const shirtFront = new THREE.MeshLambertMaterial({ map: shirtTex });
    const shirtMats = [mat(main), mat(main), mat(acc), mat(acc), shirtFront, mat(main)];
    for (let i = 0; i < 4; i++) {
      const sx = -0.85 + i * 0.5;
      const hanger = cyl(0.01, 0.01, 0.36, '#555', sx, 1.98, 0.02, g); hanger.rotation.z = Math.PI / 2;
      const t = box(0.42, 0.58, 0.05, shirtMats, sx, 1.66, 0.04 + i * 0.01, g);
      for (const s of [-1, 1]) { const sl = box(0.16, 0.14, 0.05, acc, sx + s * 0.25, 1.86, 0.04 + i * 0.01, g); sl.rotation.z = s * -0.5; }
      t.rotation.y = (i - 1.5) * 0.06;
    }
    // medal
    box(0.02, 0.3, 0.005, acc, 1.05, 1.75, -0.3, g);
    cyl(0.07, 0.07, 0.015, '#e0b84a', 1.05, 1.57, -0.3, g).rotation.x = Math.PI / 2;
    // running shoes on the shelf
    const shoeCols = [[main, acc], ['#ff6b35', '#222'], ['#ffffff', ACCENT]];
    shoeCols.forEach(([c1, c2], i) => {
      for (const s of [-1, 1]) {
        const sx = -0.8 + i * 0.75 + s * 0.09;
        box(0.11, 0.035, 0.3, c2, sx, 0.46, 0.05, g);
        box(0.1, 0.08, 0.24, c1, sx, 0.515, 0.03, g);
        box(0.1, 0.05, 0.08, c1, sx, 0.58, -0.06, g);
      }
    });
    interactive(g, 'running', 'Running: click for my races and Strava');
    spots.wardrobe = { x: x - 1.0, z, yaw: Math.PI / 2, anim: 'idle', approach: [[8.0, 0.2]] };
    addBox(x, z, D + 0.3, W + 0.2);
    areaSign('Running', R.team || '', x - 1.2, z, 3.1);
  }

  /* ------------------------------------------------ PHOTO WALL + CERTIFICATE */
  {
    const { x, z } = AREA.photos;
    const g = new THREE.Group(); g.position.set(x, 0, z); g.rotation.y = Math.PI / 2; scene.add(g); // faces +x
    box(6.4, 3.0, 0.15, '#c89f6c', 0, 1.6, 0, g);
    box(6.6, 0.12, 0.2, '#8a5a3c', 0, 3.15, 0, g); box(6.6, 0.12, 0.2, '#8a5a3c', 0, 0.06, 0, g);
    box(0.12, 3.1, 0.2, '#8a5a3c', -3.25, 1.6, 0, g); box(0.12, 3.1, 0.2, '#8a5a3c', 3.25, 1.6, 0, g);
    const frame = (tex, w, h, px, py, rot, kind, label, data) => {
      const f = new THREE.Group(); f.position.set(px, py, 0.09); f.rotation.z = rot; g.add(f);
      box(w + 0.08, h + 0.08, 0.03, '#ffffff', 0, 0, 0, f);
      const pic = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
      pic.position.z = 0.017; f.add(pic);
      const pin = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), mat(ACCENT)); pin.position.set(0, h / 2 - 0.02, 0.04); f.add(pin);
      interactive(f, kind, label, { data, tex });
    };
    // certificate in the middle
    const certTex = TX.certificateTex();
    if (CFG.graduation?.image) new THREE.TextureLoader().load(CFG.graduation.image, t => { t.colorSpace = THREE.SRGBColorSpace; certTex.image = t.image; certTex.needsUpdate = true; });
    frame(certTex, 1.45, 1.05, 0, 1.75, 0, 'certificate', 'Graduation certificate', CFG.graduation);
    const slots = [[-2.2, 2.3, 0.05], [-2.3, 1.1, -0.04], [2.2, 2.3, -0.05], [2.3, 1.1, 0.04], [-1.0, 0.75, 0.03], [1.0, 0.75, -0.03], [-1.1, 2.7, 0.02], [1.1, 2.7, -0.02]];
    (CFG.photos || []).slice(0, slots.length).forEach((p, i) => {
      const [px, py, r] = slots[i];
      frame(TX.photoTex(p, i), 0.86, 0.64, px, py, r, 'photo', p.caption || 'Photo', p);
    });
    addBox(x, z, 0.5, 6.6);
    spots.photos = { x: x + 1.4, z: z + 0.3, yaw: -Math.PI / 2, anim: 'look', approach: [[-8.4, -1.6]] };
    areaSign('Photos', 'click a photo', x + 1.5, z, 3.6);
  }

  /* ------------------------------------------------ FAMILY CORNER */
  {
    const F = CFG.family || {};
    const { x, z } = AREA.family;
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 2.6), new THREE.MeshLambertMaterial({ map: TX.rugTex() }));
    rug.rotation.x = -Math.PI / 2; rug.rotation.z = Math.atan2(x, z); rug.position.set(x, 0.015, z); scene.add(rug);
    const sofa = new THREE.Group(); sofa.position.set(x - 0.7, 0, z + 0.9); scene.add(sofa);
    facing(sofa, 0, 0);
    box(2.0, 0.4, 0.8, '#5b7fa6', 0, 0.3, 0, sofa); box(2.0, 0.7, 0.2, '#4a6b8e', 0, 0.65, -0.35, sofa);
    box(0.2, 0.55, 0.8, '#4a6b8e', -1.0, 0.4, 0, sofa); box(0.2, 0.55, 0.8, '#4a6b8e', 1.0, 0.4, 0, sofa);
    box(0.35, 0.3, 0.1, ACCENT, -0.5, 0.65, -0.18, sofa).rotation.z = 0.2;
    addCircle(sofa.position.x, sofa.position.z, 1.05);
    { const fx = Math.sin(sofa.rotation.y), fz = Math.cos(sofa.rotation.y);
      spots.sofa = { x: sofa.position.x + fx * 0.1, z: sofa.position.z + fz * 0.1, yaw: sofa.rotation.y, anim: 'sit', approach: [[-6.0, 5.6]], noCollide: true }; }
    // floating heart
    const hs = new THREE.Shape();
    hs.moveTo(0, -0.5); hs.bezierCurveTo(-0.9, 0.1, -0.5, 0.8, 0, 0.35); hs.bezierCurveTo(0.5, 0.8, 0.9, 0.1, 0, -0.5);
    const heart = new THREE.Mesh(new THREE.ExtrudeGeometry(hs, { depth: 0.2, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 3 }), mat('#e63950'));
    heart.geometry.center(); heart.userData.dynamic = true;
    heart.position.set(x + 0.4, 2.4, z - 0.4);
    scene.add(heart);
    animated.push({ update: t => { heart.rotation.y = t * 0.8; const s = 1 + Math.max(0, Math.sin(t * 5)) * 0.08; heart.scale.setScalar(s); } });
    interactive(heart, 'family', F.title || 'Family');
    interactive(sofa, 'family', F.title || 'Family');
    // little table with a photo
    cyl(0.35, 0.35, 0.04, '#8a5a3c', x + 0.9, 0.5, z - 0.4); cyl(0.04, 0.04, 0.5, '#5d3b26', x + 0.9, 0.25, z - 0.4);
    addCircle(x + 0.9, z - 0.4, 0.4);
    (F.members || []).forEach(m => placePerson(m, 'family', { kind: 'family-member' }));
    areaSign(F.title || 'Family', 'not only work', x, z, 3.3);
  }

  /* ------------------------------------------------ CONCERT */
  const concert = { x: AREA.concert.x, z: AREA.concert.z };
  {
    const { x, z } = concert;
    const C = CFG.concert || {};
    // stage
    box(7.2, 0.8, 3.4, '#26262e', x, 0.4, z);
    box(7.2, 0.05, 3.4, '#33333d', x, 0.82, z);
    addBox(x, z, 7.3, 3.5);
    // truss
    for (const s of [-1, 1]) box(0.25, 4.3, 0.25, '#9a9aa5', x + s * 3.5, 2.15, z + 1.4);
    box(7.3, 0.25, 0.25, '#9a9aa5', x, 4.3, z + 1.4);
    box(7.3, 0.25, 0.25, '#9a9aa5', x, 4.3, z - 1.4);
    for (const s of [-1, 1]) box(0.25, 0.25, 3.0, '#9a9aa5', x + s * 3.5, 4.3, z);
    // LED wall
    const led = TX.canvasTex(512, 200, () => {});
    const drawLed = t => {
      const c = led.userData.canvas, g = c.getContext('2d');
      g.fillStyle = '#04130b'; g.fillRect(0, 0, 512, 200);
      for (let i = 0; i < 32; i++) {
        const h = (Math.sin(t * 6 + i * 0.7) * 0.5 + 0.5) * (Math.sin(t * 2.3 + i) * 0.3 + 0.7) * 150;
        g.fillStyle = i % 2 ? ACCENT : '#00b35a'; g.fillRect(8 + i * 15.7, 190 - h, 11, h);
      }
      g.fillStyle = '#fff'; g.font = '800 54px system-ui, sans-serif'; g.textAlign = 'center'; g.fillText('LIVE', 256, 70);
      led.needsUpdate = true;
    };
    const ledMesh = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 2.5), new THREE.MeshBasicMaterial({ map: led }));
    ledMesh.position.set(x, 2.3, z + 1.55); ledMesh.rotation.y = Math.PI; scene.add(ledMesh);
    let ledT = 0;
    animated.push({ update: (t, dt) => { ledT += dt; if (ledT > 0.08) { ledT = 0; drawLed(t); } } });
    // speakers
    for (const s of [-1, 1]) {
      const sp = box(0.9, 1.8, 0.8, '#1a1a1f', x + s * 4.2, 0.9, z - 0.8);
      for (const yy of [0.5, 1.3]) {
        const cone = cyl(0.28, 0.28, 0.02, '#444', x + s * 4.2, yy, z - 1.21); cone.rotation.x = Math.PI / 2; cone.userData.dynamic = true;
        animated.push({ update: t => { cone.scale.setScalar(1 + Math.max(0, Math.sin(t * Math.PI * 2 * audio.bpm / 60)) * 0.06); } });
      }
      addBox(x + s * 4.2, z - 0.8, 1.0, 0.9);
      sp.userData.isSpeaker = true;
    }
    // spot lights (fake beams)
    const beamCols = [ACCENT, '#ff3fa4', '#ffd21f', '#3fa9ff'];
    beamCols.forEach((c, i) => {
      const beam = new THREE.Mesh(new THREE.ConeGeometry(0.9, 4.2, 16, 1, true), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.16, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
      beam.geometry.translate(0, -2.1, 0);
      const holder = new THREE.Group(); holder.position.set(x - 2.6 + i * 1.75, 4.2, z - 1.4); holder.add(beam); holder.userData.dynamic = true; scene.add(holder);
      animated.push({ update: t => { holder.rotation.x = -0.5 + Math.sin(t * 0.9 + i) * 0.35; holder.rotation.z = Math.sin(t * 0.7 + i * 2) * 0.45; } });
    });
    // stage spots per role (x offset from stage centre, z offset), used in order
    const roles = {
      singer: [[-0.7, -0.95], [0.7, -0.95], [0, -0.6]],
      acoustic: [[-2.3, -0.6]],
      electric: [[2.3, -0.6], [1.7, 0.4]],
      bass: [[-1.5, 0.45]],
      keys: [[1.6, 0.45]],
      drums: [[0, 0.95]]
    };
    const guitar = (pers, { body, top, neck = 0.6, depth = 0.06, hole = false, scale = 1 }) => {
      const g = new THREE.Group(); g.position.set(0.02, 1.0, 0.2); g.rotation.z = 0.95; g.scale.setScalar(scale);
      pers.userData.parts.body.add(g);
      const lower = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, depth, 18), mat(body)); lower.rotation.x = Math.PI / 2; g.add(lower);
      const upper = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.125, depth, 18), mat(top || body)); upper.rotation.x = Math.PI / 2; upper.position.y = 0.17; g.add(upper);
      if (hole) { const h = new THREE.Mesh(new THREE.CircleGeometry(0.045, 16), mat('#1a1008')); h.position.set(0, 0.12, depth / 2 + 0.002); g.add(h); }
      box(0.045, neck, 0.025, '#5d3b26', 0, 0.28 + neck / 2, 0, g);
      box(0.07, 0.1, 0.03, '#3a2416', 0, 0.3 + neck, 0, g);
    };
    const micStand = (px, pz) => {
      cyl(0.012, 0.012, 1.5, '#777', px, 0.82 + 0.75, pz - 0.4);
      const mic = cyl(0.03, 0.02, 0.1, '#222', px, 0.82 + 1.52, pz - 0.36); mic.rotation.x = 0.8;
      cyl(0.18, 0.18, 0.02, '#555', px, 0.84, pz - 0.4, scene, 10);
    };
    const keyboard = (px, pz) => {
      const kb = new THREE.Group(); kb.position.set(px, 0.82, pz - 0.45); scene.add(kb);
      const keysTex = TX.canvasTex(256, 32, (g, w, h) => {
        g.fillStyle = '#fff'; g.fillRect(0, 0, w, h);
        g.fillStyle = '#222'; for (let i = 0; i <= 36; i++) g.fillRect(i * (w / 36), 0, 1, h);
        for (let o = 0; o < 6; o++) for (const k of [1, 2, 4, 5, 6]) g.fillRect((o * 7 + k) * (w / 42) - 2, 0, 4, h * 0.6);
      });
      box(1.1, 0.08, 0.32, '#1a1a1f', 0, 0.95, 0, kb);
      const keys = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.16), new THREE.MeshLambertMaterial({ map: keysTex }));
      keys.rotation.x = -Math.PI / 2; keys.rotation.z = Math.PI; keys.position.set(0, 0.995, 0.05); kb.add(keys);
      for (const s of [-1, 1]) { const leg = box(0.04, 0.95, 0.04, '#555', s * 0.35, 0.47, 0, kb); leg.rotation.z = s * 0.35; }
      addCircle(px, pz - 0.45, 0.5);
    };
    const usedRole = {};
    (C.band || []).forEach((b, i) => {
      const role = b.role || '';
      const list = roles[role] || [];
      const k = usedRole[role] = (usedRole[role] ?? -1) + 1;
      const [ox, oz] = list[k] || [-3 + i * 1.0, 0];
      const px = x + ox, pz = z + oz;
      const pers = makePerson(b, { kind: 'person' });
      pers.position.set(px, 0.82, pz);
      pers.rotation.y = Math.PI;
      pers.userData.anim = { drums: 'drum', singer: 'sing', keys: 'mix', acoustic: 'guitar', electric: 'guitar', bass: 'guitar' }[role] || 'dance';
      if (role === 'drums') {
        pers.userData.parts.body.position.y = -0.25;
        const dk = new THREE.Group(); dk.position.set(px, 0.82, pz); scene.add(dk);
        const bd = cyl(0.32, 0.32, 0.35, '#c0392b', 0, 0.33, -0.55, dk, 18); bd.rotation.x = Math.PI / 2;
        cyl(0.15, 0.15, 0.18, '#c0392b', -0.28, 0.66, -0.45, dk); cyl(0.15, 0.15, 0.18, '#c0392b', 0.28, 0.66, -0.45, dk);
        cyl(0.19, 0.19, 0.12, '#ddd', 0.45, 0.5, -0.15, dk); cyl(0.2, 0.2, 0.25, '#c0392b', -0.5, 0.3, -0.2, dk);
        for (const s of [-1, 1]) { cyl(0.012, 0.012, 1.0, '#999', s * 0.65, 0.5, -0.45, dk); cyl(0.25, 0.25, 0.01, '#e0b84a', s * 0.65, 1.0, -0.45, dk); }
      }
      if (role === 'acoustic') guitar(pers, { body: '#d9a066', top: '#e3b272', depth: 0.11, hole: true, scale: 1.15 });
      if (role === 'electric') guitar(pers, { body: '#c0392b', top: '#c0392b', depth: 0.05, scale: 0.95 });
      if (role === 'bass') guitar(pers, { body: '#1f4fbf', neck: 0.85, depth: 0.05 });
      if (role === 'singer') micStand(px, pz);
      if (role === 'keys') keyboard(px, pz);
      scene.add(pers); interactives.push(pers); people.push(pers);
    });

    // crowd (random appearance, no labels)
    const skins = ['#f2c9a0', '#e8b98e', '#c68c5c', '#8d5a3b', '#f5d6b8', '#5c3a24'];
    const shirts = [ACCENT, '#ff3fa4', '#ffd21f', '#3fa9ff', '#ffffff', '#222222', '#e76f51', '#8e5ac8'];
    const hairs = ['#1a1a1a', '#3a2a1c', '#8b4513', '#e0c068', '#777'];
    const n = C.crowdSize ?? 18;
    for (let i = 0; i < n; i++) {
      const col = i % 6, row = Math.floor(i / 6);
      const px = x - 2.9 + col * 1.15 + (Math.random() - 0.5) * 0.5, pz = z - 3.2 - row * 1.1 + (Math.random() - 0.5) * 0.4;
      const pers = makePerson({
        name: '', skinColor: skins[i % skins.length], shirtColor: shirts[(i * 3) % shirts.length], hairColor: hairs[i % hairs.length],
        sex: Math.random() < 0.5 ? 'female' : 'male', height: 1.6 + Math.random() * 0.3, eyeColor: '#3a2a1a'
      }, { label: false, interactive: false });
      pers.position.set(px, 0, pz); pers.rotation.y = (Math.random() - 0.5) * 0.4;
      pers.userData.anim = 'dance';
      scene.add(pers); people.push(pers); addCircle(px, pz, 0.28);
    }

    // mixing desk (front of house) with me behind it
    const mx = x, mz = z - 7.2;
    const fh = new THREE.Group(); fh.position.set(mx, 0, mz); scene.add(fh);
    // road case table
    box(1.95, 0.82, 1.05, '#1b1c20', 0, 0.41, 0, fh);
    for (const s of [-1, 1]) box(0.04, 0.82, 1.07, '#8d9098', s * 0.975, 0.41, 0, fh);
    // ---- console modelled after a Behringer X32 (generic, no logos) ----
    // side profile: low front fader bay, then a steeper raised upper bay with the screen
    const CW = 1.6, CD = 0.9;
    const zF = -CD / 2, zM = 0.14, zB = CD / 2, yF = 0.07, yM = 0.135, yB = 0.31;
    const con = new THREE.Group(); con.position.y = 0.82; fh.add(con);
    const prof = new THREE.Shape([
      new THREE.Vector2(-zF, 0), new THREE.Vector2(-zB, 0), new THREE.Vector2(-zB, yB),
      new THREE.Vector2(-zM, yM), new THREE.Vector2(-zF, yF)
    ]);
    const body = new THREE.Mesh(new THREE.ExtrudeGeometry(prof, { depth: CW, bevelEnabled: false }), mat('#2a2b2f'));
    body.geometry.rotateY(Math.PI / 2); body.geometry.translate(-CW / 2, 0, 0);
    con.add(body);
    // brushed metal end cheeks
    for (const sx of [-1, 1]) {
      const cheek = new THREE.Mesh(new THREE.ExtrudeGeometry(prof, { depth: 0.045, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.01, bevelSegments: 2 }), mat('#a4aab3'));
      cheek.geometry.rotateY(Math.PI / 2); cheek.geometry.translate(sx > 0 ? CW / 2 : -CW / 2 - 0.045, 0, 0);
      cheek.scale.y = 1.06; con.add(cheek);
    }
    // a sloped panel: pivot sits on the surface, children use flat local coords (x across, z towards the back)
    const panel = (z0, y0, z1, y1, tex) => {
      const L = Math.hypot(z1 - z0, y1 - y0), a = Math.atan2(y1 - y0, z1 - z0);
      const pv = new THREE.Group(); pv.position.set(0, (y0 + y1) / 2 + 0.002, (z0 + z1) / 2); pv.rotation.x = -a; con.add(pv);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(CW, L), new THREE.MeshLambertMaterial({ map: tex }));
      m.rotation.x = -Math.PI / 2; m.rotation.z = Math.PI; pv.add(m);
      // texture (u, v) -> local position; u = 0 is the operator's left, v = 0 is the back edge
      pv.userData.at = (u, v) => [CW / 2 - u * CW, (0.5 - v) * L];
      return pv;
    };
    const lowTex = TX.x32FaderBayTex(), upTex = TX.x32UpperTex();
    const low = panel(zF, yF, zM, yM, lowTex);
    const up = panel(zM, yM, zB, yB, upTex);
    // motorised faders: 16 inputs, 8 buses, main. Tall caps with a white index line.
    const faders = [];
    const capGeo = new THREE.BoxGeometry(0.034, 0.03, 0.05), lineGeo = new THREE.BoxGeometry(0.034, 0.002, 0.006);
    const { faderU, slotTop, slotBot } = lowTex.userData;
    faderU.forEach((u, i) => {
      const [fx] = low.userData.at(u, 0);
      const cap = new THREE.Group(); cap.userData.dynamic = true; low.add(cap);
      // cap + white index line baked into one vertex-coloured mesh
      const capCol = new THREE.Color(i === faderU.length - 1 ? '#3a3c41' : '#4a4d53');
      cap.add(new THREE.Mesh(concat([bake(capGeo, new THREE.Matrix4(), { color: capCol }),
        bake(lineGeo, new THREE.Matrix4().makeTranslation(0, 0.016, 0), { color: new THREE.Color('#ffffff') })]), vcMaterial));
      cap.position.set(fx, 0.017, 0);
      faders.push({ cap, ph: Math.random() * 6, lvl: 0.55 + Math.random() * 0.2 });
    });
    const faderZ = lvl => low.userData.at(0, slotBot + (slotTop - slotBot) * lvl)[1];
    const mainCap = faders.pop();   // the main fader follows the visitor's volume
    animated.push({ update: t => {
      faders.forEach(o => { o.cap.position.z = faderZ(o.lvl + Math.sin(t * 0.5 + o.ph) * 0.05); });
      const target = faderZ(mix.main);
      mainCap.cap.position.z += (target - mainCap.cap.position.z) * 0.2;
    } });
    // knob caps on the upper bay, over the LED rings drawn in the texture
    const knobs = upTex.userData.knobs;
    const kGeo = new THREE.CylinderGeometry(0.014, 0.017, 0.022, 12);
    const kMesh = new THREE.InstancedMesh(kGeo, mat('#151619'), knobs.length);
    const m4 = new THREE.Matrix4();
    knobs.forEach(([u, v], i) => { const [kx, kz] = up.userData.at(u, v); m4.makeTranslation(kx, 0.011, kz); kMesh.setMatrixAt(i, m4); });
    up.add(kMesh);
    // colour screen set into the upper bay
    const scrTex = TX.x32ScreenTex();
    const [scx, scz] = up.userData.at(0.5, 0.42);
    box(0.4, 0.008, 0.25, '#0d0e10', scx, 0.004, scz, up);
    const scrMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.215), new THREE.MeshBasicMaterial({ map: scrTex }));
    scrMesh.rotation.x = -Math.PI / 2; scrMesh.rotation.z = Math.PI; scrMesh.position.set(scx, 0.0095, scz); up.add(scrMesh);
    let scrT = 0;
    animated.push({ update: (t, dt) => { scrT += dt; if (scrT > 0.12) { scrT = 0; scrTex.userData.draw(t); } } });
    interactive(fh, 'concert', 'Mixing console: click to mix the band');
    addBox(mx, mz, 2.0, 1.05);
    const me = makePerson({ ...(CFG.me?.appearance || {}), name: fullName() }, { kind: 'me' });
    me.position.set(mx, 0, mz - 0.85); me.rotation.y = 0;
    me.userData.anim = 'mix';
    scene.add(me); interactives.push(me); people.push(me);
    meAvatar = me;
    meCollider = { x: mx, z: mz - 0.85, r: 0.3 }; colliders.push(meCollider);
    spots.mixer = { x: mx, z: mz - 0.85, yaw: 0, anim: 'mix', approach: [[4.6, 2.6]] };
    areaSign('Live concert', 'mix the band at the X32', x, z - 1.5, 5.2);
  }

  /* ------------------------------------------------ hamster on the ceiling (look straight up) */
  {
    const H = new THREE.Group(); H.position.set(1.6, 12.2, 1.2); H.rotation.order = 'YXZ'; H.rotation.y = Math.atan2(-1.6, 1.8); H.rotation.x = 0.3; H.scale.setScalar(2.4); H.userData.dynamic = true; scene.add(H);
    // rod into the ceiling + axle
    cyl(0.05, 0.05, 1.6, '#b9bec6', 0, 1.6, 0, H);
    cyl(0.04, 0.04, 0.7, '#b9bec6', 0, 0, 0, H).rotation.x = Math.PI / 2;
    // wheel: two rims, open rungs (so you can see inside), spokes on the back
    const wheel = new THREE.Group(); H.add(wheel);
    const R = 0.85, Dp = 0.5;
    const rimGeo = new THREE.TorusGeometry(R, 0.035, 8, 48);
    for (const z of [-Dp / 2, Dp / 2]) { const r = new THREE.Mesh(rimGeo, mat(ACCENT)); r.position.z = z; wheel.add(r); }
    const rungGeo = new THREE.CylinderGeometry(0.014, 0.014, Dp, 6);
    for (let i = 0; i < 28; i++) {
      const a = i / 28 * Math.PI * 2, r = new THREE.Mesh(rungGeo, mat('#d8dde3'));
      r.rotation.x = Math.PI / 2; r.position.set(Math.cos(a) * R, Math.sin(a) * R, 0); wheel.add(r);
    }
    for (let i = 0; i < 6; i++) { const sp = box(0.03, R * 2, 0.02, ACCENT, 0, 0, -Dp / 2, wheel); sp.rotation.z = i / 6 * Math.PI; }
    // hamster
    const ham = new THREE.Group(); ham.position.set(0, -R + 0.2, 0.02); ham.scale.setScalar(1.35); H.add(ham);
    const fur = mat('#e9a45a'), white = mat('#fff4e6'), pink = mat('#f4a0b0'), black = mat('#1a1a1a');
    const bodyM = new THREE.Mesh(new THREE.SphereGeometry(0.2, 16, 12), fur); bodyM.scale.set(1.35, 0.95, 1); ham.add(bodyM);
    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 10), white); belly.scale.set(1.2, 0.8, 0.95); belly.position.y = -0.05; ham.add(belly);
    const head = new THREE.Group(); head.position.set(0.25, 0.05, 0); ham.add(head);
    head.add(new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 10), fur));
    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), white); cheek.position.set(0.06, -0.04, 0); cheek.scale.set(1, 0.8, 1.4); head.add(cheek);
    const eyes = [];
    for (const z of [-0.07, 0.07]) {
      const e = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), black); e.position.set(0.09, 0.04, z); head.add(e); eyes.push(e);
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.045, 8, 6), pink); ear.position.set(-0.02, 0.12, z * 1.2); ear.scale.set(0.6, 1, 1); head.add(ear);
    }
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 4), pink); nose.position.set(0.14, 0.0, 0); head.add(nose);
    const legs = [];
    for (const [lx, lz] of [[0.14, -0.1], [0.14, 0.1], [-0.14, -0.1], [-0.14, 0.1]]) {
      const pivot = new THREE.Group(); pivot.position.set(lx, -0.12, lz); ham.add(pivot);
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.04, 6, 4), pink); l.scale.set(1, 1.6, 1); l.position.y = -0.05; pivot.add(l);
      legs.push(pivot);
    }
    const zzz = TX.textSprite('Zzz', { size: 0.35, bg: 'rgba(255,255,255,0.85)', color: '#2b2d33' });
    zzz.position.set(0.3, 0.45, 0); ham.add(zzz);
    // behaviour: randomly run very fast or sleep
    let state = 'run', until = 6, speed = 0;
    animated.push({ update: (t, dt) => {
      if (t > until) { state = Math.random() < 0.55 ? 'run' : 'sleep'; until = t + 5 + Math.random() * 10; }
      const target = state === 'run' ? 14 : 0;
      speed += (target - speed) * Math.min(1, dt * 2);
      wheel.rotation.z += speed * dt;
      const running = speed > 1;
      legs.forEach((l, i) => { l.rotation.z = running ? Math.sin(t * 30 + (i % 2 ? Math.PI : 0) + (i > 1 ? 1.5 : 0)) * 0.9 : 0; });
      if (running) {
        ham.position.y = -R + 0.26 + Math.abs(Math.sin(t * 30)) * 0.03;
        ham.rotation.z = 0.12; bodyM.scale.y = 0.95;
        eyes.forEach(e => { e.scale.y = 1; });
      } else {
        ham.position.y = -R + 0.22; ham.rotation.z = 0;
        bodyM.scale.y = 0.85 + Math.sin(t * 2) * 0.04;   // breathing
        eyes.forEach(e => { e.scale.y = 0.15; });
      }
      zzz.visible = !running && speed < 0.3;
      zzz.position.y = 0.45 + (t % 2) * 0.1; zzz.material.opacity = 1 - (t % 2) / 2;
    } });
  }

  /* ------------------------------------------------ my avatar's daily loop */
  // mixer -> desk -> family sofa -> photo wall -> wardrobe (change into running kit)
  // -> laps around the brain -> wardrobe (change back) -> mixer ...
  if (meAvatar) {
    const me = meAvatar;
    const R = CFG.interests?.running?.teamColors || {};
    const runKit = { shirt: R.main || '#ffd21f', sleeves: R.accent || '#1f4fbf', shorts: R.accent || '#1f4fbf', shoes: R.main || '#ffd21f' };
    const LAP = { cx: 0, cz: -1.5, rx: 7, rz: 5, laps: 2 };
    const lapPoint = th => [LAP.cx + LAP.rx * Math.sin(th), LAP.cz + LAP.rz * Math.cos(th)];
    const plan = [
      { spot: 'mixer', dur: 20 }, { spot: 'desk', dur: 16 }, { spot: 'sofa', dur: 12 }, { spot: 'photos', dur: 10 },
      { spot: 'wardrobe', dur: 3, after: () => setOutfit(me, runKit) },
      { laps: true },
      { spot: 'wardrobe', dur: 3, run: true, after: () => setOutfit(me, null) }
    ];
    let step = 1, task = null, prevSpot = spots.mixer;
    const queue = [{ type: 'stay', sp: spots.mixer, dur: 20 }];   // starts at the mixer
    const walkTo = (pts, speed, anim) => pts.forEach(p => queue.push({ type: 'move', to: p, speed, anim }));
    function plan_next() {
      const p = plan[step % plan.length]; step++;
      if (p.laps) {
        const start = lapPoint(Math.PI / 2);
        walkTo([start], 3.5, 'run');
        queue.push({ type: 'laps', th: Math.PI / 2, end: Math.PI / 2 + LAP.laps * Math.PI * 2 });
        prevSpot = { x: start[0], z: start[1], approach: [] };
        return;
      }
      const sp = spots[p.spot]; if (!sp) return;
      const running = !!p.run;   // jogging back from the laps
      const speed = running ? 3.5 : 1.4, anim = running ? 'run' : 'walk';
      walkTo([...prevSpot.approach.slice().reverse(), ...sp.approach, [sp.x, sp.z]], speed, anim);
      queue.push({ type: 'stay', sp, dur: p.dur, after: p.after });
      prevSpot = sp;
    }
    function face(dx, dz) { if (dx * dx + dz * dz > 1e-6) me.rotation.y = Math.atan2(dx, dz); }
    animated.push({ update: (t, dt) => {
      if (!task) { if (!queue.length) plan_next(); task = queue.shift(); if (!task) return; task.t0 = t; }
      if (task.type === 'move') {
        me.userData.anim = task.anim;
        const dx = task.to[0] - me.position.x, dz = task.to[1] - me.position.z, d = Math.hypot(dx, dz);
        const stepLen = task.speed * dt;
        face(dx, dz);
        if (d <= stepLen) { me.position.x = task.to[0]; me.position.z = task.to[1]; task = null; }
        else { me.position.x += dx / d * stepLen; me.position.z += dz / d * stepLen; }
      } else if (task.type === 'laps') {
        me.userData.anim = 'run';
        const sp = Math.hypot(LAP.rx * Math.cos(task.th), LAP.rz * Math.sin(task.th));
        task.th += 3.5 * dt / sp;
        const [px, pz] = lapPoint(Math.min(task.th, task.end));
        face(px - me.position.x, pz - me.position.z);
        me.position.x = px; me.position.z = pz;
        if (task.th >= task.end) task = null;
      } else if (task.type === 'stay') {
        if (!task.started) { task.started = true; me.position.set(task.sp.x, 0, task.sp.z); me.rotation.y = task.sp.yaw; me.userData.anim = task.sp.anim; }
        if (t - task.t0 > task.dur) { task.after?.(); task = null; }
      }
      // the avatar blocks the visitor, except while sitting on the sofa (it is already a collider)
      meCollider.x = me.position.x; meCollider.z = me.position.z;
      meCollider.r = task?.sp?.noCollide ? 0 : 0.3;
    } });
  }

  /* ------------------------------------------------ other people from config */
  (CFG.people || []).forEach(p => placePerson(p, p.area || 'center', { kind: 'person' }));

  /* ------------------------------------------------ floating thoughts */
  const thoughts = (CFG.thoughts || []).map(text => {
    const s = TX.thoughtSprite(text);
    const ang = Math.random() * 6.28, r = Math.random() * 9;
    s.position.set(Math.cos(ang) * r, 2.6 + Math.random() * 4, Math.sin(ang) * r);
    s.userData.v = new THREE.Vector3((Math.random() - 0.5), (Math.random() - 0.5) * 0.2, (Math.random() - 0.5));
    scene.add(s);
    return s;
  });
  const tmpV = new THREE.Vector3();
  animated.push({ update: (t, dt) => {
    for (const s of thoughts) {
      const v = s.userData.v;
      v.x += (Math.random() - 0.5) * dt * 0.8; v.z += (Math.random() - 0.5) * dt * 0.8; v.y += (Math.random() - 0.5) * dt * 0.2;
      const p = s.position;
      if (Math.hypot(p.x, p.z) > 10.5) { tmpV.set(-p.x, 0, -p.z).normalize(); v.addScaledVector(tmpV, dt * 0.8); }
      if (p.y < 2.4) v.y += dt * 0.3; if (p.y > 7) v.y -= dt * 0.3;
      const sp = v.length(); if (sp > 0.7) v.multiplyScalar(0.7 / sp);
      p.addScaledVector(v, dt);
    }
  } });

  /* ------------------------------------------------ merge everything that never moves */
  // Hundreds of small boxes become a handful of big meshes (one per textured material, plus one
  // vertex-coloured mesh for all plain colours). Moving things (people, faders, lights, hamster...)
  // are left alone. Clickable objects keep an invisible copy so clicks still find them.
  {
    scene.updateMatrixWorld(true);
    const hidden = new THREE.MeshBasicMaterial({ visible: false });
    const flagged = o => { for (let q = o; q; q = q.parent) if (q.userData.dynamic || people.includes(q)) return true; return false; };
    const pickable = o => { for (let q = o; q; q = q.parent) if (q.userData.interactive) return true; return false; };
    const buckets = new Map();
    const victims = [];
    scene.traverse(o => {
      if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material)) return;
      const m = o.material;
      if (!m.visible || m.transparent || flagged(o)) return;
      victims.push(o);
    });
    for (const o of victims) {
      const m = o.material, plain = isPlain(m);
      const key = plain ? 'vc' : m.uuid;
      if (!buckets.has(key)) buckets.set(key, { material: plain ? vcMaterial : m, geos: [] });
      buckets.get(key).geos.push(bake(o.geometry, o.matrixWorld, plain ? { color: m.color } : {}));
      if (pickable(o)) o.material = hidden; else o.parent.remove(o);
    }
    for (const { material, geos } of buckets.values()) {
      const merged = new THREE.Mesh(concat(geos), material);
      merged.frustumCulled = false;
      scene.add(merged);
      geos.forEach(g => g.dispose());
    }
  }

  /* ------------------------------------------------ audio + laptop + panels */
  const audio = createConcertAudio(CFG.concert?.audioSrc || '');
  audio.setMain(mix.main);
  let muted = false;
  $('btn-mute').onclick = () => { muted = !muted; audio.setMuted(muted); $('btn-mute').textContent = muted ? '🔇' : '🔊'; };

  const laptop = createLaptop({
    onMessages: msgs => screenTex.userData.draw(msgs),
    onOpen: () => setOverlay(true),
    onClose: () => setOverlay(false)
  });

  function openPanel(html) {
    $('panel-body').innerHTML = html;
    $('panel').hidden = false;
    setOverlay(true);
  }
  function closeAll() {
    if (scope.on) exitScope();
    if (!$('panel').hidden) { $('panel').hidden = true; setOverlay(false); }
    if (!$('laptop').hidden) laptop.close();
  }
  document.querySelectorAll('[data-close]').forEach(b => b.onclick = closeAll);
  for (const id of ['panel', 'laptop']) $(id).addEventListener('pointerdown', e => { if (e.target.id === id) closeAll(); });

  const link = (url, label, cls = '') => { const u = safeUrl(url); return u ? `<a class="btn-link ${cls}" href="${esc(u)}" target="_blank" rel="noopener">${esc(label)}</a>` : ''; };

  // looking through the telescope: narrow field of view from the top of the tube, drag to pan
  const BASE_FOV = camera.fov;
  function enterScope() {
    scope.on = true; scope.yaw = 0; scope.pitch = 0;
    keys.clear(); joy.x = joy.y = 0;
    const A = CFG.interests?.astronomy || {};
    $('scope-info').textContent = A.telescopeCaption || 'Saturn, the Moon and a star cluster. Drag to look around.';
    $('scope').hidden = false; $('action-btn').hidden = true; $('hover-label').hidden = true;
    $('joystick').style.visibility = 'hidden'; $('crosshair').hidden = true;
    camera.fov = 5; camera.updateProjectionMatrix();
  }
  function exitScope() {
    scope.on = false; $('scope').hidden = true;
    $('joystick').style.visibility = ''; $('crosshair').hidden = false;
    camera.fov = BASE_FOV; camera.updateProjectionMatrix();
  }
  $('scope-exit').onclick = exitScope;

  function act(info) {
    const me = CFG.me || {};
    switch (info.kind) {
      case 'telescope': return enterScope();
      case 'laptop': return laptop.open();
      case 'cv': return openPanel(`<h2>Curriculum Vitae</h2><p><b>${esc(fullName())}</b>, ${esc(me.workingStatus)} at ${esc(me.affiliation)}</p>
        <ul>${(CFG.cv?.summary || []).map(s => `<li>${esc(s)}</li>`).join('')}</ul>
        <a class="btn-link" href="${esc(CFG.cv?.file || '#')}" download>Download PDF</a>
        <a class="btn-link alt" href="${esc(CFG.cv?.file || '#')}" target="_blank" rel="noopener">Open</a>`);
      case 'running': {
        const R = CFG.interests?.running || {};
        return openPanel(`<h2>🏃 Running</h2><p><span class="tag">${esc(R.team)}</span></p><p>${esc(R.description)}</p>
          <table class="pb-table">${Object.entries(R.pb || {}).map(([k, v]) => `<tr><td>${esc(k)}</td><td><b>${esc(v)}</b></td></tr>`).join('')}</table>
          ${link(R.strava, 'Follow me on Strava', 'strava')}`);
      }
      case 'servers': {
        return openPanel(`<h2>🖥️ Projects</h2>
          ${(CFG.projects || []).map(p => `<div class="proj"><h3>${safeUrl(p.url) ? `<a href="${esc(safeUrl(p.url))}" target="_blank" rel="noopener">${esc(p.name)}</a>` : esc(p.name)}</h3>
            <p>${esc(p.description)}</p>
            <p>${p.status ? `<span class="tag">${esc(p.status)}</span>` : ''}${(p.tags || []).map(t => `<span class="tag">${esc(t)}</span>`).join('')}</p></div>`).join('')}`);
      }
      case 'wood': {
        const W = CFG.interests?.woodworking || {};
        return openPanel(`<h2>🪚 Woodworking</h2><p>${esc(W.description)}</p>${(W.projects || []).map(p => `<span class="tag">${esc(p)}</span>`).join('')}`);
      }
      case 'photo': {
        const p = info.data || {};
        const img = p.src ? esc(p.src) : info.tex.userData.canvas.toDataURL();
        return openPanel(`<img src="${img}" alt="${esc(p.caption)}"><p>${esc(p.caption)}</p>`);
      }
      case 'certificate': {
        const G = CFG.graduation || {};
        const img = G.image ? esc(G.image) : info.tex.userData.canvas.toDataURL();
        return openPanel(`<h2>🎓 Graduation</h2><img src="${img}" alt="Graduation certificate"><p>${esc(G.degree)}<br>${esc(G.institution)} · ${esc(G.date)}</p>`);
      }
      case 'family': {
        const F = CFG.family || {};
        return openPanel(`<h2>❤️ ${esc(F.title || 'Family')}</h2><p>${esc(F.message)}</p>
          ${(F.members || []).map(m => `<p><b>${esc(m.name)}</b>${m.description ? ': ' + esc(m.description) : ''}</p>`).join('')}`);
      }
      case 'concert': {
        openPanel(`<h2>🎛️ ${esc(CFG.concert?.title || 'Live mixing')}</h2><p>${esc(CFG.interests?.music?.description)}</p>
          <p><b>Your turn at the console.</b> Move the main fader and the EQ while the band plays.</p>
          <div class="x32">
            <div class="x32-eq">
              ${[['low', 'Low', '150 Hz'], ['mid', 'Mid', '1 kHz'], ['high', 'High', '5 kHz']].map(([k, l, f]) => `
                <label class="x32-band"><span class="x32-name">${l}<small>${f}</small></span>
                  <input type="range" min="-12" max="12" step="0.5" value="${mix[k]}" data-eq="${k}" aria-label="${l} EQ">
                  <output id="eq-${k}">${mix[k] > 0 ? '+' : ''}${mix[k]} dB</output></label>`).join('')}
              <button type="button" id="mix-reset">Flat EQ</button>
            </div>
            <label class="x32-main"><span class="x32-name">Main</span>
              <input type="range" class="vfader" min="0" max="1" step="0.01" value="${mix.main}" id="mix-main" aria-label="Main volume">
              <output id="main-val"></output></label>
          </div>
          <p class="small">The song is generated live in your browser, so it's free of copyright. Walk closer to the stage to hear it louder.</p>`);
        const showMain = () => { const v = mix.main; $('main-val').textContent = v <= 0 ? '−∞ dB' : `${(20 * Math.log10(v * v * 1.5)).toFixed(1)} dB`; };
        showMain();
        $('mix-main').oninput = e => { mix.main = +e.target.value; audio.setMain(mix.main); showMain(); };
        document.querySelectorAll('[data-eq]').forEach(inp => inp.oninput = () => {
          const k = inp.dataset.eq; mix[k] = +inp.value; audio.setEq(k, mix[k]);
          $('eq-' + k).textContent = `${mix[k] > 0 ? '+' : ''}${mix[k]} dB`;
        });
        $('mix-reset').onclick = () => document.querySelectorAll('[data-eq]').forEach(inp => { inp.value = 0; inp.oninput(); });
        audio.start();
        return;
      }
      case 'me':
        return openPanel(`<h2>👋 ${esc(fullName())}</h2><p>${esc(me.presentation)}</p>
          <p>${esc(me.workingStatus)} · ${esc(me.affiliation)}<br>📍 ${esc(me.location)}<br>✉️ <a href="mailto:${esc(me.email)}">${esc(me.email)}</a></p>
          ${link(me.links?.github, 'GitHub', 'alt')} ${link(me.links?.linkedin, 'LinkedIn', 'alt')} ${link(me.links?.strava, 'Strava', 'strava')}`);
      case 'person': case 'family-member': {
        const p = info.data || {};
        return openPanel(`<h2>${esc(p.name)}</h2><p>${esc(p.description)}</p>${link(p.website, 'Visit website')}`);
      }
    }
  }

  /* ------------------------------------------------ player + controls */
  const player = { x: 0, z: 3, yaw: 0, pitch: -0.05 };
  const keys = new Set();
  const joy = { x: 0, y: 0 };
  let inputEnabled = false;
  let overlayOpen = false;
  function setOverlay(open) {
    overlayOpen = open;
    keys.clear();
    if (open) { $('action-btn').hidden = true; $('hover-label').hidden = true; }
    $('joystick').style.visibility = open ? 'hidden' : '';
  }

  addEventListener('keydown', e => {
    if (e.key === 'Escape') return closeAll();
    if (!inputEnabled || overlayOpen || e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA') return;
    if (scope.on) { if (e.key === 'e' || e.key === 'E' || e.key === 'Enter') exitScope(); return; }
    if (e.key === 'e' || e.key === 'E' || e.key === 'Enter') { if (near) act(near.userData.interactive); return; }
    keys.add(e.code);
    if (e.code.startsWith('Arrow') || e.code === 'Space') e.preventDefault();
  });
  addEventListener('keyup', e => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());

  // look by dragging; a short tap/click interacts
  const canvas = renderer.domElement;
  let look = null;
  canvas.addEventListener('pointerdown', e => {
    if (!inputEnabled || overlayOpen || look) return;
    look = { id: e.pointerId, x: e.clientX, y: e.clientY, sx: e.clientX, sy: e.clientY, moved: false };
    try { canvas.setPointerCapture(e.pointerId); } catch {}
  });
  canvas.addEventListener('pointermove', e => {
    if (look && e.pointerId === look.id) {
      const sens = e.pointerType === 'mouse' ? 0.0045 : 0.007;
      if (scope.on) {   // pan slowly inside the hole
        const k = sens * camera.fov / BASE_FOV, m = scope.maxOff;
        scope.yaw = THREE.MathUtils.clamp(scope.yaw - (e.clientX - look.x) * k, -m, m);
        scope.pitch = THREE.MathUtils.clamp(scope.pitch - (e.clientY - look.y) * k, -m, m);
        look.x = e.clientX; look.y = e.clientY; look.moved = true;
        return;
      }
      player.yaw -= (e.clientX - look.x) * sens;
      player.pitch = THREE.MathUtils.clamp(player.pitch - (e.clientY - look.y) * sens, -1.2, 1.2);
      look.x = e.clientX; look.y = e.clientY;
      if (Math.hypot(e.clientX - look.sx, e.clientY - look.sy) > 6) look.moved = true;
    } else if (e.pointerType === 'mouse' && inputEnabled && !overlayOpen && !scope.on) hover(e);
  });
  const endLook = e => {
    if (!look || e.pointerId !== look.id) return;
    const clicked = !look.moved && e.type === 'pointerup';
    look = null;
    if (clicked && !scope.on) click(e.clientX, e.clientY);
  };
  canvas.addEventListener('pointerup', endLook);
  canvas.addEventListener('pointercancel', endLook);

  // virtual joystick
  const joyEl = $('joystick'), stick = $('stick');
  let joyId = null;
  const joyMove = e => {
    const r = joyEl.getBoundingClientRect();
    let dx = e.clientX - (r.left + r.width / 2), dy = e.clientY - (r.top + r.height / 2);
    const len = Math.hypot(dx, dy), max = r.width / 2 - 10;
    if (len > max) { dx *= max / len; dy *= max / len; }
    joy.x = dx / max; joy.y = dy / max;
    stick.style.transform = `translate(${dx}px, ${dy}px)`;
  };
  joyEl.addEventListener('pointerdown', e => { joyId = e.pointerId; joyEl.setPointerCapture(e.pointerId); joyMove(e); e.preventDefault(); });
  joyEl.addEventListener('pointermove', e => { if (e.pointerId === joyId) joyMove(e); });
  const joyEnd = e => { if (e.pointerId !== joyId) return; joyId = null; joy.x = joy.y = 0; stick.style.transform = ''; };
  joyEl.addEventListener('pointerup', joyEnd); joyEl.addEventListener('pointercancel', joyEnd);

  // raycasting
  const ray = new THREE.Raycaster(); ray.camera = camera;
  const ndc = new THREE.Vector2();
  function pick(cx, cy) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((cx - r.left) / r.width) * 2 - 1, -((cy - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    const hits = ray.intersectObjects(interactives, true);
    for (const h of hits) {
      let o = h.object;
      while (o && !o.userData.interactive) o = o.parent;
      if (o) return { obj: o, dist: h.distance };
    }
    return null;
  }
  function click(cx, cy) {
    const hit = pick(cx, cy);
    if (!hit) return;
    const info = hit.obj.userData.interactive;
    if (hit.dist > info.range) return toast(`Get closer to ${info.label.split(':')[0]}`, cx, cy);
    act(info);
  }
  let toastTimer;
  function toast(text, cx, cy) {
    const l = $('hover-label'); l.textContent = text; l.hidden = false;
    l.style.left = cx + 'px'; l.style.top = cy + 'px';
    clearTimeout(toastTimer); toastTimer = setTimeout(() => { l.hidden = true; }, 1400);
  }
  function hover(e) {
    const hit = pick(e.clientX, e.clientY);
    const l = $('hover-label');
    if (hit) {
      const info = hit.obj.userData.interactive;
      l.textContent = (info.label || '') + (hit.dist > info.range ? ' (get closer)' : '');
      l.style.left = e.clientX + 'px'; l.style.top = e.clientY + 'px';
      l.hidden = !info.label; canvas.style.cursor = 'pointer';
      clearTimeout(toastTimer);
    } else { l.hidden = true; canvas.style.cursor = 'grab'; }
  }

  // nearest interactive object in front of the player -> big action button (great on phones)
  let near = null;
  const ab = $('action-btn');
  ab.onclick = () => { if (near) act(near.userData.interactive); };
  const wp = new THREE.Vector3();
  function updateNear() {
    let best = null, bestD = 3.2;
    const fx = -Math.sin(player.yaw), fz = -Math.cos(player.yaw);
    for (const o of interactives) {
      o.getWorldPosition(wp);
      const dx = wp.x - player.x, dz = wp.z - player.z, dist = Math.hypot(dx, dz);
      // objects win over people standing next to them
      const d = dist + (['person', 'family-member', 'me'].includes(o.userData.interactive.kind) ? 0.8 : 0);
      if (d < bestD && (dx * fx + dz * fz) / (dist || 1) > 0.35) { best = o; bestD = d; }
    }
    if (best !== near) {
      near = best;
      if (near) {
        const info = near.userData.interactive;
        const verb = { laptop: 'Use the laptop', cv: 'Open my CV', running: 'See my running', wood: 'See my woodworking', servers: 'See my projects', telescope: 'Look through the telescope', photo: 'Look at the photo', certificate: 'Look at the certificate', family: 'Family', concert: 'Mix the band', me: `Who is ${CFG.me?.name || 'this'}?` }[info.kind]
          || `Who is ${info.data?.name || 'this'}?`;
        ab.textContent = (isTouch ? '' : 'E · ') + verb;
      }
    }
    ab.hidden = !near || overlayOpen || !inputEnabled || scope.on;
  }

  function collide() {
    // keep inside the brain
    const d = Math.hypot(player.x, player.z);
    if (d > WALK_R) { player.x *= WALK_R / d; player.z *= WALK_R / d; }
    for (const c of colliders) {
      if (c.box) {
        const nx = THREE.MathUtils.clamp(player.x, c.minX, c.maxX), nz = THREE.MathUtils.clamp(player.z, c.minZ, c.maxZ);
        const dx = player.x - nx, dz = player.z - nz, dd = Math.hypot(dx, dz);
        if (dd < PLAYER_R) {
          if (dd > 1e-4) { player.x = nx + dx / dd * PLAYER_R; player.z = nz + dz / dd * PLAYER_R; }
          else { // inside the box: push out along the shortest axis
            const opts = [[c.minX - PLAYER_R - player.x, 0], [c.maxX + PLAYER_R - player.x, 0], [0, c.minZ - PLAYER_R - player.z], [0, c.maxZ + PLAYER_R - player.z]];
            opts.sort((a, b) => Math.abs(a[0] + a[1]) - Math.abs(b[0] + b[1]));
            player.x += opts[0][0]; player.z += opts[0][1];
          }
        }
      } else {
        const dx = player.x - c.x, dz = player.z - c.z, dd = Math.hypot(dx, dz), min = c.r + PLAYER_R;
        if (dd < min && dd > 1e-4) { player.x = c.x + dx / dd * min; player.z = c.z + dz / dd * min; }
      }
    }
  }

  // places menu
  const PLACES = [
    ['Go to…', null],
    ['Centre', [0, 3, AREA.center]],
    ['Desk & laptop', [0, -7.4, AREA.desk]],
    ['Running', [7.6, 0.6, AREA.running]],
    ['Woodworking', [5.9, -5.6, AREA.wood]],
    ['Photos', [-9.7, -2, AREA.photos]],
    ['Family', [-5.4, 5.4, AREA.family]],
    ['Concert', [-2.2, 5.2, { x: 3, z: 11.6 }]],
    ['Mixer (X32)', [1.6, 3.7, { x: 3, z: 4.4 }]],
    ['Telescope', [8.0, 4.4, AREA.telescope]]
  ];
  const sel = $('places');
  sel.innerHTML = PLACES.map(([n], i) => `<option value="${i}">${esc(n)}</option>`).join('');
  sel.onchange = () => {
    if (scope.on) exitScope();
    const p = PLACES[+sel.value][1];
    if (p) {
      const [px, pz, target] = p;
      player.x = px; player.z = pz;
      player.yaw = target === AREA.center ? 0 : Math.atan2(-(target.x - px), -(target.z - pz));
      player.pitch = -0.08;
      collide();
    }
    sel.value = 0; sel.blur();
  };

  /* ------------------------------------------------ theme */
  function setTheme(t) {
    const dark = t === 'dark';
    hemi.intensity = dark ? 0.75 : 2.4;
    sun.intensity = dark ? 0.35 : 1.4;
    hemi.color.set(dark ? '#9fb8ff' : '#fff4f6');
  }
  setTheme(theme);

  /* ------------------------------------------------ loop */
  let last = performance.now();
  let frame = 0;
  function tick(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const t = now / 1000;
    if (inputEnabled && !overlayOpen && !scope.on) {
      let f = 0, s = 0;
      if (keys.has('KeyW') || keys.has('ArrowUp')) f += 1;
      if (keys.has('KeyS') || keys.has('ArrowDown')) f -= 1;
      if (keys.has('KeyA')) s -= 1;
      if (keys.has('KeyD')) s += 1;
      if (keys.has('ArrowLeft')) player.yaw += 1.8 * dt;
      if (keys.has('ArrowRight')) player.yaw -= 1.8 * dt;
      f -= joy.y; s += joy.x;
      const len = Math.hypot(f, s);
      if (len > 0.05) {
        const speed = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 5.5 : 3.2) * Math.min(1, len) / Math.max(len, 1);
        const sin = Math.sin(player.yaw), cos = Math.cos(player.yaw);
        player.x += (-sin * f + cos * s) * speed * dt;
        player.z += (-cos * f - sin * s) * speed * dt;
        collide();
      }
    }
    if (scope.on) {
      camera.position.copy(scope.eye);
      camera.rotation.set(scope.basePitch + scope.pitch, scope.baseYaw + scope.yaw, 0);
    } else {
      camera.position.set(player.x, EYE, player.z);
      camera.rotation.set(player.pitch, player.yaw, 0);
    }

    const beat = 60 / audio.bpm;
    for (const a of animated) a.update(t, dt);
    for (const p of people) animatePerson(p, t, beat);

    // concert gets louder as you get closer
    const dc = Math.hypot(player.x - concert.x, player.z - concert.z);
    const lvl = THREE.MathUtils.clamp(1 - (dc - 2.5) / 14, 0, 1);
    audio.setLevel(lvl * lvl * 0.9);

    if (frame++ % 6 === 0) updateNear();
    renderer.render(scene, camera);
    watchFps(now);
  }

  // Frame-rate watcher: on a slow device, lower the rendering resolution step by step;
  // when the frame rate stays high again, raise it back (up to the original maxPR).
  // Hysteresis: drop below 45 fps, raise only after several windows at 57+ fps, and if
  // a raise causes a drop right away, wait twice as long before trying that again.
  // If it is still slow at the lowest resolution, offer boring mode (once).
  const MIN_PR = 0.6, STEP = 0.25;
  const perf = { start: 0, frames: 0, slowAtMin: 0, offered: false, good: 0, need: 3, justRaised: false };
  function setPR(v) { pixelRatio = v; renderer.setPixelRatio(v); onResize(); }
  function watchFps(now) {
    if (!inputEnabled || document.hidden) { perf.start = 0; return; }
    if (!perf.start) { perf.start = now; perf.frames = 0; return; }
    perf.frames++;
    const span = now - perf.start;
    if (span < 2000) return;
    const fps = perf.frames * 1000 / span;
    perf.start = now; perf.frames = 0;
    const raised = perf.justRaised; perf.justRaised = false;
    if (fps < 45) {
      perf.good = 0;
      if (raised) perf.need = Math.min(perf.need * 2, 48);  // that raise was too much: back off
      if (pixelRatio > MIN_PR + 0.01) setPR(Math.max(MIN_PR, pixelRatio - STEP));
      else if (fps < 24) {
        if (++perf.slowAtMin >= 2 && !perf.offered) { perf.offered = true; onSlow?.(fps); }
      } else perf.slowAtMin = 0;
      return;
    }
    perf.slowAtMin = 0;
    if (fps >= 57 && pixelRatio < maxPR - 0.01) {
      if (++perf.good >= perf.need) {
        perf.good = 0; perf.justRaised = true;
        setPR(Math.min(maxPR, pixelRatio + STEP));
      }
    } else perf.good = 0;
  }

  function onResize() {
    const w = container.clientWidth, h = container.clientHeight;
    if (!w || !h) return;
    camera.aspect = w / h; camera.updateProjectionMatrix();
    renderer.setSize(w, h);
  }
  addEventListener('resize', onResize);
  document.addEventListener('visibilitychange', () => { if (document.hidden) audio.suspend(); else if (running) audio.resume(); });

  let running = false;
  function run() { if (running) return; running = true; last = performance.now(); renderer.setAnimationLoop(tick); }
  run(); // render the scene behind the intro screen
  canvas.style.cursor = 'grab';

  return {
    start() { inputEnabled = true; audio.start(); run(); },
    pause(soft) {
      inputEnabled = false; keys.clear(); $('action-btn').hidden = true;
      if (soft) return;
      running = false; renderer.setAnimationLoop(null); audio.suspend();
    },
    resume() { onResize(); inputEnabled = true; run(); audio.resume(); },
    setTheme,
    get pixelRatio() { return pixelRatio; },
    teleport(x, z, yaw = 0, pitch = 0) { player.x = x; player.z = z; player.yaw = yaw; player.pitch = pitch; }
  };
}
