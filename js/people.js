import * as THREE from '../vendor/three.module.js';
import { textSprite } from './textures.js';
import { vcMaterial, isPlain, bake, concat } from './merge.js';

const matCache = new Map();
export function mat(color, extra = {}) {
  const key = color + JSON.stringify(extra);
  if (!matCache.has(key)) matCache.set(key, new THREE.MeshLambertMaterial({ color, ...extra }));
  return matCache.get(key);
}

const G = {
  leg: new THREE.BoxGeometry(0.13, 0.85, 0.15),
  thigh: new THREE.BoxGeometry(0.135, 0.36, 0.155),
  shin: new THREE.BoxGeometry(0.12, 0.5, 0.135),
  shoe: new THREE.BoxGeometry(0.14, 0.08, 0.26),
  torsoM: new THREE.CylinderGeometry(0.21, 0.17, 0.62, 10),
  torsoF: new THREE.CylinderGeometry(0.17, 0.25, 0.62, 10),
  arm: new THREE.BoxGeometry(0.09, 0.58, 0.1),
  hand: new THREE.SphereGeometry(0.055, 8, 6),
  neck: new THREE.CylinderGeometry(0.05, 0.05, 0.1, 8),
  head: new THREE.SphereGeometry(0.13, 16, 12),
  sclera: new THREE.SphereGeometry(0.028, 10, 8),
  iris: new THREE.SphereGeometry(0.017, 8, 6),
  hair: new THREE.SphereGeometry(0.138, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.55),
  hairLong: new THREE.BoxGeometry(0.27, 0.36, 0.07),
  shadow: new THREE.CircleGeometry(0.38, 16),
  // beard: shell around the lower face (front half), below the nose
  beardShort: new THREE.SphereGeometry(0.134, 20, 10, Math.PI / 2 - 1.3, 2.6, Math.PI * 0.63, Math.PI * 0.27),
  beardFull: new THREE.SphereGeometry(0.145, 20, 10, Math.PI / 2 - 1.35, 2.7, Math.PI * 0.6, Math.PI * 0.32),
  chin: new THREE.SphereGeometry(0.07, 12, 8),
  moustache: new THREE.BoxGeometry(0.085, 0.022, 0.025)
};
const shadowMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.22, depthWrite: false });
const PANTS = ['#2f3e5c', '#3a3a3a', '#5b4636', '#22303f'];

export function makePerson(p, { label = true, interactive = true, kind = 'person' } = {}) {
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  const H = Number(p.height) || 1.75;
  body.scale.setScalar(H / 1.75);
  const skin = mat(p.skinColor || '#f1c8a5');
  const shirt = mat(p.shirtColor || '#5577aa');
  const pants = mat(p.pantsColor || PANTS[(p.name || '').length % PANTS.length]);
  const hairM = mat(p.hairColor || '#3a2a1c');
  const female = String(p.sex || '').toLowerCase().startsWith('f');

  const legs = [], thighs = [], shins = [], shoes = [], sleeves = [];
  for (const s of [-1, 1]) {
    const hip = new THREE.Group(); hip.position.set(0.09 * s, 0.85, 0); body.add(hip);
    // thigh + shin, so trousers can become running shorts
    const thigh = new THREE.Mesh(G.thigh, pants); thigh.position.y = -0.18; hip.add(thigh);
    const shin = new THREE.Mesh(G.shin, pants); shin.position.y = -0.6; hip.add(shin);
    const shoe = new THREE.Mesh(G.shoe, mat('#222')); shoe.position.set(0, -0.82, 0.04); hip.add(shoe);
    legs.push(hip); thighs.push(thigh); shins.push(shin); shoes.push(shoe);
  }
  const torso = new THREE.Mesh(female ? G.torsoF : G.torsoM, shirt); torso.position.y = 1.15; body.add(torso);
  const arms = [];
  for (const s of [-1, 1]) {
    const sh = new THREE.Group(); sh.position.set((female ? 0.21 : 0.25) * s, 1.42, 0); body.add(sh);
    const arm = new THREE.Mesh(G.arm, shirt); arm.position.y = -0.29; sh.add(arm); sleeves.push(arm);
    const hand = new THREE.Mesh(G.hand, skin); hand.position.y = -0.6; sh.add(hand);
    sh.rotation.z = 0.08 * s;
    arms.push(sh);
  }
  const neck = new THREE.Mesh(G.neck, skin); neck.position.y = 1.5; body.add(neck);
  const headG = new THREE.Group(); headG.position.y = 1.62; body.add(headG);
  headG.add(new THREE.Mesh(G.head, skin));
  for (const s of [-1, 1]) {
    const sc = new THREE.Mesh(G.sclera, mat('#ffffff')); sc.position.set(0.047 * s, 0.015, 0.105); sc.scale.z = 0.6; headG.add(sc);
    const ir = new THREE.Mesh(G.iris, mat(p.eyeColor || '#4a3020')); ir.position.set(0.047 * s, 0.015, 0.124); ir.scale.z = 0.5; headG.add(ir);
  }
  const hair = new THREE.Mesh(G.hair, hairM); hair.rotation.x = -0.35; hair.position.set(0, 0.01, -0.01); headG.add(hair);
  if (female) { const hl = new THREE.Mesh(G.hairLong, hairM); hl.position.set(0, -0.12, -0.1); headG.add(hl); }
  // beard: true / "full", "short" (stubble-like) or "moustache"; colour from beardColor, else hairColor
  const beard = p.beard === true ? 'full' : String(p.beard || '').toLowerCase();
  if (['full', 'short', 'moustache'].includes(beard)) {
    const bm = mat(p.beardColor || p.hairColor || '#3a2a1c');
    if (beard !== 'moustache') headG.add(new THREE.Mesh(beard === 'full' ? G.beardFull : G.beardShort, bm));
    if (beard === 'full') { const c = new THREE.Mesh(G.chin, bm); c.position.set(0, -0.12, 0.07); c.scale.set(1, 1.0, 0.8); headG.add(c); }
    const mo = new THREE.Mesh(G.moustache, bm); mo.position.set(0, -0.042, 0.122); headG.add(mo);
  }

  const shadow = new THREE.Mesh(G.shadow, shadowMat); shadow.rotation.x = -Math.PI / 2; shadow.position.y = 0.01; root.add(shadow);

  if (label && p.name) {
    const sp = textSprite(p.name, { size: 0.22 });
    sp.position.y = H + 0.3; root.add(sp);
    root.userData.label = sp;
  }

  root.userData.parts = { body, arms, legs, headG, torso, thighs, shins, shoes, sleeves };
  root.userData.outfit = { shirt, pants, skin };
  root.userData.phase = Math.random() * Math.PI * 2;
  root.userData.anim = 'idle';
  if (interactive) {
    root.userData.interactive = { kind, data: p, label: p.name, range: 6 };
  }
  // fewer draw calls: merge the plain-coloured pieces of each moving part into one mesh.
  // (My own avatar stays unmerged because it changes clothes.)
  if (kind !== 'me') for (const part of [body, headG, ...arms, ...legs]) compactGroup(part);
  return root;
}

// Per-frame animation. beat = seconds per beat (concert sync)
function compactGroup(group) {
  const meshes = group.children.filter(c => c.isMesh && isPlain(c.material));
  if (meshes.length < 2) return;
  const geos = meshes.map(m => { m.updateMatrix(); return bake(m.geometry, m.matrix, { color: m.material.color }); });
  meshes.forEach(m => group.remove(m));
  group.add(new THREE.Mesh(concat(geos), vcMaterial));
  geos.forEach(g => g.dispose());
}

// Swap clothes: { shirt, sleeves, shorts, shoes } colours or materials; null = back to normal
export function setOutfit(pers, o) {
  const P = pers.userData.parts, O = pers.userData.outfit;
  const m = c => (typeof c === 'string' ? mat(c) : c);
  P.torso.material = o ? m(o.shirt) : O.shirt;
  P.sleeves.forEach(a => { a.material = o ? m(o.sleeves || o.shirt) : O.shirt; });
  P.thighs.forEach(l => { l.material = o ? m(o.shorts) : O.pants; });
  P.shins.forEach(l => { l.material = o ? O.skin : O.pants; });
  P.shoes.forEach(l => { l.material = o ? m(o.shoes || '#222') : mat('#222'); });
}

export function animatePerson(pers, t, beat = 0.5) {
  const { body, arms, legs, headG } = pers.userData.parts;
  const ph = pers.userData.phase;
  if (pers.userData.lastAnim !== pers.userData.anim) {   // reset pose when the activity changes
    pers.userData.lastAnim = pers.userData.anim;
    body.position.set(0, 0, 0); body.rotation.set(0, 0, 0); headG.rotation.set(0, 0, 0);
    legs.forEach(l => l.rotation.set(0, 0, 0));
    arms.forEach((a, i) => a.rotation.set(0, 0, i ? 0.08 : -0.08));
  }
  switch (pers.userData.anim) {
    case 'walk': case 'run': {
      const run = pers.userData.anim === 'run', f = run ? 11 : 6.5, a = run ? 0.9 : 0.45;
      const sw = Math.sin(t * f);
      legs[0].rotation.x = sw * a; legs[1].rotation.x = -sw * a;
      arms[0].rotation.x = -sw * a * 0.9 - (run ? 0.4 : 0); arms[1].rotation.x = sw * a * 0.9 - (run ? 0.4 : 0);
      body.position.y = Math.abs(Math.cos(t * f)) * (run ? 0.07 : 0.025);
      body.rotation.x = run ? 0.12 : 0;
      break;
    }
    case 'type': {   // sitting at the desk, typing
      legs[0].rotation.x = legs[1].rotation.x = -1.5;
      body.position.y = -0.4;
      arms[0].rotation.x = -1.1 + Math.max(0, Math.sin(t * 14)) * 0.08;
      arms[1].rotation.x = -1.1 + Math.max(0, Math.sin(t * 14 + 2)) * 0.08;
      headG.rotation.x = 0.15;
      break;
    }
    case 'look': {   // looking at photos
      headG.rotation.x = -0.1 + Math.sin(t * 0.5) * 0.05;
      headG.rotation.y = Math.sin(t * 0.35) * 0.5;
      arms[1].rotation.x = -0.2;
      break;
    }
    case 'dance': {
      const b = (t / beat) * Math.PI * 2;
      body.position.y = Math.abs(Math.sin(b / 2 + ph)) * 0.18;
      arms[0].rotation.x = -2.6 + Math.sin(b + ph) * 0.4;
      arms[1].rotation.x = -2.6 + Math.cos(b + ph) * 0.4;
      arms[0].rotation.z = -0.3; arms[1].rotation.z = 0.3;
      headG.rotation.x = Math.sin(b + ph) * 0.15;
      break;
    }
    case 'drum': {
      const b = (t / beat) * Math.PI * 4;
      arms[0].rotation.x = -0.9 + Math.max(0, Math.sin(b)) * 0.5;
      arms[1].rotation.x = -0.9 + Math.max(0, Math.sin(b + Math.PI)) * 0.5;
      headG.rotation.x = Math.abs(Math.sin(b / 2)) * 0.15;
      break;
    }
    case 'guitar': {
      const b = (t / beat) * Math.PI * 2;
      arms[0].rotation.x = -1.0; arms[0].rotation.z = 0.5;
      arms[1].rotation.x = -0.6 + Math.sin(b * 2) * 0.25;
      body.rotation.z = Math.sin(b / 2 + ph) * 0.05;
      headG.rotation.x = Math.max(0, Math.sin(b)) * 0.2;
      break;
    }
    case 'sing': {
      const b = (t / beat) * Math.PI * 2;
      arms[1].rotation.x = -1.4; arms[1].rotation.z = 0.35;
      arms[0].rotation.x = Math.sin(b / 2) * 0.6 - 0.6;
      body.rotation.y = Math.sin(b / 4) * 0.2;
      break;
    }
    case 'mix': {
      const b = (t / beat) * Math.PI * 2;
      arms[0].rotation.x = -0.75 + Math.sin(t * 1.3) * 0.12;
      arms[1].rotation.x = -0.75 + Math.sin(t * 1.7 + 1) * 0.12;
      headG.rotation.x = 0.25 + Math.max(0, Math.sin(b)) * 0.1;
      break;
    }
    case 'sit': {
      legs[0].rotation.x = legs[1].rotation.x = -1.5;
      body.position.y = -0.4;
      arms[0].rotation.x = arms[1].rotation.x = -0.45;
      headG.rotation.y = Math.sin(t * 0.3 + ph) * 0.3;
      break;
    }
    default: {
      body.position.y = Math.sin(t * 1.5 + ph) * 0.01;
      headG.rotation.y = Math.sin(t * 0.4 + ph) * 0.35;
      arms[0].rotation.x = Math.sin(t * 1.2 + ph) * 0.05;
      arms[1].rotation.x = -Math.sin(t * 1.2 + ph) * 0.05;
    }
  }
}
