import { locale, t as tr } from './locale.js';
import * as T from 'three';
import { createInterior } from './interior.js';
// All distances in island metres, +z faces the dock. No network assets.
const outside = [
  ['shop', 3.15, 0.62, 2.55, 6.5, -2.9],
  ['milkbox', 7.16, -0.87, 6.51, 2.05, -1.85],
  ['beach', -6.5, 4.25, -6.65, 1.58, 4.84],
  ['lighthouse', -8.85, -0.72, -9.6, 6.7, -2.65],
  ['lookout', 5, 4.37, 4.94, 1.2, 5.12],
];
const PI = Math.PI,
  { sin, cos, hypot } = Math,
  clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function mountIsland(container, onEnter, resume = null) {
  const root = document.createElement('div');
  root.className = 'ni-world';
  root.tabIndex = 0;
  root.setAttribute('role', 'region');
  root.setAttribute('aria-label', tr('map.aria'));
  container.append(root);
  const controller = new AbortController(),
    listen = (el, n, fn, opts = {}) =>
      el.addEventListener(n, fn, { ...opts, signal: controller.signal });
  let places = outside.map(([id, ...position]) => [id, tr('map.' + id), ...position]),
    inside = false,
    room = null,
    indoor = null,
    transition = null;
  const exterior = places;
  const sound = (name) => window.CafeSound?.play(name);
  let disposed = false,
    renderer,
    resize,
    frame = 0,
    scene = new T.Scene();
  const geometries = new Set(),
    materials = new Set(),
    textures = new Set();
  const button = (parent, label, cls, fn) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = cls;
    b.textContent = label;
    parent.append(b);
    listen(b, 'click', fn);
    return b;
  };
  function relabel() {
    root.setAttribute('aria-label', tr('map.aria'));
    for (const place of [...exterior, ...places]) place[1] = tr('map.' + place[0]);
    for (const b of root.querySelectorAll('[data-island-place]'))
      b.textContent = tr('map.' + b.dataset.islandPlace);
    const message = root.querySelector('.ni-list p');
    if (message) {
      message.textContent = tr('map.missing');
      return;
    }
    mode.textContent = zoom ? tr(inside ? 'control.room' : 'control.island') : tr('control.zoom');
    reset.textContent = tr(inside ? 'control.leave' : 'control.dock');
    opening.replaceChildren();
    lastStatus = '';
    status();
  }
  locale.on('languageChanged', relabel);
  function release() {
    room?.dispose();
    room = null;
    cancelAnimationFrame(frame);
    resize?.disconnect();
    for (const set of [textures, materials, geometries]) {
      set.forEach((s) => s.dispose());
      set.clear();
    }
    renderer?.dispose();
    scene.clear();
  }
  function destroy() {
    if (disposed) return;
    disposed = true;
    locale.off('languageChanged', relabel);
    controller.abort();
    release();
    renderer?.forceContextLoss();
    root.remove();
    delete container.dataset.islandFallback;
  }
  function fallback() {
    if (disposed) return;
    release();
    controller.abort();
    container.dataset.islandFallback = 'true';
    root.replaceChildren();
    const list = document.createElement('div');
    list.className = 'ni-list';
    const message = document.createElement('p');
    message.textContent = tr('map.missing');
    list.append(message);
    root.append(list);
    for (const [id] of [...outside, ['round'], ['write']]) {
      const b = document.createElement('button');
      b.type = 'button';
      b.textContent = tr('map.' + id);
      b.dataset.islandPlace = id;
      b.onclick = () => onEnter(id);
      list.append(b);
    }
  }
  try {
    const canvas = document.createElement('canvas');
    const context = canvas.getContext('webgl2', {
      antialias: true,
      alpha: false,
      powerPreference: 'low-power',
    });
    if (!context) throw new Error('WebGL2 unavailable');
    renderer = new T.WebGLRenderer({ canvas, context, antialias: true });
    root.append(canvas);
    listen(canvas, 'webglcontextlost', fallback);
  } catch {
    fallback();
    return destroy;
  }
  const canvas = renderer.domElement,
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.05, 160),
    basePitch = 0.63;
  let yaw = 0.235;
  const rng = (() => {
    let seed = 2907;
    return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  })();
  const pick = (a) => a[Math.floor(rng() * a.length)];
  const geo = (g) => (geometries.add(g), g),
    mat = (m) => (materials.add(m), m),
    tex = (t) => (textures.add(t), t);
  const cube = geo(new T.BoxGeometry()),
    gem = geo(new T.DodecahedronGeometry(1)),
    crystal = geo(new T.IcosahedronGeometry(1)),
    disc = geo(new T.CircleGeometry(1, 24)),
    flat = geo(new T.PlaneGeometry()),
    tubes = new Map();
  const tube = (a, b, n = 10) => {
    const k = a + ':' + b + ':' + n;
    if (!tubes.has(k)) tubes.set(k, geo(new T.CylinderGeometry(a, b, 1, n)));
    return tubes.get(k);
  };
  const group = (p, x = 0, y = 0, z = 0) => {
    const o = new T.Group();
    o.position.set(x, y, z);
    p.add(o);
    return o;
  };
  const land = group(scene),
    cache = new Map(),
    solid = (c) => {
      if (!cache.has(c))
        cache.set(
          c,
          mat(
            c[0] === '!'
              ? new T.MeshBasicMaterial({ color: c.slice(1) })
              : new T.MeshLambertMaterial({ color: c, flatShading: true }),
          ),
        );
      return cache.get(c);
    };
  function mesh(p, g, c, x, y, z, a = 1, b = 1, d = 1) {
    let m = new T.Mesh(g, typeof c === 'string' ? solid(c) : c);
    m.position.set(x, y, z);
    m.scale.set(a, b, d);
    p.add(m);
    return m;
  }
  const box = (p, c, x, y, z, w, h, d) => mesh(p, cube, c, x, y, z, w, h, d),
    ball = (p, c, x, y, z, w, h = w, d = w) => mesh(p, gem, c, x, y, z, w, h, d),
    cyl = (p, c, x, y, z, r, h, b = r, n = 10) => mesh(p, tube(r, b, n), c, x, y, z, 1, h, 1);
  function strut(p, color, a, b, w) {
    let v = new T.Vector3(...a),
      u = new T.Vector3(...b),
      mid = v.clone().lerp(u, 0.5),
      m = box(p, color, mid.x, mid.y, mid.z, w, v.distanceTo(u), w);
    m.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), u.sub(v).normalize());
    return m;
  }
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const ctx = c.getContext('2d'),
    g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [f, a] of [
    [0, 1],
    [0.16, 0.7],
    [0.46, 0.23],
    [1, 0],
  ])
    g.addColorStop(f, `rgba(255,255,255,${a})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const soft = tex(new T.CanvasTexture(c));
  function glow(p, x, y, z, w, color = '#ffa13a', opacity = 0.45) {
    const o = new T.Sprite(
      mat(
        new T.SpriteMaterial({
          map: soft,
          color,
          opacity,
          transparent: true,
          blending: T.AdditiveBlending,
          depthWrite: false,
        }),
      ),
    );
    o.position.set(x, y, z);
    o.scale.setScalar(w);
    p.add(o);
    return o;
  }
  const shade = mat(
      new T.MeshBasicMaterial({
        color: 0x020b1d,
        map: soft,
        transparent: true,
        depthWrite: false,
        opacity: 0.79,
      }),
    ),
    pool = mat(
      new T.MeshBasicMaterial({
        color: 0xffae56,
        map: soft,
        transparent: true,
        depthWrite: false,
        opacity: 0.53,
        blending: T.AdditiveBlending,
      }),
    );
  function patch(p, x, z, w, d, lit = false, y = 0.043) {
    let o = mesh(p, flat, lit ? pool : shade, x, y, z, w, d, 1);
    o.rotation.x = -PI / 2;
    return o;
  }
  const moon = new T.DirectionalLight(0xd0e6ff, 2.15);
  moon.position.set(-7, 14, 6);
  scene.add(moon, new T.HemisphereLight(0xaccaff, 0x8b6983, 1.45));
  const edge = new T.DirectionalLight(0x94a9ff, 1.26);
  edge.position.set(5, 4, -9);
  scene.add(edge);
  for (const [x, z] of [
    [3.12, 0.6],
    [6.23, -0.68],
    [-6, 2],
    [0.2, 7],
  ]) {
    const l = new T.PointLight(0xffa53c, 9, 5, 1.75);
    l.position.set(x, 1.6, z);
    scene.add(l);
  }
  // Low-tide water, hand spaced broken reflections and foam.
  const water = mat(
    new T.ShaderMaterial({
      uniforms: { t: { value: 0 } },
      vertexShader:
        'varying vec2 v;void main(){v=position.xy*150.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: `varying vec2 v;uniform float t;
 float h(vec2 p){vec3 q=fract(p.xyx*vec3(.1031,.11369,.13787));q+=dot(q,q.yzx+19.19);return fract((q.x+q.y)*q.z);}
 void main(){vec2 p=vec2(v.x,-v.y);float r=length(p/vec2(13.5,8.65));float s=atan(p.y*1.54,p.x);float f=1.+.06*sin(s*3.)+.035*cos(s*8.)+.024*sin(s*13.);float d=r-f;
 float line=(p.y+p.x*.236)*7.+.48*sin(p.x*2.+t*.54)+.17*sin(p.x*5.-t);float a=h(floor(vec2((p.x-p.y*.24)*1.04+6.*sin(floor(line)*32.)+.23*t,line)));float w=sin(3.*p.x+sin((p.y+p.x*.236)*15.)+t)+sin(9.*(p.y+p.x*.236)+t*.5);
 vec3 col=mix(vec3(.0015,.006,.025),vec3(.009,.074,.14),exp(-max(0.,d)*4.));col+=vec3(.002,.007,.018)*(.26+a+.22*w);float sh=abs(d-.075-.015*w-.009*sin(t));col+=vec3(.09,.21,.24)*(1.-smoothstep(.001,.019,sh));col+=vec3(.035,.075,.13)*smoothstep(.93,1.,a)*max(0.,w);
 float glare=exp(-pow(abs(p.x+9.6-.15*(p.y+2.)+.23*w),2.)*.68)*step(-2.,p.y)+.4*exp(-abs(p.x-1.3+.22*w))*step(5.,p.y);col+=vec3(.31,.17,.05)*glare*max(.0,(a-.44)*1.6);gl_FragColor=vec4(col,1.);
 #include <colorspace_fragment>
 }`,
    }),
  );
  mesh(scene, flat, water, 0, -0.54, 0, 150, 150, 1).rotation.x = -PI / 2;
  const coast = (t) => 1 + 0.06 * sin(t * 3) + 0.035 * cos(t * 8) + 0.024 * sin(t * 13),
    boundary = (t, r = 1) => [13.5 * cos(t) * coast(t) * r, 8.65 * sin(t) * coast(t) * r];
  const shape = new T.Shape();
  for (let j = 0; j < 92; j++) {
    let [x, z] = boundary((2 * PI * j) / 92);
    if (j === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  }
  shape.closePath();
  for (let i = 0; i < 3; i++) {
    let o = mesh(
      land,
      geo(new T.ExtrudeGeometry(shape, { depth: i === 2 ? 0.08 : 0.31, bevelEnabled: false })),
      ['#4d5361', '#96826c', '#4b795c'][i],
      0,
      [-0.61, -0.33, -0.08][i],
      0,
      1 - i * 0.033,
      1 - i * 0.033,
      1,
    );
    o.rotation.x = -PI / 2;
  }
  const stones = ['#475c73', '#596b7a', '#75838a', '#3c5163'];
  for (let j = 0; j < 185; j++) {
    let t = rng() * 2 * PI,
      [x, z] = boundary(t, 0.96 + rng() * 0.09);
    if (z > 2 && x < 1.4) continue;
    let sz = 0.15 + rng() * 0.58;
    let o = mesh(land, crystal, pick(stones), x, -0.32, z, sz, sz * (0.4 + rng() * 0.85), sz * 0.7);
    o.rotation.y = t;
  }
  // Sand crescent and places to walk.
  for (let i = 0; i < 23; i++) {
    const [x, z] = boundary(1.7 + i * 0.049, 0.84);
    ball(land, '#c1a077', x, -0.095, z, 1.94, 0.148, 1.74);
  }
  const woods = ['#a56943', '#955939', '#b37a4e', '#985435'],
    wood = '#583727',
    trim = '#492d27',
    roof = '#344260',
    gold = '!#ffe3a0';
  function trail(x, z, a, b, w = 1.2) {
    let l = hypot(a - x, b - z),
      ang = -Math.atan2(b - z, a - x);
    for (let j = 0; j < l / 0.54; j++) {
      let t = (j * 0.54) / l,
        o = box(
          land,
          pick(['#ab8d70', '#b4987a', '#bea27b', '#9f8976']),
          x + t * (a - x),
          0.01 + rng() * 0.008,
          z + t * (b - z),
          0.52,
          0.046,
          w * (0.84 + rng() * 0.26),
        );
      o.rotation.y = ang + rng() * 0.12 - 0.06;
    }
  }
  trail(0, 6.7, 0, 3.9, 1.48);
  trail(0, 3.9, 2.55, 2.16, 1.42);
  trail(2.55, 2.16, 3.15, 0.38, 1.5);
  trail(0, 3.9, -3, 2.57);
  trail(-3, 2.57, -7.78, 0.95);
  trail(-7.78, 0.95, -8.85, -0.72);
  trail(-3, 2.57, -6.5, 4.25);
  trail(2.55, 2.16, 6.68, 1.28, 0.86);
  trail(6.68, 1.28, 7.16, -0.87, 0.86);
  for (let j = 0; j < 17; j++)
    box(land, pick(woods), 0, 0.025, 6.65 + j * 0.287, 2 + rng() * 0.065, 0.16, 0.267);
  for (let x of [-0.96, 0.96])
    for (let z of [6.23, 7.82, 9.5, 11.1]) {
      cyl(land, wood, x, -0.1, z, 0.106, 1.31);
      cyl(land, '#d89d62', x, 0.49, z, 0.12, 0.11);
      if (z < 11)
        for (let i = 0; i < 6; i++)
          strut(
            land,
            '#cfaa7b',
            [x, 0.42 - 0.18 * sin((i * PI) / 6), z + i * 0.27],
            [x, 0.42 - 0.18 * sin(((i + 1) * PI) / 6), z + (i + 1) * 0.27],
            0.033,
          );
    }
  function lamp(x, z, h = 1.84) {
    cyl(land, '#2e3541', x, h / 2, z, 0.045, h, 0.086);
    cyl(land, wood, x, 0.2, z, 0.16, 0.4);
    cyl(land, gold, x, h, z, 0.14, 0.38, 0.15, 6);
    cyl(land, trim, x, h + 0.27, z, 0.04, 0.18, 0.25, 6);
    cyl(land, trim, x, h - 0.2, z, 0.2, 0.07);
    glow(land, x, h, z, 1.8);
    patch(land, x, z, 3.9, 3.9, true, 0.058);
  }
  for (let [x, z] of [
    [1.12, 5.89],
    [-3.33, 1.62],
    [1.87, 1.66],
    [7.54, 1.45],
    [-9.94, -0.32],
  ])
    lamp(x, z);
  // Timber letter shop with tiled pitched roof, curtains, brass letter slot and glowing windows.
  const house = group(land, 2.55, 0, -2.9);
  house.scale.setScalar(1.26);
  patch(house, 0, 0, 8, 6);
  box(house, wood, 0, 1.36, 0, 5.2, 2.74, 3.63);
  box(house, '#885337', 0, 0.17, 2, 5.65, 0.32, 0.72);
  box(house, '#bb8151', 0.48, 0.08, 2.5, 1.78, 0.16, 0.38);
  for (let i = 0; i < 12; i++) box(house, pick(woods), 0, 0.13 + 0.224 * i, 1.822, 5.15, 0.205, 0.065);
  for (let j of [-1, 1]) {
    let panel = box(house, roof, 0, 3.57, j * 1.11, 5.97, 0.21, 2.87);
    panel.rotation.x = j * 0.647;
    for (let k = 0; k < 7; k++) {
      let d = k * 0.345;
      let o = box(house, k % 2 ? '#425370' : '#384762', 0, 4.55 - d * 0.758, j * d, 6, 0.12, 0.42);
      o.rotation.x = j * 0.647;
    }
    for (let k = 0; k < 16; k++) {
      let u = box(house, '#2d3952', -2.94 + k * 0.39, 3.72, j * 1.11, 0.042, 0.06, 2.85);
      u.rotation.x = j * 0.647;
    }
    box(house, trim, 0, 2.72, j * 2.25, 6, 0.22, 0.16);
    box(house, trim, j * 2.54, 1.4, 1.87, 0.18, 2.8, 0.16);
  }
  cyl(house, '#513e38', 0, 4.64, 0, 0.105, 6.2).rotation.z = PI / 2;
  for (let i = 0; i < 9; i++)
    box(house, i % 2 ? '#a15c42' : '#8c5037', 1.8, 3.62 + i * 0.19, -0.37, 0.52, 0.178, 0.52);
  box(house, trim, 1.8, 5.26, -0.37, 0.68, 0.21, 0.68);
  for (const [x, w] of [
    [-1.28, 1.87],
    [1.82, 0.96],
  ]) {
    box(house, trim, x, 1.42, 1.92, w + 0.15, 1.73, 0.17);
    box(house, '!#ffb951', x, 1.44, 2.02, w, 1.42, 0.045);
    for (let j = 1; j < w / 0.42; j++)
      box(house, wood, x - w / 2 + j * 0.44, 1.44, 2.07, 0.046, 1.5, 0.07);
    box(house, wood, x, 1.65, 2.07, w, 0.066, 0.07);
    box(house, wood, x, 0.71, 2.08, w + 0.3, 0.11, 0.34);
    glow(house, x, 1.39, 2.16, w * 1.67, '#ff9d39', 0.39);
    for (let j = 0; j < 4; j++)
      cyl(
        house,
        pick(['#674533', '#406775', '#b65233']),
        x - w * 0.37 + (j * w) / 5,
        0.9,
        2.13,
        0.065,
        0.21,
        0.086,
      );
  }
  box(house, trim, 0.48, 1.32, 1.97, 1.43, 2.57, 0.13);
  box(house, '#24605b', 0.48, 1.25, 2.065, 1.18, 2.37, 0.086);
  box(house, '!#d68941', 0.48, 1.66, 2.14, 0.92, 1.06, 0.06);
  for (let x of [0.16, 0.8]) box(house, '#243e63', x, 1.96, 2.2, 0.61, 0.73, 0.08);
  box(house, '#a42e24', 0.48, 0.96, 2.17, 0.92, 0.42, 0.1);
  box(house, '#341e22', 0.48, 0.98, 2.24, 0.74, 0.12, 0.05);
  box(house, gold, 0.48, 1.08, 2.24, 0.81, 0.04, 0.05);
  const hinge = group(scene, 2.399, 0, -0.254);
  hinge.scale.setScalar(1.26);
  // The leaf rotates around its left jamb. Warm light is revealed behind it.
  for (const o of [...house.children])
    if (
      o.isMesh &&
      o.position.z >= 2.06 &&
      o.position.z <= 2.25 &&
      o.position.y < 2.4 &&
      Math.abs(o.position.x - 0.48) < 0.5
    ) {
      o.position.x += 0.12;
      o.position.z -= 2.1;
      hinge.add(o);
    }
  box(house, '!#ffc377', 0.48, 1.25, 2.051, 1.17, 2.34, 0.02);
  ball(hinge, gold, 1.04, 1.26, 0.14, 0.064);
  const doorway = glow(scene, 3.15, 1.78, 0.06, 4.9, '#ffe2a2', 0);
  const sign = document.createElement('canvas');
  sign.width = 512;
  sign.height = 104;
  const ink = sign.getContext('2d');
  ink.fillStyle = '#321b1b';
  ink.fillRect(0, 0, 512, 104);
  ink.strokeStyle = '#d0924b';
  ink.lineWidth = 5;
  ink.strokeRect(5, 5, 502, 94);
  ink.fillStyle = '#ffdc93';
  ink.textAlign = 'center';
  ink.font = 'bold 78px Georgia,serif';
  ink.fillText('AnonCafe', 256, 79);
  const map = tex(new T.CanvasTexture(sign));
  map.colorSpace = T.SRGBColorSpace;
  mesh(house, flat, mat(new T.MeshBasicMaterial({ map })), 0, 2.9, 2.41, 3.75, 0.77, 1).rotation.x =
    -0.24;
  // Tower with a revolving lantern on a striped masonry base.
  const tower = group(land, -9.6, 0, -2.65);
  tower.scale.setScalar(1.14);
  patch(tower, 0, 0, 4.4, 4.4);
  cyl(tower, '#667383', 0, 0.19, 0, 1.13, 0.38, 1.4);
  for (let i = 0; i < 4; i++)
    cyl(
      tower,
      i === 2 ? '#b74a37' : '#e2d4b7',
      0,
      0.81 + i * 0.91,
      0,
      0.947 - i * 0.092,
      0.92,
      1.039 - i * 0.092,
      12,
    );
  box(tower, '#344355', 0.13, 0.83, 1.01, 0.54, 1, 0.12);
  box(tower, gold, 0.13, 1, 1.08, 0.3, 0.32, 0.08);
  cyl(tower, trim, 0, 4.04, 0, 1.05, 0.24, 1);
  cyl(tower, gold, 0, 4.65, 0, 0.56, 1.03, 0.56, 12);
  cyl(tower, '#a63b31', 0, 5.43, 0, 0.096, 0.65, 0.94);
  cyl(tower, trim, 0, 5.9, 0, 0.04, 0.49);
  glow(tower, 0, 4.66, 0.33, 3.42, '#ffd078', 0.74);
  for (let j = 0; j < 12; j++) {
    let a = (j * PI) / 6;
    cyl(tower, trim, 0.98 * sin(a), 4.37, 0.98 * cos(a), 0.025, 0.51);
    if (!(j % 2)) cyl(tower, trim, 0.58 * sin(a), 4.65, 0.58 * cos(a), 0.043, 1.12);
  }
  mesh(tower, geo(new T.TorusGeometry(0.98, 0.045, 6, 20)), trim, 0, 4.63, 0).rotation.x = PI / 2;
  const beam = group(scene, -9.6, 5.35, -2.65),
    beamMat = mat(
      new T.ShaderMaterial({
        transparent: true,
        blending: T.AdditiveBlending,
        depthWrite: false,
        side: T.DoubleSide,
        vertexShader:
          'varying vec2 v; void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
        fragmentShader: 'varying vec2 v;void main(){gl_FragColor=vec4(1.,.78,.36,.19*v.y*v.y);}',
      }),
    );
  mesh(beam, tube(0.22, 1.66, 20), beamMat, 4.33, 0, 0, 1, 8.35, 1).rotation.z = PI / 2;
  // The window table is now only inside the shop. The milk box hangs on its east wall.
  const mail = group(land, 5.86, 0, -1.8);
  mail.rotation.y = 1.08;
  box(mail, wood, 0, 1.18, 0.08, 1.59, 1.42, 0.15);
  box(mail, '#38766b', 0, 1.21, 0.43, 1.46, 1.19, 0.62);
  const lid = group(scene, 6.013, 1.86, -1.718);
  lid.rotation.y = 1.08;
  box(lid, '#26424b', 0, 0, 0.37, 1.59, 0.15, 0.86);
  box(mail, trim, 0, 1.51, 0.762, 1, 0.15, 0.1);
  box(mail, '!#ffe5b2', 0, 1.17, 0.831, 0.77, 0.45, 0.07).rotation.z = 0.07;
  ball(mail, '#b53224', 0, 1.18, 0.89, 0.092);
  glow(mail, 0, 1.4, 1, 1.92);
  const trees = [
    [-11.13, 0.48, 2.25],
    [-9.62, 1.91, 1.76],
    [-7.17, -4.62, 3.3],
    [-5.3, -5.5, 2.76],
    [-6.3, -3.1, 2.48],
    [-3.91, -5.95, 3.7],
    [-2.14, -4.7, 2.02],
    [-3.12, -3.7, 1.38],
    [7.27, -5.1, 3.73],
    [9.47, -3.65, 2.2],
    [11.17, -1.99, 2.6],
    [11.2, 0.6, 1.98],
    [10.3, 2.69, 1.55],
    [3.26, 5.92, 1.56],
    [-2.62, 5.54, 1.76],
  ];
  function pine(x, z, h) {
    patch(land, x, z, 2.1, 2.1);
    cyl(land, wood, x, 0.37, z, 0.11, 0.96, 0.17);
    for (let j = 0; j < 3; j++) {
      let o = cyl(
        land,
        ['#144340', '#256558', '#438576'][j],
        x,
        h * (0.39 + j * 0.21),
        z,
        0.01,
        h * 0.47,
        h * (0.31 - 0.06 * j),
        7,
      );
      o.rotation.y = x + j * 0.27;
    }
  }
  for (let t of trees) pine(...t);
  for (let j = 0; j < 40; j++) {
    let [x, z] = boundary(rng() * PI * 2, 0.88 + rng() * 0.035);
    if ((z > 2.2 && x < 2.3) || (x < -6 && z < -0.76 && z > -3.58)) continue;
    let a = rng() * 0.36 + 0.17;
    ball(land, pick(['#416d50', '#457f6e', '#6b9053']), x, a * 0.35, z, a, a * 0.79, a * 0.86);
    if (j % 3 === 0) ball(land, '!#ffb881', x, a * 1.1, z, 0.065);
  }
  for (let [x, z] of [
    [-4.45, 2.54],
    [-3.1, 3.5],
    [1.43, 0.67],
    [8.38, 1.9],
    [-6.36, 0.28],
    [4.85, 0.51],
  ])
    for (let i = 0; i < 25; i++) {
      let xx = x + rng() - 0.5,
        zz = z + rng() - 0.5;
      ball(land, pick(['#9e8abe', '#dc796d', '#f3ab7d', '#cfacd7']), xx, 0.16 + rng() * 0.12, zz, 0.079);
      ball(land, '#34725b', xx, 0.12, zz, 0.12, 0.15, 0.1);
    }
  for (let i = 0; i < 3; i++) {
    let bottle = group(land, -7.53 + i * 0.9, 0, 4.47 + 0.51 * sin(i * 1.83));
    bottle.rotation.z = i * 0.45 - 0.36;
    let f = 1 - i * 0.11;
    bottle.scale.setScalar(f);
    cyl(bottle, '!#4ddacb', 0, 0.37, 0, 0.19, 0.72, 0.23, 8);
    cyl(bottle, '!#6ee7cd', 0, 0.81, 0, 0.09, 0.19, 0.16);
    cyl(bottle, '#e79946', 0, 0.965, 0, 0.13, 0.15);
    box(bottle, '!#fff4b8', 0, 0.4, 0.204, 0.2, 0.31, 0.06);
    glow(bottle, 0, 0.45, 0, 1.6, '#42ffe9', 0.39);
  }
  for (let x of [-1, 1])
    for (let j = 0; j < 6; j++) {
      let xx = x * (15 + rng() * 9),
        zz = rng() * 24 - 12;
      ball(land, pick(stones), xx, -0.89, zz, 1.35, 0.87 + rng(), 1.23);
      ball(land, '#486478', xx + 0.84, -0.83, zz + 0.78, 0.61, 0.75, 0.44);
    }
  // The far path passes the letter shop without entering it.
  const loop = [
    [-7.78, 0.95],
    [-6.92, -0.56],
    [-4.9, -1.97],
    [-1.72, -1.31],
    [0.22, 1.74],
    [2.55, 2.16],
    [5.1, 4.16],
    [7.8, 3.4],
    [9.22, 1.35],
    [8.8, -1.16],
    [7.16, -0.87],
  ];
  for (let j = 1; j < loop.length; j++) trail(...loop[j - 1], ...loop[j], 0.68);
  for (const [x, z] of [
    [-4.7, -2.64],
    [8.7, 3.59],
    [-7.86, 3.54],
  ])
    lamp(x, z, 1.38);
  const benches = [
    [-7.3, 2.79, -0.36],
    [4.94, 5.12, 0.27],
  ];
  for (const [x, z, rot] of benches) {
    const bench = group(land, x, 0, z);
    bench.rotation.y = rot;
    patch(bench, 0, 0, 2.64, 1.16);
    for (const i of [-1, 1]) {
      box(bench, trim, 0.72 * i, 0.27, 0, 0.115, 0.53, 0.48);
      box(bench, wood, 0.72 * i, 0.57, -0.22, 0.094, 1.05, 0.09);
    }
    for (let j = 0; j < 3; j++) box(bench, woods[j], 0, 0.52, j * 0.18 - 0.17, 1.96, 0.095, 0.16);
    for (let j = 0; j < 2; j++) box(bench, woods[j], 0, 0.8 + 0.2 * j, -0.185, 1.96, 0.161, 0.075);
  }
  for (let i = 0; i < 18; i++) {
    let ang = i * 0.349,
      [x, z] = boundary(ang, 0.915);
    if (Math.abs(x) < 1.4 && z > 0) continue;
    ball(land, '#28584f', x, 0.13, z, 0.235, 0.23, 0.226);
    ball(land, i % 2 ? '#dbc5ef' : '#ffd8ba', x, 0.37, z, 0.089);
  }
  // Batch opaque static geometry once, keeping only the moving props separate.
  const batches = new Map();
  land.updateMatrixWorld(true);
  land.traverse((o) => {
    if (!o.isMesh || o.material.map) return;
    const g = o.geometry;
    if (!batches.has(g)) batches.set(g, []);
    batches.get(g).push(o);
  });
  const batchMeshes = [];
  for (let [g, parts] of batches) {
    for (let lit of [true, false]) {
      let objs = parts.filter((o) => !!o.material.isMeshBasicMaterial === lit);
      if (!objs.length) continue;
      const inst = new T.InstancedMesh(g, lit ? solid('!#ffffff') : solid('#ffffff'), objs.length);
      objs.forEach((o, i) => {
        inst.setMatrixAt(i, o.matrixWorld);
        inst.setColorAt(i, o.material.color);
        o.removeFromParent();
      });
      scene.add(inst);
      batchMeshes.push(inst);
    }
  }
  const player = group(scene, 0, 0.11, 8.15),
    body = group(player),
    boot = [],
    arms = [];
  const yellow = '#ffbd11';
  for (let j of [-1, 1]) {
    boot.push(box(player, '#402f29', j * 0.149, 0.156, 0.04, 0.205, 0.29, 0.35));
    const shoulder = group(body, j * 0.315, 0.84, 0);
    arms.push(shoulder);
    ball(shoulder, yellow, 0, -0.15, 0, 0.123, 0.268, 0.155);
    ball(shoulder, '#ffc494', 0, -0.364, 0, 0.092);
  }
  cyl(body, yellow, 0, 0.594, 0, 0.24, 0.606, 0.389);
  ball(body, '#ffcd22', 0, 1.17, 0, 0.438, 0.492, 0.437);
  ball(body, '#674931', 0, 1.13, 0.175, 0.402, 0.392, 0.341);
  ball(body, '#ffc08d', 0, 1.071, 0.267, 0.35, 0.32, 0.292);
  for (let x of [-0.128, 0.128]) ball(body, '#201d20', x, 1.113, 0.533, 0.033, 0.059, 0.03);
  box(body, '#223555', 0, 0.68, -0.316, 0.528, 0.578, 0.261);
  box(body, '#415b77', 0, 0.63, -0.471, 0.435, 0.22, 0.086);
  box(body, '#eba354', 0, 0.78, -0.52, 0.074, 0.095, 0.034);
  player.rotation.y = PI;
  patch(player, 0, 0, 1.84, 1.36, false, 0.022);
  const sprite = group(scene);
  ball(sprite, gold, 0, 0, 0, 0.084);
  glow(sprite, 0, 0, 0, 0.83, '#ffbc31', 0.92);
  for (let x of [-1, 1])
    ball(sprite, '!#fff2ae', x * 0.075, 0.088, 0, 0.043, 0.091, 0.029).rotation.z = -x * 0.67;
  const scarf = group(body, 0, 0.889, -0.35);
  cyl(body, '#ba342a', 0, 0.853, 0.038, 0.336, 0.117, 0.32);
  box(scarf, '#bc3e2e', -0.23, -0.016, -0.27, 0.157, 0.066, 0.53).rotation.y = 0.32;
  for (let j of [-1, 1]) {
    box(body, '#633323', j * 0.184, 0.726, -0.463, 0.043, 0.52, 0.052);
    box(body, '#ffdb80', j * 0.184, 0.628, -0.5, 0.066, 0.062, 0.06);
    ball(body, '#f98b75', j * 0.217, 1.04, 0.472, 0.064, 0.032, 0.037);
  }
  const smoke = Array.from({ length: 7 }, () => {
    const o = new T.Sprite(
      mat(new T.SpriteMaterial({ map: soft, transparent: true, depthWrite: false, color: '#b3c4e1' })),
    );
    scene.add(o);
    return o;
  });
  const trailFX = group(scene),
    embers = [];
  for (let i = 0; i < 26; i++)
    embers.push(ball(trailFX, i % 3 ? '!#ffde88' : '!#ffffe9', 0, 0, 0, 0.018));
  let burstAge = 10;
  function burst(x, y, z) {
    burstAge = 0;
    trailFX.position.set(x, y, z);
    trailFX.visible = !reduce.matches;
  }
  const aura = glow(scene, 0, 0, 0, 2.1, '#ffe286', 0.32);
  const footprints = [];
  for (let j = 0; j < 9; j++) {
    let p = mesh(
      scene,
      disc,
      mat(
        new T.MeshBasicMaterial({ transparent: true, color: 0xffdd97, opacity: 0, depthWrite: false }),
      ),
      0,
      0.15,
      0,
      0.062,
      0.119,
      1,
    );
    p.rotation.x = -PI / 2;
    footprints.push(p);
  }
  const motes = group(scene);
  for (let i = 0; i < 34; i++) {
    let [x, z] = boundary(i * 0.91, 0.48 + 0.45 * rng());
    ball(motes, i % 3 ? '!#ffe492' : '!#80e8dd', x, rng() * 2 + 0.68, z, 0.02 + 0.024 * rng());
  }
  const ring = mesh(scene, geo(new T.RingGeometry(0.31, 0.36, 32)), '!#ffe29e', 0, 0.137, 0);
  ring.rotation.x = -PI / 2;
  ring.visible = false;
  // Click paths route around buildings (uniform-cost eight-neighbour grid).
  const blocks = [
    [2.55, -2.9, 3.62, 3.04],
    [6.27, -1.62, 0.61, 0.93],
    [-9.6, -2.65, 1.65, 1.65],
    ...trees.map(([x, z]) => [x, z, 0.46, 0.46]),
  ];
  function open(x, z) {
    if (inside) return room.canWalk(x, z);
    if (Math.abs(x) < 0.72 && z > 5.42 && z < 11) return true;
    if (hypot(x / 13.5, z / 8.65) > coast(Math.atan2(z * 1.54, x)) * 0.896) return false;
    if (benches.some(([bx, bz]) => Math.abs(x - bx) < 1.08 && Math.abs(z - bz) < 0.47)) return false;
    return !blocks.some(([cx, cz, w, h], j) =>
      j < 2 ? Math.abs(cx - x) < w && Math.abs(cz - z) < h : hypot(cx - x, cz - z) < w,
    );
  }
  const walk = new Map(),
    num = (x, z) => x + 130 * z;
  function rebuild() {
    walk.clear();
    for (let i = -60; i <= 60; i++)
      for (let j = -41; j < 46; j++)
        if (open(i / 4, j / 4)) walk.set(num(i, j), { x: i / 4, z: j / 4, id: num(i, j) });
  }
  rebuild();
  function nearest(x, z) {
    let b,
      d = 1e4;
    for (let v of walk.values()) {
      let dd = (x - v.x) ** 2 + (z - v.z) ** 2;
      if (dd < d) {
        d = dd;
        b = v;
      }
    }
    return b;
  }
  const pos = player.position;
  let path = [],
    goal = null,
    near = null,
    zoom = false,
    keys = new Set(),
    stick = null,
    camX = 0,
    camZ = 1,
    screenW = 1,
    screenH = 1;
  function stop() {
    path = [];
    goal = null;
    keys.clear();
    stick = null;
    joystick.hidden = true;
    ring.visible = false;
  }
  function navigate(x, z, id) {
    if (transition) return;
    stop();
    const start = nearest(pos.x, pos.z),
      target = nearest(x, z);
    const queue = [start],
      parents = new Map([[start, null]]);
    for (let i = 0; i < queue.length; i++) {
      const p = queue[i];
      if (p === target) break;
      for (let dx = -1; dx <= 1; dx++)
        for (let dz = -1; dz <= 1; dz++) {
          let n = walk.get(p.id + num(dx, dz));
          if (!n || parents.has(n) || !walk.has(p.id + dx) || !walk.has(p.id + dz * 130)) continue;
          parents.set(n, p);
          queue.push(n);
        }
    }
    if (!parents.has(target)) return;
    for (let v = target; v && v !== start; v = parents.get(v)) path.unshift(v);
    if (!path.length) path = [target];
    goal = id;
    ring.position.set(target.x, 0.141, target.z);
    ring.visible = true;
  }
  const pins = [];
  function addPins() {
    pins.splice(0).forEach((pin) => pin.remove());
    for (const [id, label, x, z] of places) {
      let b = button(root, label, 'ni-pin', () => {
        if (near === id && id !== 'shop') enter(id);
        else navigate(x, z, id);
      });
      b.dataset.islandPlace = id;
      pins.push(b);
    }
  }
  addPins();
  function enter(id) {
    if (transition || document.querySelector('dialog[open]')) return;
    stop();
    const target = places.find((p) => p[0] === id);
    if (!target) return;
    const effect = {
      shop: 'open',
      exit: 'close',
      write: 'letter',
      round: 'table',
      table: 'table',
      milkbox: 'letter',
      beach: 'bottle',
      lighthouse: 'light',
      lookout: 'water',
    }[id];
    if (id !== 'exit') sound(effect);
    burst(pos.x, 1, pos.z);
    player.rotation.y = id === 'exit' ? 0 : PI;
    transition = {
      id,
      elapsed: 0,
      limit: reduce.matches ? 0.09 : id === 'shop' || id === 'exit' ? 1.18 : 0.78,
    };
    root.classList.add('ni-scene-cut');
    root.dataset.trigger = id;
  }
  const tools = document.createElement('div');
  tools.className = 'ni-tools';
  root.append(tools);
  const mode = button(tools, tr('control.zoom'), '', () => {
    if (transition) return;
    zoom = !zoom;
    mode.textContent = zoom ? (inside ? tr('control.room') : tr('control.island')) : tr('control.zoom');
    adjust();
  });
  const reset = button(tools, tr('control.dock'), '', () => {
    if (transition) return;
    if (inside) {
      navigate(0, 3.25, 'exit');
      return;
    }
    stop();
    sound('water');
    pos.set(0, 0.11, 8.15);
    player.rotation.y = PI;
    zoom = false;
    mode.textContent = tr('control.zoom');
    adjust();
  });
  const help = document.createElement('div');
  help.className = 'ni-help';
  root.append(help);
  const action = button(root, '', 'ni-action', () => {
    if (near) enter(near);
  });
  action.hidden = true;
  const joystick = document.createElement('div');
  joystick.className = 'ni-stick';
  joystick.hidden = true;
  joystick.innerHTML = '<i></i>';
  root.append(joystick);
  let lastStatus = '';
  function status() {
    const now = goal ? 'going' + goal : near || 'before';
    if (now === lastStatus) return;
    lastStatus = now;
    const tag = places.find(([id]) => id === (goal || near));
    action.hidden = !!goal || !near;
    help.hidden = !action.hidden;
    if (near && !goal) action.textContent = tag[1] + '  ·  E';
    else
      help.innerHTML = goal
        ? tr('control.moving', { place: tag[1] })
        : `<span class="ni-kbd">${tr('control.keys')}</span><span class="ni-mobi">${tr('control.touch')}</span>`;
    pins.forEach((b, j) => b.classList.toggle('ni-here', places[j][0] === (goal || near)));
  }
  let framing = 0;
  function targetSpan() {
    const r = screenW / screenH;
    return zoom ? Math.max(8.4, 9.3 * r) : inside ? Math.max(14.9, 10.4 * r) : Math.max(26.5, 16.9 * r);
  }
  function adjust(mult = 1) {
    let w = screenW,
      h = screenH;
    if (!framing) framing = targetSpan();
    const span = framing * mult;
    camera.right = span / 2;
    camera.left = -camera.right;
    camera.top = (span * h) / w / 2;
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
  }
  function res() {
    screenW = Math.max(1, root.clientWidth);
    screenH = Math.max(1, root.clientHeight);
    renderer.setPixelRatio(
      Math.min(1.65, devicePixelRatio || 1, Math.sqrt(2300000 / (screenW * screenH))),
    );
    renderer.setSize(screenW, screenH, false);
    adjust();
  }
  resize = new ResizeObserver(res);
  resize.observe(root);
  res();
  const ray = new T.Raycaster(),
    plane = new T.Plane(new T.Vector3(0, 1, 0), 0),
    v3 = new T.Vector3();
  const directions = {
    KeyW: [0, -1],
    ArrowUp: [0, -1],
    KeyA: [-1, 0],
    ArrowLeft: [-1, 0],
    KeyS: [0, 1],
    ArrowDown: [0, 1],
    KeyD: [1, 0],
    ArrowRight: [1, 0],
  };
  listen(window, 'keydown', (e) => {
    if (
      transition ||
      disposed ||
      !root.isConnected ||
      !root.clientWidth ||
      document.querySelector('dialog[open]') ||
      e.altKey ||
      e.metaKey ||
      e.ctrlKey ||
      e.target.closest?.('input,textarea,select,[contenteditable=true]')
    )
      return;
    if (directions[e.code]) {
      e.preventDefault();
      if (!keys.size) stop();
      keys.add(e.code);
    }
    if (
      (e.code === 'KeyE' || (e.code === 'Enter' && !e.target.closest?.('button,a'))) &&
      !e.repeat &&
      near
    ) {
      e.preventDefault();
      enter(near);
    }
    if (e.code === 'Escape') {
      stop();
      if (inside) navigate(0, 3.25, 'exit');
    }
  });
  listen(window, 'keyup', (e) => keys.delete(e.code));
  listen(window, 'blur', stop);
  listen(canvas, 'pointerdown', (e) => {
    if (transition || stick || e.button !== 0) return;
    stop();
    root.focus({ preventScroll: true });
    canvas.setPointerCapture(e.pointerId);
    const r = canvas.getBoundingClientRect();
    stick = { id: e.pointerId, x: e.clientX - r.left, y: e.clientY - r.top, u: 0, v: 0, moved: false };
    joystick.style.left = stick.x + 'px';
    joystick.style.top = stick.y + 'px';
  });
  listen(canvas, 'pointermove', (e) => {
    if (!stick || stick.id !== e.pointerId) return;
    const r = canvas.getBoundingClientRect();
    let x = e.clientX - r.left - stick.x,
      y = e.clientY - r.top - stick.y,
      l = hypot(x, y);
    if (l > 7) stick.moved = true;
    if (stick.moved) {
      joystick.hidden = false;
      stick.u = x / Math.max(32, l);
      stick.v = y / Math.max(32, l);
      joystick.firstChild.style.transform = `translate(${stick.u * 32}px,${stick.v * 32}px)`;
    }
  });
  listen(canvas, 'pointerup', (e) => {
    if (!stick || stick.id !== e.pointerId) return;
    let { x, y, moved } = stick;
    stick = null;
    joystick.hidden = true;
    if (moved) return;
    ray.setFromCamera(new T.Vector2((x / screenW) * 2 - 1, 1 - (y / screenH) * 2), camera);
    if (ray.ray.intersectPlane(plane, v3)) {
      // The table top and its chair are solid. Hit the top in screen space,
      // but route the avatar to the clear patch of floor in front of it.
      const tableTop = inside && new T.Vector3(2.58, 1.16, 0.03).project(camera);
      const hitTable =
        inside &&
        Math.hypot(((tableTop.x + 1) * screenW) / 2 - x, (((1 - tableTop.y) * screenH) / 2 - y) * 1.5) <
          (screenW * 1.43) / (camera.right - camera.left);
      const p = hitTable
        ? places.find(([id]) => id === 'round')
        : places.find(
            ([id, , , , c, h, d]) =>
              hypot(v3.x - c, v3.z - d + h * 0.55) < (id === 'shop' ? 2.65 : 1.85),
          );
      if (p) navigate(p[2], p[3], p[0]);
      else navigate(v3.x, v3.z);
    }
  });
  listen(canvas, 'pointercancel', stop);
  const curtain = document.createElement('div');
  curtain.className = 'ni-curtain';
  root.append(curtain);
  const opening = document.createElement('div');
  opening.className = 'ni-chapter';
  root.append(opening);
  function announce(title, sub) {
    opening.replaceChildren();
    const b = document.createElement('b');
    b.textContent = title;
    opening.append(b, document.createTextNode(sub));
    opening.getAnimations().forEach((a) => a.cancel());
    opening.animate(
      [{ opacity: 0 }, { opacity: 1, offset: 0.18 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }],
      { duration: 2350 },
    );
  }
  function changeRoom(next, restore = null) {
    stop();
    inside = next;
    if (inside && !room) {
      indoor = new T.Scene();
      indoor.background = new T.Color(0x10182a);
      room = createInterior(T, indoor);
    }
    places = inside
      ? room.hotspots.map(({ id, x, z, h }) => [id, tr('map.' + id), x, z, x, h, z])
      : exterior;
    const dest = inside ? indoor : scene;
    dest.add(player, sprite, trailFX, ring, aura, ...footprints);
    for (let foot of footprints) foot.material.opacity = 0;
    pos.set(restore?.x ?? (inside ? 0 : 3.42), 0.06, restore?.z ?? (inside ? 1.93 : 1.36));
    player.rotation.y = restore?.heading ?? (inside ? PI : 0);
    rebuild();
    addPins();
    lastStatus = '';
    near = null;
    zoom = restore?.zoom ?? false;
    mode.textContent = zoom ? (inside ? tr('control.room') : tr('control.island')) : tr('control.zoom');
    reset.textContent = inside ? tr('control.leave') : tr('control.dock');
    root.dataset.room = inside ? 'interior' : 'island';
    window.CafeSound?.setScene(root.dataset.room);
    camX = zoom ? pos.x : 0;
    camZ = zoom ? pos.z : inside ? 0 : 1;
    framing = targetSpan();
    arrival = 1;
    burstAge = 2;
    trailFX.visible = false;
    root.focus({ preventScroll: true });
    if (!inside && !restore) sound('close');
    if (!restore)
      announce(
        inside ? tr('control.roomTitle') : tr('shell.island'),
        inside ? tr('control.inside') : tr('control.back'),
      );
  }
  root.dataset.room = 'island';
  let step = 0,
    stepPhase = 0,
    fade = 0,
    first = resume ? 0 : 1,
    nearTime = 0,
    arrival = 0;
  if (resume) changeRoom(resume.inside, resume);
  else announce(tr('shell.island'), tr('shell.title'));
  const reduce = matchMedia('(prefers-reduced-motion:reduce)');
  let prev = 0,
    distance = 0;
  function animate(time) {
    if (disposed) return;
    frame = requestAnimationFrame(animate);
    if (document.hidden || !root.isConnected || !root.clientHeight) return;
    let dt = Math.min(0.13, (time - prev) * 0.001);
    if (prev && dt < (!keys.size && !stick && !path.length ? 1 / 31 : 1 / 62)) return;
    prev = time;
    const t = reduce.matches ? 0 : time * 0.001;
    if (document.querySelector('dialog[open]')) {
      stop();
      return;
    }
    water.uniforms.t.value = t;
    beam.rotation.y = PI + 0.4 * sin(t * 0.42);
    beam.rotation.z = -0.058;
    motes.position.y = 0.14 * sin(1.4 * t);
    let a = stick?.u || 0,
      b = stick?.v || 0;
    for (let k of keys) {
      a += directions[k][0];
      b += directions[k][1];
    }
    let sx = pos.x,
      sz = pos.z;
    let budget = dt * (inside ? 3.38 : 4.8);
    if (path.length) {
      budget *= 1.38;
      while (path.length && budget > 0) {
        let { x, z } = path[0],
          l = hypot(x - pos.x, z - pos.z);
        if (l <= budget) {
          pos.x = x;
          pos.z = z;
          path.shift();
          budget -= l;
        } else {
          pos.x += ((x - pos.x) * budget) / l;
          pos.z += ((z - pos.z) * budget) / l;
          break;
        }
      }
      if (!path.length) {
        ring.visible = false;
        if (goal) {
          let id = goal;
          goal = null;
          enter(id);
          if (disposed) return;
        }
      }
    } else if (a || b) {
      let norm = Math.max(1, hypot(a, b));
      while (budget > 0) {
        let d = Math.min(0.06, budget) / norm,
          dx = (a * cos(yaw) + b * sin(yaw)) * d,
          dz = (b * cos(yaw) - a * sin(yaw)) * d;
        const forwardDoor =
          !inside &&
          Math.abs(a) < 0.04 &&
          b < 0 &&
          pos.z > 0.04 &&
          pos.z < 8.6 &&
          Math.abs(pos.x - (pos.z > 4 ? 0 : (3.15 * (4 - pos.z)) / 3.4)) < 1.55;
        if (forwardDoor)
          dx = clamp(
            (pos.z > 4 ? 0 : Math.min(3.15, (3.15 * (4 - pos.z)) / 3.4)) - pos.x,
            -d * 0.95,
            d * 0.95,
          );
        if (open(pos.x + dx, pos.z)) pos.x += dx;
        if (open(pos.x, pos.z + dz)) pos.z += dz;
        budget -= 0.06;
      }
    }
    let moved = hypot(pos.x - sx, pos.z - sz);
    if (moved > 0.001 && !transition) {
      let target = Math.atan2(pos.x - sx, pos.z - sz);
      player.rotation.y +=
        Math.atan2(sin(target - player.rotation.y), cos(target - player.rotation.y)) *
        (1 - Math.exp(-19 * dt));
    }
    distance += moved;
    stepPhase += (Math.min(1, moved / (dt * 3.2 || 1)) - stepPhase) * (1 - Math.exp(-19 * dt));
    const stride = reduce.matches ? 0 : sin(distance * 4.45) * stepPhase;
    body.position.y = 0.079 * Math.abs(stride) + 0.016 * sin(t * 2.9);
    body.rotation.z = stride * 0.044;
    body.rotation.x = 0.045 * stepPhase;
    scarf.rotation.y = 0.15 + 0.17 * sin(t * 3) + stride * 0.22;
    scarf.rotation.x = -0.35 + stepPhase * 0.4;
    for (let j = 0; j < 2; j++) {
      let st = j ? stride : -stride;
      boot[j].position.z = st * 0.227;
      boot[j].position.y = 0.156 + Math.max(0, st) * 0.11;
      arms[j].rotation.x = st * 0.79;
    }
    pos.y = inside ? 0.035 : pos.z > 5.75 ? 0.124 : 0.056;
    if (distance - step > 0.706) {
      step = distance;
      let foot = footprints[Math.floor(distance / 0.706) % 9];
      foot.position.set(
        pos.x + cos(player.rotation.y) * (stride > 0 ? 0.13 : -0.13),
        pos.y + 0.045,
        pos.z,
      );
      foot.rotation.z = player.rotation.y;
      foot.material.opacity = reduce.matches ? 0 : 0.54;
    }
    for (let p of footprints) p.material.opacity *= Math.exp(-dt * 2.8);
    sprite.position.set(pos.x + 0.59 + 0.165 * cos(2 * t), 1.61 + 0.14 * sin(2.8 * t), pos.z - 0.31);
    sprite.rotation.y = -0.24 + 0.39 * sin(3 * t);
    sprite.scale.x = 0.83 + 0.2 * sin(t * 23);
    ring.position.y = 0.155 + 0.03 * sin(3 * t);
    let prevNear = near;
    near =
      places.find(([, , x, z]) => hypot(x - pos.x, z - pos.z) < (inside ? 0.98 : 1.55))?.[0] ||
      (inside && hypot(pos.x - 2.581, pos.z - 0.033) < 2.68 ? 'round' : null);
    root.dataset.near = near || '';
    if (near && near !== prevNear && !goal && !transition && time - nearTime > 1000) {
      nearTime = time;
      burst(pos.x, 0.55, pos.z);
    }
    status();
    burstAge += dt;
    if (burstAge < 1 && !reduce.matches) {
      for (let j = 0; j < embers.length; j++) {
        const m = embers[j],
          f = burstAge * (0.6 + (0.4 * (j % 7)) / 6),
          a = j * 2.399;
        m.position.set(cos(a) * f * 1.5, f * (1.65 + sin(j)) - 0.7 * f * f, sin(a) * f * 1.5);
        m.scale.setScalar(0.05 * (1 - burstAge));
      }
    } else trailFX.visible = false;
    const glowAt = places.find((v) => v[0] === (goal || near));
    aura.visible = !!glowAt && !transition;
    if (glowAt) {
      aura.position.set(glowAt[2], 0.3, glowAt[3]);
      aura.material.opacity = 0.3 + 0.12 * sin(t * 4);
    }
    first = Math.max(0, first - dt * 0.53);
    arrival = Math.max(0, arrival - dt * 1.55);
    let cut = 0;
    if (transition) {
      const tr = transition;
      tr.elapsed += dt;
      const f = clamp(tr.elapsed / tr.limit, 0, 1);
      cut = f * f * (3 - 2 * f);
      if (tr.id === 'shop') {
        hinge.rotation.y = -1.55 * clamp(f * 1.65, 0, 1);
        doorway.material.opacity = cut * 0.87;
        pos.x += (3.28 - pos.x) * cut;
        pos.z += (-0.07 - pos.z) * cut;
      }
      if (tr.id === 'milkbox') lid.rotation.x = -1.34 * cut;
      fade = clamp((f - 0.68) / 0.32, 0, 1);
      if (f === 1) {
        transition = null;
        root.classList.remove('ni-scene-cut');
        delete root.dataset.trigger;
        if (tr.id === 'shop' || tr.id === 'exit') {
          changeRoom(tr.id === 'shop');
          cut = 0;
        } else {
          onEnter(tr.id, { inside, x: pos.x, z: pos.z, heading: player.rotation.y, zoom });
          if (disposed) return;
          lid.rotation.x = 0;
        }
      }
    } else fade = Math.max(0, fade - dt * 2.6);
    if (!inside && !transition) {
      const openRatio = reduce.matches ? 0 : clamp((arrival - 0.39) * 1.86, 0, 1);
      hinge.rotation.y = -openRatio * 1.55;
      doorway.material.opacity = openRatio * 0.46;
    }
    if (inside) room.update(t, dt, pos.x, pos.z);
    else
      smoke.forEach((o, i) => {
        let a = (i / 7 + t * 0.144) % 1;
        o.position.set(4.818 + a * a * 1.58, 6.68 + a * 2.34, -3.36 + 0.12 * sin(t + a * 2));
        o.material.opacity = 0.23 * (1 - a);
        o.scale.setScalar(0.54 + 1.66 * a);
      });
    curtain.style.opacity = reduce.matches ? '0' : String(fade);
    const cinematic = reduce.matches ? 0 : cut,
      drift = reduce.matches ? 0 : first * first,
      follow = zoom ? 1 : cinematic;
    const k = reduce.matches ? 1 : 1 - Math.exp(-dt * (transition ? 10 : 6));
    const cx = pos.x * follow,
      cz = (inside ? 0 : 0.42) * (1 - follow) + pos.z * follow + drift * 4;
    camX += (cx - camX) * k;
    camZ += (cz - camZ) * k;
    const pitch = (inside ? 0.535 : basePitch) - 0.2 * cinematic - 0.16 * drift - (zoom ? 0.075 : 0);
    yaw = (inside ? 0.19 : 0.235) + 0.13 * drift - 0.105 * cinematic;
    framing += (targetSpan() - framing) * k;
    adjust(1 - drift * 0.43 - cinematic * 0.45 - (reduce.matches ? 0 : arrival * 0.13));
    const y = (inside ? 1.64 : 1.18) + 0.07 * cinematic;
    camera.position.set(
      camX + sin(yaw) * cos(pitch) * 60,
      y + sin(pitch) * 60,
      camZ + cos(yaw) * cos(pitch) * 60,
    );
    camera.lookAt(camX, y, camZ);
    camera.updateMatrixWorld();
    for (let i = 0; i < pins.length; i++) {
      const [id, , , , c, h, d] = places[i];
      const p = v3.set(c, h, d).project(camera);
      let u = (p.x + 1) * screenW * 0.5,
        v = (1 - p.y) * screenH * 0.5 - 13;
      if (id === 'lookout' && screenW >= 540) {
        u += 44;
        v -= 8;
      }
      if (id === 'exit') {
        u += screenW < 540 ? 62 : 103;
        v += screenW < 540 ? 55 : 78;
      }
      const el = pins[i];
      if (inside && screenW < 540 && !zoom) {
        if (id === 'beach') v += 27;
        if (id === 'round') v -= 8;
      }
      if (screenW < 540 && !zoom && !inside) {
        v += [-36, 26, 15, -14, 54][i];
      }
      el.hidden = zoom && (u < 20 || v < 24 || v > screenH - 48 || u > screenW - 20);
      el.style.left = clamp(u, el.offsetWidth / 2 + 4, screenW - el.offsetWidth / 2 - 4) + 'px';
      el.style.top = clamp(v, el.offsetHeight + 7, screenH - 8) + 'px';
    }
    renderer.render(inside ? indoor : scene, camera);
  }
  animate(performance.now());
  return () => {
    if (!disposed) batchMeshes.forEach((o) => o.dispose());
    destroy();
  };
}
