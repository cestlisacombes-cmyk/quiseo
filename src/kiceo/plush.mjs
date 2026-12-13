// Modele du dino peluche + animations (clips glTF)
export const FUR_LAYERS = 14;
export function makeFurPixels(N = 512) {
  let s = 12345; const rnd = () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296);
  const d = new Uint8Array(N * N * 4);
  for (let i = 0; i < N * N; i++) {
    const h = Math.pow(rnd(), 0.6), v = 0.85 + rnd() * 0.3;
    d[i * 4] = Math.min(255, 255 * v); d[i * 4 + 1] = Math.min(255, 255 * v); d[i * 4 + 2] = Math.min(255, 255 * v); d[i * 4 + 3] = 255 * h;
  }
  return d;
}

export function buildPlush(THREE, opts = {}) {
  const L = opts.layers ?? FUR_LAYERS, FUR = 0.032;
  const fur = new THREE.MeshPhysicalMaterial({
    name: 'fourrure', color: 0x474e35, roughness: 1,
    sheen: 1, sheenColor: new THREE.Color(0x868c6d), sheenRoughness: 0.5,
  });
  const shellMats = [];
  for (let k = 1; k <= L; k++) {
    const t = k / L, c = new THREE.Color(0x474e35).lerp(new THREE.Color(0x868c6d), Math.pow(t, 1.2));
    const m = new THREE.MeshStandardMaterial({ name: 'poil_' + k, color: c, roughness: 1, alphaTest: 0.08 + t * 0.85, map: opts.furTex || null, side: THREE.FrontSide });
    shellMats.push(m);
  }
  const VL = 6, velMats = [];
  for (let k = 1; k <= VL; k++) {
    const t = k / VL, c = new THREE.Color(0x8fae2c).lerp(new THREE.Color(0xc8df6c), t);
    velMats.push(new THREE.MeshStandardMaterial({ name: 'velours_' + k, color: c, roughness: 1, alphaTest: 0.05 + t * 0.7, map: opts.furTex || null }));
  }
  const lime = new THREE.MeshPhysicalMaterial({
    name: 'velours_vert', color: 0x9dbc34, roughness: 0.9,
    sheen: 0.8, sheenColor: new THREE.Color(0xe6f7a0), sheenRoughness: 0.4,
  });
  const hornGeo = (r, h, bend = 0) => { const pts = []; for (let i = 0; i <= 12; i++) { const t = i / 12; pts.push(new THREE.Vector2(r * (1 - 0.55 * t), h * 0.8 * t)); } const rt = r * 0.45; for (let i = 1; i <= 8; i++) { const a = (Math.PI / 2) * i / 8; pts.push(new THREE.Vector2(Math.cos(a) * rt, h * 0.8 + Math.sin(a) * rt)); } const g = new THREE.LatheGeometry(pts, 20), q = g.attributes.position; for (let i = 0; i < q.count; i++) { const t = q.getY(i) / h; q.setZ(i, q.getZ(i) - bend * h * t * t); q.setY(i, q.getY(i) * (1 - 0.15 * bend * t)); } return g; };
  const eyeMat = new THREE.MeshPhysicalMaterial({ name: 'yeux', color: 0x0b0b0b, roughness: 0.15, clearcoat: 1 });

  const root = new THREE.Group(); root.name = 'Dino';
  const mesh = (geo, mat, name) => { const m = new THREE.Mesh(geo, mat); m.name = name; m.castShadow = true; m.receiveShadow = true; return m; };
  const setRest = (o) => { o.userData.rest = o.quaternion.clone(); o.userData.restPos = o.position.clone(); };
  // Maillage a poils : base opaque + coques (shell fur) qui suivent les normales
  function furry(geo, name, parent, pos, skel, vel) {
    geo.computeVertexNormals();
    { // lisse les coutures : meme position => meme normale
      const P0 = geo.attributes.position, N0 = geo.attributes.normal, m = new Map();
      for (let i = 0; i < P0.count; i++) { const k = P0.getX(i).toFixed(4) + ',' + P0.getY(i).toFixed(4) + ',' + P0.getZ(i).toFixed(4); (m.get(k) || m.set(k, []).get(k)).push(i); }
      for (const ids of m.values()) if (ids.length > 1) { const v = new THREE.Vector3(); ids.forEach((i) => v.add(new THREE.Vector3().fromBufferAttribute(N0, i))); v.normalize(); ids.forEach((i) => N0.setXYZ(i, v.x, v.y, v.z)); }
    }
    const BM = vel ? lime : fur, SM = vel ? velMats : shellMats, LL = vel ? VL : L, LEN = vel ? 0.005 : FUR, DR = vel ? 0 : 0.01;
    const mk = (g, m) => skel ? new THREE.SkinnedMesh(g, m) : new THREE.Mesh(g, m);
    const base = mk(geo, BM); base.name = name; base.castShadow = base.receiveShadow = true; if (pos) base.position.copy(pos); parent.add(base);
    const P = geo.attributes.position, Nn = geo.attributes.normal;
    for (let k = 1; k <= LL; k++) {
      const t = k / LL, g = geo.clone(), q = g.attributes.position;
      for (let i = 0; i < q.count; i++) {
        q.setXYZ(i, P.getX(i) + Nn.getX(i) * LEN * t, P.getY(i) + Nn.getY(i) * LEN * t - DR * t * t, P.getZ(i) + Nn.getZ(i) * LEN * t);
      }
      const s = mk(g, SM[k - 1]); s.name = name + '_poil_' + k; s.castShadow = false; s.receiveShadow = true;
      base.add(s);
    }
    if (skel) { root.updateMatrixWorld(true); base.bind(skel); base.children.forEach((c) => c.isSkinnedMesh && c.bind(skel, base.bindMatrix)); }
    return base;
  }

  const velvet = (geo, name, parent) => { const g = new THREE.Group(); g.name = name; parent.add(g); furry(geo, name + '_v', g, null, null, true); return g; };

  // Corps en forme de poire
  const BY = 0.84;
  const prof = [[0, 0.0], [0.24, 0.02], [0.36, 0.12], [0.41, 0.3], [0.39, 0.5], [0.33, 0.7], [0.24, 0.86], [0.12, 0.95], [0, 0.98]];
  const body = new THREE.Group(); body.name = 'corps'; root.add(body);
  const bodyGeo = new THREE.LatheGeometry(prof.map(([r, y]) => new THREE.Vector2(r, y)), 40, Math.PI); bodyGeo.scale(1, BY, 0.85);
  furry(bodyGeo, 'corps_mesh', body);
  const radiusAt = (y) => { for (let i = 1; i < prof.length; i++) { const [r0, y0] = prof[i - 1], [r1, y1] = prof[i]; if (y <= y1) return r0 + (r1 - r0) * (y - y0) / (y1 - y0); } return 0; };

  // Pics sur le dos
  const spikeGeo = new THREE.ConeGeometry(0.05, 0.1, 12); spikeGeo.translate(0, 0.05, 0);
  for (let i = 0; i < 7; i++) {
    const y = 0.86 - i * 0.11, r = radiusAt(y) * 0.85, s = 0.6 + i * 0.09;
    const sp = velvet(spikeGeo.clone(), 'pic_dos_' + i, body);
    sp.position.set(0, y * BY, -r + 0.03); sp.rotation.x = -1.35 - i * 0.03; sp.scale.set(0.45 * s, s, s);
  }

  // Tete : sphere deformee avec un museau arrondi vers l'avant
  const head = new THREE.Group(); head.name = 'tete'; head.position.set(0, 0.86 * BY + 0.03, 0.04); body.add(head);
  const HS = new THREE.Vector3(0.32, 0.29, 0.315), HC = new THREE.Vector3(0, 0.24, 0.02);
  const sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const deform = (v) => { v.x *= 1 - 0.14 * v.y + 0.04 * Math.max(0, -v.y); v.z *= 1 - 0.05 * v.y; const z0 = v.z, pinch = 1 - 0.1 * Math.exp(-(((z0 - 0.35) / 0.22) ** 2)) + 0.12 * sst(0.55, 1, z0); v.x *= pinch; v.y = 0.1 + (v.y - 0.1) * (1 + (pinch - 1) * 0.6); { const fr = sst(-0.25, 0.35, z0), fl = -0.48; if (v.y < fl) v.y = fl + (v.y - fl) * (1 - 0.5 * fr); } const s = sst(-0.3, 0.75, v.z); v.z += 0.2 * s; v.y -= 0.1 * s * (0.5 + 0.5 * Math.max(0, v.z)); v.x *= 1 - 0.03 * s; v.y *= v.y < 0 ? 1 + 0.08 * s : 1; return v; };
  const onHead = (x, y, z, out = 0) => { const v = deform(new THREE.Vector3(x, y, z).normalize()); return v.multiply(HS).add(HC).add(new THREE.Vector3(x, y, z).normalize().multiplyScalar(out)); };
  const hg = new THREE.SphereGeometry(1, 44, 32), hp = hg.attributes.position, tv = new THREE.Vector3();
  for (let i = 0; i < hp.count; i++) { tv.fromBufferAttribute(hp, i); deform(tv).multiply(HS); hp.setXYZ(i, tv.x, tv.y, tv.z); }
  furry(hg, 'tete_mesh', head, HC);
  for (const sx of [-1, 1]) {
    const e = mesh(new THREE.SphereGeometry(0.024, 16, 12), eyeMat, sx < 0 ? 'oeil_droit' : 'oeil_gauche');
    e.position.copy(onHead(0.5 * sx, 0.5, 0.62, 0.012)); head.add(e);
    const h = velvet(hornGeo(0.058, 0.17, 0.7), sx < 0 ? 'corne_droite' : 'corne_gauche', head);
    h.position.copy(onHead(0.48 * sx, 0.82, 0.25, -0.03)); h.rotation.set(0.15, 0, -0.42 * sx);
  }
  const nh = velvet(hornGeo(0.05, 0.14, 0.3), 'corne_nez', head);
  nh.position.copy(onHead(0, 0.62, 0.78, 0.005)); nh.rotation.x = 0.55;

  // Collerette festonnee, legerement courbee vers l'avant
  const sh = new THREE.Shape(), a0 = -0.45, a1 = Math.PI + 0.45, N = 90;
  for (let i = 0; i <= N; i++) {
    const a = a0 + (a1 - a0) * i / N, R = 0.4 + 0.06 * Math.abs(Math.sin(((a - a0) / (a1 - a0)) * Math.PI * 5));
    i ? sh.lineTo(Math.cos(a) * R, Math.sin(a) * R) : sh.moveTo(Math.cos(a) * R, Math.sin(a) * R);
  }
  for (let i = N; i >= 0; i--) { const a = a0 + (a1 - a0) * i / N; sh.lineTo(Math.cos(a) * 0.16, Math.sin(a) * 0.16); }
  const fg = new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.025, bevelSegments: 3, curveSegments: 4 });
  const p = fg.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, p.getZ(i) + 0.75 * (x * x) + 0.2 * y * y); }
  fg.computeVertexNormals();
  { const uv = fg.attributes.uv; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i) * 2 + p.getZ(i) * 1.5, p.getY(i) * 2 + p.getZ(i) * 1.5); }
  const frill = velvet(fg, 'collerette', head); frill.position.set(0, 0.2, -0.16); frill.rotation.x = -0.5; frill.scale.set(1.05, 0.85, 1);

  // Membres souples : un seul maillage deforme par une chaine d'os (fin au depart, large au bout)
  function chain(parent, name, n, len, r0, r1, spikes) {
    let pa = parent, first; const bones = [];
    for (let i = 0; i < n; i++) {
      const b = new THREE.Bone(); b.name = name + '_' + (i + 1);
      if (i) b.position.y = -len; pa.add(b); if (!i) first = b; bones.push(b);
      const r = r0 + (r1 - r0) * Math.pow(i / Math.max(1, n - 1), 1.3);
      if (spikes) for (let k = 0; k < 2; k++) {
        const s = velvet(spikeGeo.clone(), name + '_pic_' + i + k, b), sc = 1.05 - (i * 2 + k) * 0.08;
        s.position.set(0, -len * (0.25 + k * 0.5), -r + 0.02); s.rotation.x = -Math.PI / 2; s.scale.set(0.45 * sc, sc, sc);
      }
      pa = b;
    }
    first.userData.build = () => {
      const T = n * len, rad = (y) => r0 + (r1 - r0) * Math.pow(Math.min(1, Math.max(0, -y / T)), 1.3), pts = [];
      for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + (Math.PI / 2) * i / 10; pts.push(new THREE.Vector2(Math.cos(a) * r1, -T + Math.sin(a) * r1)); }
      for (let i = 1; i < 24; i++) { const y = -T + T * i / 24; pts.push(new THREE.Vector2(rad(y), y)); }
      for (let i = 0; i <= 8; i++) { const a = (Math.PI / 2) * i / 8; pts.push(new THREE.Vector2(Math.cos(a) * r0, Math.sin(a) * r0)); }
      const geo = new THREE.LatheGeometry(pts, 24, Math.PI), P = geo.attributes.position, si = [], sw = [];
      for (let v = 0; v < P.count; v++) {
        const s = Math.min(n - 1e-4, Math.max(0, -P.getY(v) / len)), i = Math.floor(s), f = s - i;
        let j = f < 0.5 ? i - 1 : i + 1, wj = f < 0.5 ? 0.5 - f : f - 0.5;
        if (j < 0 || j >= n) { j = i; wj = 0; }
        si.push(i, j, 0, 0); sw.push(1 - wj, wj, 0, 0);
      }
      geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
      geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
      const skel = new THREE.Skeleton(bones);
      const holder = new THREE.Object3D(); holder.name = name + '_peau'; holder.position.copy(first.position); holder.quaternion.copy(first.quaternion); parent.add(holder);
      furry(geo, name + '_mesh', holder, null, skel);
    };
    return first;
  }
  const rig = { root, body, head, arms: [], legs: [], tail: null };
  for (const sx of [-1, 1]) {
    const arm = chain(body, sx < 0 ? 'bras_droit' : 'bras_gauche', 5, 0.14, 0.055, 0.12);
    arm.position.set(0.27 * sx, 0.7 * BY, 0.05); arm.rotation.set(0.15, 0, 0.55 * sx);
    rig.arms.push({ g: arm, side: sx });
    const leg = chain(body, sx < 0 ? 'jambe_droite' : 'jambe_gauche', 3, 0.12, 0.09, 0.11);
    leg.position.set(0.18 * sx, 0.15, 0.1); leg.rotation.set(-1.4, 0, 0.18 * sx);
    rig.legs.push({ g: leg, side: sx });
  }
  rig.tail = chain(body, 'queue', 4, 0.12, 0.1, 0.05, true);
  rig.tail.position.set(0, 0.12, -0.22); rig.tail.rotation.set(1.55, 0, 0);
  [...rig.arms, ...rig.legs].forEach((x) => x.g.userData.build()); rig.tail.userData.build();
  root.traverse((o) => { if (o.isGroup || o.isBone) setRest(o); });
  return rig;
}

// Animations calculees puis cuites en clips (lisibles dans Blender, Godot, etc.)
export function makeClips(THREE, rig) {
  const S = Math.sin, PI = Math.PI;
  const nodes = []; rig.root.traverse((o) => { if (o.isGroup || o.isBone) nodes.push(o); });
  const segs = (g) => { const a = []; let c = g; while (c) { a.push(c); c = c.children.find((k) => k.isBone); } return a; };
  const A = rig.arms.map((a) => ({ s: segs(a.g), side: a.side })), L = rig.legs.map((l) => ({ s: segs(l.g), side: l.side })), T = segs(rig.tail);

  const anims = {
    Respire: { d: 3, f(t, P) {
      const w = 2 * PI * t / 3;
      P.pos(rig.body, 0, 0.008 * S(w), 0); P.rot(rig.head, 0.05 * S(w), 0, 0.08 * S(w / 1 + 1));
      A.forEach((a) => a.s.forEach((g, i) => P.rot(g, 0.06 * S(w - i * 0.6), 0, 0.04 * a.side * S(w - i * 0.6))));
      T.forEach((g, i) => P.rot(g, 0, 0.12 * S(w - i * 0.7), 0));
    } },
    Coucou: { d: 1.6, f(t, P) {
      const w = 2 * PI * t / 1.6;
      P.rot(rig.head, 0, 0.1, -0.15 + 0.05 * S(w));
      const a = A.find((x) => x.side > 0);
      a.s.forEach((g, i) => P.rot(g, 0, 0, i ? 0.45 * S(w - i * 0.8) : 2.0 + 0.25 * S(w)));
      const b = A.find((x) => x.side < 0);
      b.s.forEach((g, i) => P.rot(g, 0.05 * S(w - i), 0, 0));
      T.forEach((g, i) => P.rot(g, 0, 0.25 * S(w - i * 0.7), 0));
    } },
    Danse: { d: 2, f(t, P) {
      const w = 2 * PI * t / 2;
      P.pos(rig.body, 0, 0.04 * Math.abs(S(w * 2)), 0); P.rot(rig.body, 0, 0.35 * S(w), 0.08 * S(w));
      P.rot(rig.head, 0.12 * S(w * 2), 0, -0.15 * S(w));
      A.forEach((a) => a.s.forEach((g, i) => P.rot(g, 0, 0, i ? 0.5 * a.side * S(w * 2 - i * 0.9 + a.side) : a.side * (1.7 + 0.5 * S(w * 2 + a.side)))));
      L.forEach((l) => l.s.forEach((g, i) => P.rot(g, i ? 0 : 0.25 * S(w * 2 + l.side * PI / 2), 0, 0)));
      T.forEach((g, i) => P.rot(g, 0, 0.4 * S(w * 2 - i * 0.8), 0));
    } },
    Calin: { d: 3, f(t, P) {
      const k = 0.5 - 0.5 * Math.cos(2 * PI * t / 3);
      P.rot(rig.body, 0.1 * k, 0, 0); P.rot(rig.head, 0.15 * k, 0, 0.2 * k);
      A.forEach((a) => a.s.forEach((g, i) => P.rot(g, i ? -0.25 * k : -1.3 * k, i ? 0 : 0, i ? 0.55 * k * -a.side : -0.35 * k * a.side)));
      T.forEach((g, i) => P.rot(g, 0, 0.15 * k * S(i), 0));
    } },
    Oui: { d: 1.2, f(t, P) {
      const w = 2 * PI * t / 1.2;
      P.rot(rig.head, 0.22 * S(w * 2), 0, 0);
      A.forEach((a) => a.s.forEach((g, i) => P.rot(g, 0.08 * S(w * 2 - i), 0, 0)));
    } },
    Non: { d: 1.2, f(t, P) {
      const w = 2 * PI * t / 1.2;
      P.rot(rig.head, 0, 0.4 * S(w * 2), 0);
      A.forEach((a) => a.s.forEach((g, i) => P.rot(g, 0, 0, 0.1 * a.side * S(w * 2 - i * 0.8))));
      T.forEach((g, i) => P.rot(g, 0, -0.3 * S(w * 2 - i * 0.8), 0));
    } },
    Scuba: { d: 1.2, f(t, P) {
      const w = 2 * PI * t / 1.2, nose = A.find((x) => x.side < 0), wave = A.find((x) => x.side > 0);
      P.pos(rig.body, 0, -0.03 * Math.abs(S(w)), 0); P.rot(rig.body, 0.06, 0.12 * S(w), 0);
      P.rot(rig.head, 0.1 + 0.05 * S(w * 2), -0.1 * S(w), 0.12);
      nose.s.forEach((g, i) => i ? P.rot(g, -0.4 + 0.02 * S(w * 2), 0, 0) : P.rotp(g, -1.6 + 0.03 * S(w * 2), 0, 1.1));
      wave.s.forEach((g, i) => i ? P.rot(g, -0.05, 0, 0.35 * S(w * 2 - i * 0.7)) : P.rotp(g, -2.0, 0.45 * S(w * 2), -0.5));
      L.forEach((l) => l.s.forEach((g, i) => P.rot(g, i ? 0 : 0.12 * Math.abs(S(w)), 0, 0)));
      T.forEach((g, i) => P.rot(g, 0, 0.3 * S(w * 2 - i * 0.8), 0));
    } },
    67: { d: 1.0, f(t, P) {
      const w = 2 * PI * t / 1.0;
      P.pos(rig.body, 0, 0.015 * Math.abs(S(w)), 0); P.rot(rig.body, 0, 0, 0.06 * S(w));
      P.rot(rig.head, 0.05, 0.12 * S(w), -0.15 * S(w));
      A.forEach((a) => a.s.forEach((g, i) => {
        const up = 0.35 * S(w) * a.side;
        if (i === 0) P.rotp(g, -0.55 - up * 0.5, 0, -0.45 * a.side);
        else if (i === 1) P.rot(g, -0.85 - up, 0, 0);
        else if (i === 2) P.rot(g, -0.25 - up * 0.4, 0, 0);
        else P.rot(g, 0.1 - 0.15 * S(w - i * 0.6) * a.side, 0, 0.1 * a.side);
      }));
      T.forEach((g, i) => P.rot(g, 0, 0.2 * S(w - i * 0.7), 0));
    } },
    Saut: { d: 1.4, f(t, P) {
      const u = t / 1.4, hop = u < 0.6 ? S(PI * u / 0.6) : 0, sq = u >= 0.6 ? S(PI * (u - 0.6) / 0.4) : 0;
      P.pos(rig.body, 0, 0.45 * hop, 0); P.rot(rig.body, -0.1 * sq, 0, 0);
      P.rot(rig.head, -0.15 * hop + 0.15 * sq, 0, 0);
      A.forEach((a) => a.s.forEach((g, i) => P.rot(g, 0, 0, a.side * (i ? 0.5 * hop * S(PI * u * 3 - i) : 1.6 * hop))));
      L.forEach((l) => l.s.forEach((g, i) => P.rot(g, i ? 0.5 * hop : 0.4 * hop, 0, 0.2 * l.side * hop)));
      T.forEach((g, i) => P.rot(g, -0.3 * hop + 0.2 * sq, 0, 0));
    } },
  };

  const e = new THREE.Euler(), q = new THREE.Quaternion();
  const clips = [];
  for (const name of ['Respire', 'Coucou', 'Danse', 'Calin', 'Oui', 'Non', 'Saut', 'Scuba', '67']) {
    const an = anims[name];
    const fps = 30, n = Math.round(an.d * fps);
    const R = new Map(), Pp = new Map();
    for (const o of nodes) R.set(o, []);
    Pp.set(rig.body, []);
    const times = [];
    for (let f = 0; f <= n; f++) {
      const t = f / fps; times.push(t);
      const cur = new Map(), pos = new Map(), pre = new Map();
      an.f(t % an.d, { rot: (o, x, y, z) => cur.set(o, [x, y, z]), rotp: (o, x, y, z) => pre.set(o, [x, y, z]), pos: (o, x, y, z) => pos.set(o, [x, y, z]) });
      for (const o of nodes) {
        const d = cur.get(o) || [0, 0, 0];
        q.setFromEuler(e.set(d[0], d[1], d[2])); let r = o.userData.rest.clone().multiply(q);
        const pp = pre.get(o); if (pp) r = new THREE.Quaternion().setFromEuler(new THREE.Euler(pp[0], pp[1], pp[2])).multiply(r);
        R.get(o).push(r.x, r.y, r.z, r.w);
      }
      const bp = pos.get(rig.body) || [0, 0, 0], rp = rig.body.userData.restPos;
      Pp.get(rig.body).push(rp.x + bp[0], rp.y + bp[1], rp.z + bp[2]);
    }
    const tracks = [];
    for (const o of nodes) tracks.push(new THREE.QuaternionKeyframeTrack(o.name + '.quaternion', times, R.get(o)));
    tracks.push(new THREE.VectorKeyframeTrack(rig.body.name + '.position', times, Pp.get(rig.body)));
    clips.push(new THREE.AnimationClip(name, an.d, tracks));
  }
  return clips;
}
