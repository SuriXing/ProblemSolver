// AnonCafe: a cedar letter shop, open toward +Z. Coordinates in metres.
// All textures are generated locally. The host owns character, camera and input.
export function createInterior(T, scene) {
  const root = new T.Group(),
    fixed = new T.Group();
  root.name = 'The midnight letter shop';
  scene.add(root);
  root.add(fixed);
  const geometries = new Set(),
    materials = new Set(),
    textures = new Set(),
    batches = [];
  const geo = (g) => (geometries.add(g), g),
    mat = (m) => (materials.add(m), m);
  const PI = Math.PI,
    tau = PI * 2,
    { sin, cos } = Math;
  let seed = 323624;
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const pick = (a) => a[Math.floor(rand() * a.length)];
  const still =
    typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  function group(p, x = 0, y = 0, z = 0) {
    const g = new T.Group();
    g.position.set(x, y, z);
    p.add(g);
    return g;
  }
  const cube = geo(new T.BoxGeometry()),
    sheet = geo(new T.PlaneGeometry()),
    sphere = geo(new T.DodecahedronGeometry(1)),
    tubes = new Map(),
    rings = new Map(),
    palette = new Map();
  function color(c) {
    if (typeof c !== 'string') return c;
    if (!palette.has(c))
      palette.set(
        c,
        mat(
          c.startsWith('!')
            ? new T.MeshBasicMaterial({ color: c.slice(1) })
            : new T.MeshLambertMaterial({ color: c, flatShading: true }),
        ),
      );
    return palette.get(c);
  }
  function mesh(p, g, c, x, y, z, sx = 1, sy = 1, sz = 1) {
    const o = new T.Mesh(g, color(c));
    o.position.set(x, y, z);
    o.scale.set(sx, sy, sz);
    p.add(o);
    return o;
  }
  const box = (p, c, x, y, z, w, h, d) => mesh(p, cube, c, x, y, z, w, h, d);
  const ball = (p, c, x, y, z, r, h = r, d = r) => mesh(p, sphere, c, x, y, z, r, h, d);
  function cyl(p, c, x, y, z, r, h, rt = 1, n = 12) {
    const k = rt + '/' + n;
    if (!tubes.has(k)) tubes.set(k, geo(new T.CylinderGeometry(rt, 1, 1, n)));
    return mesh(p, tubes.get(k), c, x, y, z, r, h, r);
  }
  function loop(p, c, x, y, z, r, f = 0.085) {
    if (!rings.has(f)) rings.set(f, geo(new T.TorusGeometry(1, f, 6, 24)));
    return mesh(p, rings.get(f), c, x, y, z, r, r, r);
  }
  function paint(w, h, fn) {
    const canvas = document.createElement('canvas');
    canvas.width = w;
    canvas.height = h;
    fn(canvas.getContext('2d'));
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    textures.add(map);
    return map;
  }
  const soft = paint(128, 128, (c) => {
    const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    for (const [d, a] of [
      [0, 1],
      [0.28, 0.74],
      [0.64, 0.19],
      [1, 0],
    ])
      g.addColorStop(d, 'rgba(255,255,255,' + a + ')');
    c.fillStyle = g;
    c.fillRect(0, 0, 128, 128);
  });
  function glow(p, x, y, z, w, c, opacity) {
    const g = new T.Sprite(
      mat(
        new T.SpriteMaterial({
          map: soft,
          color: c,
          transparent: true,
          blending: T.AdditiveBlending,
          opacity,
          depthWrite: false,
        }),
      ),
    );
    g.position.set(x, y, z);
    g.scale.setScalar(w);
    p.add(g);
    return g;
  }
  const shadow = mat(
    new T.MeshBasicMaterial({
      map: soft,
      color: 0x1c090b,
      depthWrite: false,
      transparent: true,
      opacity: 0.83,
    }),
  );
  const pool = mat(
    new T.MeshBasicMaterial({
      map: soft,
      color: 0xff9a31,
      blending: T.AdditiveBlending,
      depthWrite: false,
      transparent: true,
      opacity: 0.5,
    }),
  );
  function patch(p, x, z, w, d, y = 0.009, m = shadow) {
    const o = mesh(p, sheet, m, x, y, z, w, d, 1);
    o.rotation.x = -PI / 2;
    return o;
  }
  function point(x, y, z, c, power, reach) {
    const l = new T.PointLight(c, power, reach, 1.75);
    l.position.set(x, y, z);
    root.add(l);
    return l;
  }
  root.add(new T.HemisphereLight(0xffe6cb, 0x8d5872, 1.08));
  const key = new T.DirectionalLight(0xffdab7, 1.3);
  key.position.set(-4, 8, 5);
  root.add(key);
  const pendantLight = point(-3.45, 2.6, -2.25, 0xffad5c, 11, 6.6);
  const deskLight = point(2.7, 1.91, -0.27, 0xffb657, 7, 5.1);
  point(3.7, 2.7, -2.52, 0x87bcff, 6, 6.4);
  const oak = '#965034',
    walnut = '#502925',
    dark = '#38202a',
    trim = '#693630',
    brass = '#dda95e',
    jade = '#1c5655',
    cream = '#fada9b',
    paper = '#ffeaca',
    light = '!#ffe6aa',
    red = '#c03128';
  const woods = ['#884632', '#8d4a32', '#9b5537', '#815038', '#935039', '#965338'];
  const books = ['#aa4143', '#d88039', '#457880', '#44806e', '#95373a', '#e3b25d', '#654662'];
  // Staggered floorboards, exposed cut edge, and an uncluttered central path.
  box(fixed, dark, 0, -0.26, 0, 12.18, 0.43, 8.13);
  for (let j = 0; j < 19; j++) {
    let x = -6;
    const z = -4 + ((j + 0.5) * 8) / 19;
    while (x < 5.99) {
      const w = Math.min(6 - x, (x === -6 ? 1 : 2.6) + rand() * 1.7);
      box(fixed, pick(woods), x + w / 2, -0.036, z, w - 0.014, 0.072, 8 / 19 - 0.009);
      if (w > 1) {
        box(fixed, '#63312b', x + w * 0.53, 0.001, z + 0.055, w * (0.23 + rand() * 0.54), 0.0015, 0.009);
        for (const t of [-1, 1]) box(fixed, trim, x + 0.085, 0.002, z + 0.115 * t, 0.025, 0.003, 0.025);
      }
      x += w;
    }
  }
  for (const sign of [-1, 1]) {
    box(fixed, trim, sign * 3.55, -0.035, 3.985, 4.91, 0.24, 0.16);
    box(fixed, brass, sign * 3.55, 0.085, 3.985, 4.94, 0.016, 0.042);
  }
  box(fixed, oak, 0, 0.014, 3.86, 2.25, 0.032, 0.3);
  box(fixed, '#603532', 0, 0.012, 3.33, 1.98, 0.024, 0.68);
  for (let i = -2; i <= 2; i++) box(fixed, '#bb8154', 0, 0.026, 3.33 + i * 0.118, 1.82, 0.004, 0.021);
  function wall(p, w) {
    box(p, walnut, 0, 2.1, 0, w, 0.01 + 4.2, 0.14);
    for (let i = 0; i < 18; i++)
      box(
        p,
        i < 6 ? pick(['#315d54', '#26504d']) : pick(woods),
        0,
        0.115 + i * 0.231,
        0.081,
        w,
        0.223,
        0.066,
      );
    for (const y of [0.14, 1.36, 4.14])
      box(p, dark, 0, y, 0.132, w + 0.1, y === 4.14 ? 0.23 : 0.127, 0.192);
    for (const sign of [-1, 1]) box(p, trim, sign * (w / 2 - 0.034), 2.1, 0.121, 0.18, 4.32, 0.21);
  }
  wall(group(fixed, -2.51, 0, -4), 7.02);
  let left = group(fixed, -6, 0, 0);
  left.rotation.y = PI / 2;
  wall(left, 8);
  // Chamfered ocean window. Its angle keeps the sea visible from the house camera.
  const win = group(fixed, 3.5, 0, -2.8);
  win.rotation.y = -Math.atan2(2.4, 5);
  const night = paint(1024, 512, (c) => {
    const sky = c.createLinearGradient(0, 0, 0, 512);
    for (const [p, v] of [
      [0, '#08142d'],
      [0.42, '#214575'],
      [0.6, '#437699'],
      [0.61, '#163e67'],
      [1, '#082543'],
    ])
      sky.addColorStop(p, v);
    c.fillStyle = sky;
    c.fillRect(0, 0, 1024, 512);
    const g = c.createRadialGradient(649, 140, 5, 649, 140, 155);
    g.addColorStop(0, '#c3f3ff');
    g.addColorStop(1, '#659eff00');
    c.fillStyle = g;
    c.fillRect(0, 0, 1024, 315);
    for (let j = 0; j < 120; j++) {
      c.fillStyle = 'rgba(206,239,255,' + (0.3 + 0.7 * rand()) + ')';
      c.fillRect(rand() * 1024, rand() * 264, 1 + rand() * 3, 1 + rand() * 2);
    }
    c.fillStyle = '#fff6d7';
    c.beginPath();
    c.arc(649, 140, 39, 0, tau);
    c.fill();
    for (let j = 0; j < 480; j++) {
      const y = rand() * 201,
        x = rand() * 1024;
      c.fillStyle =
        Math.abs(x - 649) < 23 + rand() * 90 ? 'rgba(158,226,255,.72)' : 'rgba(103,191,240,.24)';
      c.fillRect(x, 310 + y, rand() * 50 + 5, rand() * 4 + 0.5);
    }
    for (let k = 0; k < 2; k++) {
      c.fillStyle = k ? '#0a1d35' : '#1a3556';
      c.beginPath();
      c.moveTo(0, 306);
      for (let i = 0; i <= 1024; i += 12)
        c.lineTo(
          i,
          308 -
            70 * Math.pow(Math.abs(i - 620) / 620, 1.1) * (1 + 0.45 * cos(i / 55 + k) + rand() * 0.25) +
            k * 18,
        );
      c.lineTo(1024, 329 + k * 15);
      c.lineTo(0, 329 + k * 15);
      c.fill();
    }
  });
  mesh(win, sheet, mat(new T.MeshBasicMaterial({ map: night })), 0, 2.48, 0, 5.52, 3.04, 1);
  box(win, jade, 0, 0.494, 0, 5.56, 1, 0.21);
  for (let i = 0; i < 22; i++) box(win, '#326862', -2.68 + i * 0.255, 0.51, 0.12, 0.226, 0.98, 0.08);
  for (let y of [0.15, 1, 4.04]) box(win, walnut, 0, y, 0.12, 5.61, 0.22, 0.3);
  for (let j = -2; j <= 2; j++) box(win, jade, j * 1.346, 2.52, 0.08, 0.103, 3.04, 0.16);
  box(win, jade, 0, 2.53, 0.073, 5.58, 0.101, 0.18);
  box(win, oak, 0, 1.04, 0.18, 5.62, 0.13, 0.57);
  for (const sign of [-1, 1])
    for (let j = 0; j < 4; j++) {
      let o = box(
        win,
        j % 2 ? '#163350' : '#263954',
        sign * (2.68 - 0.129 * j),
        2.56,
        0.26 + (j % 2) * 0.07,
        0.17,
        3.19,
        0.14,
      );
      o.rotation.z = sign * (0.035 * j);
    }
  for (let j = 0; j < 5; j++)
    box(win, j % 2 ? '#254564' : '#324d76', j * 1.005 - 2, 3.883, 0.232, 1, 0.47, 0.11);
  const pane = mat(
    new T.MeshBasicMaterial({
      transparent: true,
      opacity: 0.23,
      color: 0x4f9de5,
      depthWrite: false,
      map: soft,
      blending: T.AdditiveBlending,
    }),
  );
  patch(fixed, 4.03, -0.86, 5.2, 3.4, 0.012, pane);
  glow(win, 0.79, 3.11, 0.32, 1.98, '#64beff', 0.27);
  function envelope(p, x, y, z, w, tilt = 0) {
    const f = group(p, x, y, z);
    f.rotation.z = tilt;
    box(f, pick([cream, paper, '#e6c593']), 0, 0, 0, w, w * 0.59, 0.034);
    for (let k of [-1, 1])
      box(f, '#a57248', k * w * 0.236, w * 0.13, 0.021, w * 0.535, 0.012, 0.009).rotation.z = k * 0.54;
    ball(f, red, 0, -0.028, 0.032, w * 0.078, w * 0.077, 0.024);
    return f;
  }
  function library(p, x, y, z, width) {
    let edge = x - width / 2;
    while (edge < x + width / 2 - 0.105) {
      const w = 0.081 + rand() * 0.097,
        h = 0.25 + rand() * 0.22;
      box(p, pick(books), edge + w / 2, y + h / 2, z, w - 0.008, h, 0.27);
      box(p, brass, edge + w / 2, y + h * 0.74, z + 0.14, w * 0.89, 0.02, 0.018);
      edge += w;
    }
  }
  // Pigeonholes: some hold sealed letters, others journals and stationery.
  box(fixed, dark, -1.48, 2.41, -3.775, 4.48, 3.03, 0.16);
  for (let j = 0; j <= 5; j++) box(fixed, trim, -1.48, 1.15 + j * 0.555, -3.47, 4.56, 0.074, 0.54);
  for (let i = 0; i <= 6; i++) box(fixed, walnut, -3.7 + i * 0.74, 2.55, -3.47, 0.064, 2.82, 0.54);
  for (let j = 0; j < 5; j++)
    for (let i = 0; i < 6; i++) {
      const x = -3.33 + i * 0.74,
        y = 1.19 + j * 0.555;
      if ((i + 2 * j) % 7 === 0) library(fixed, x, y, -3.41, 0.6);
      else if (rand() > 0.115) envelope(fixed, x, y + 0.213, -3.315, 0.565, rand() * 0.17 - 0.086);
    }
  // Brass clock, with an independently animated second hand.
  const clock = group(fixed, -4.71, 3.12, -3.66);
  clock.rotation.x = PI / 2;
  cyl(clock, dark, 0, 0, 0, 0.78, 0.18, 1, 36);
  cyl(clock, brass, 0, 0.11, 0, 0.71, 0.04, 1, 36);
  cyl(clock, cream, 0, 0.146, 0, 0.642, 0.04, 1, 36);
  for (let j = 0; j < 12; j++) {
    const a = (j * PI) / 6;
    box(
      clock,
      walnut,
      sin(a) * 0.544,
      0.176,
      cos(a) * 0.544,
      0.034,
      0.023,
      j % 3 ? 0.108 : 0.166,
    ).rotation.y = a;
  }
  const hands = group(root, -4.71, 3.12, -3.47);
  const tick = group(hands);
  box(tick, red, 0, 0.188, 0.04, 0.022, 0.47, 0.015);
  box(hands, walnut, 0, 0.23, 0, 0.041, 0.475, 0.035);
  box(hands, walnut, -0.132, 0.101, 0.01, 0.057, 0.352, 0.035).rotation.z = 0.916;
  ball(hands, brass, 0, 0, 0.052, 0.054);
  function mug(p, x, y, z) {
    cyl(p, cream, x, y + 0.137, z, 0.119, 0.245, 1.23);
    cyl(p, walnut, x, y + 0.267, z, 0.119, 0.015);
    loop(p, cream, x + 0.151, y + 0.147, z, 0.087, 0.23);
  }
  function bottle(p, x, y, z, h = 1) {
    const f = group(p, x, y, z);
    f.scale.setScalar(h);
    cyl(f, '#148981', 0, 0.23, 0, 0.16, 0.46);
    cyl(f, '#40ab9f', 0, 0.515, 0, 0.16, 0.12, 0.47);
    cyl(f, '#44ac9f', 0, 0.655, 0, 0.079, 0.176);
    cyl(f, oak, 0, 0.748, 0, 0.078, 0.099, 1.14);
    cyl(f, red, 0, 0.609, 0, 0.105, 0.044);
    box(f, cream, 0, 0.247, 0.156, 0.143, 0.243, 0.016);
    box(f, '!#92f7d9', -0.092, 0.284, 0.128, 0.024, 0.28, 0.025);
    return f;
  }
  function plant(p, x, y, z, s = 1) {
    const a = group(p, x, y, z);
    a.scale.setScalar(s);
    cyl(a, '#b55a37', 0, 0.16, 0, 0.168, 0.32, 1.27);
    cyl(a, '#ea8451', 0, 0.31, 0, 0.237, 0.084);
    for (let j = 0; j < 10; j++) {
      const r = j * 0.628;
      const f = group(a);
      f.rotation.y = r;
      ball(
        f,
        pick(['#29705d', '#3a7856', '#8da95a']),
        0.19,
        0.46 + rand() * 0.232,
        0,
        0.115,
        0.323,
        0.08,
      ).rotation.z = -0.5 - rand() * 0.97;
    }
  }
  // Writing counter and coffee equipment.
  patch(fixed, -2.5, -2.22, 7.4, 2.5);
  box(fixed, walnut, -2.49, 0.55, -2.34, 5.55, 1.11, 1.13);
  for (let j = 0; j < 14; j++)
    box(fixed, j % 2 ? oak : '#a05d3b', -5.04 + j * 0.391, 0.57, -1.768, 0.376, 0.911, 0.075);
  for (const y of [0.112, 0.985]) box(fixed, trim, -2.49, y, -1.709, 5.55, 0.118, 0.11);
  box(fixed, oak, -2.49, 1.145, -2.34, 5.82, 0.146, 1.37);
  box(fixed, brass, -2.49, 1.165, -1.645, 5.88, 0.05, 0.027);
  const pad = group(fixed, -1.73, 1.23, -2.3);
  pad.rotation.y = -0.13;
  box(pad, jade, 0, 0, 0, 1.53, 0.027, 1.036);
  box(pad, paper, 0, 0.024, 0, 0.664, 0.018, 0.828);
  for (let j = 0; j < 5; j++)
    box(pad, '#b98d5a', -0.06, 0.036, -0.23 + j * 0.086, 0.341 + rand() * 0.128, 0.009, 0.016);
  cyl(pad, dark, 0.57, 0.105, -0.274, 0.109, 0.169);
  cyl(pad, brass, 0.57, 0.19, -0.274, 0.082, 0.054);
  box(pad, '#c15639', 0.456, 0.056, 0.154, 0.048, 0.042, 0.533).rotation.y = 0.46;
  envelope(fixed, -0.45, 1.26, -2.18, 0.76, 0.1).rotation.x = -PI / 2;
  mug(fixed, -2.96, 1.223, -2.12);
  plant(fixed, 0.02, 1.22, -2.7, 0.74);
  const grinder = group(fixed, -4.82, 1.22, -2.33);
  box(grinder, trim, 0, 0.223, 0, 0.548, 0.453, 0.527);
  box(grinder, oak, 0, 0.235, 0.272, 0.447, 0.25, 0.032);
  ball(grinder, brass, 0, 0.238, 0.321, 0.055);
  cyl(grinder, dark, 0, 0.56, 0, 0.178, 0.211, 1.9);
  cyl(grinder, brass, 0, 0.694, 0, 0.334, 0.045);
  cyl(grinder, dark, 0, 0.774, 0, 0.043, 0.136);
  box(grinder, brass, 0.177, 0.863, 0, 0.397, 0.036, 0.069);
  ball(grinder, walnut, 0.35, 0.941, 0, 0.061, 0.105, 0.061);
  for (let i = 0; i < 3; i++) {
    let x = -4.16 + i * 0.379;
    const h = 0.42 + 0.1 * (i % 2);
    cyl(fixed, pick(['#d9a669', '#478578', '#bb6547']), x, 1.22 + h / 2, -2.49, 0.166, h);
    box(fixed, cream, x, 1.42, -2.32, 0.18, 0.12, 0.016);
    cyl(fixed, brass, x, 1.25 + h, -2.49, 0.177, 0.068);
  }
  const sugarGlass = mat(
    new T.MeshBasicMaterial({ color: 0xcaf7ee, transparent: true, opacity: 0.23, depthWrite: false }),
  );
  const sugar = group(fixed, -3.5, 1.22, -1.94);
  cyl(sugar, sugarGlass, 0, 0.24, 0, 0.21, 0.47, 1, 16);
  cyl(sugar, brass, 0, 0.49, 0, 0.224, 0.065, 0.84);
  ball(sugar, brass, 0, 0.55, 0, 0.055);
  for (let j = 0; j < 22; j++)
    ball(
      sugar,
      pick(['#ffd69e', '#fb8678', '#8ce4cb', '#ffe4c5']),
      0.131 * sin(j * 2.4),
      0.072 + Math.floor(j / 5) * 0.072,
      0.131 * cos(j * 2.4),
      0.066,
    );
  const shelf = group(fixed, -5.76, 0, -0.241);
  shelf.rotation.y = PI / 2;
  for (let i = 0; i < 3; i++) {
    box(shelf, walnut, 0, 1 + i * 0.737, 0, 3.89, 0.102, 0.54);
    library(shelf, -0.804, 1.055 + i * 0.737, 0, 1.714);
    for (let k = 0; k < 3; k++)
      bottle(shelf, 0.39 + k * 0.533, 1.055 + i * 0.737, 0, 0.64 + 0.131 * rand());
  }
  for (const side of [-1, 1]) box(shelf, trim, side * 1.887, 1.75, 0, 0.123, 2.928, 0.45);
  // Bottles awaiting collection on the left-hand cedar stand.
  patch(fixed, -4.84, 2.46, 3.1, 2.8);
  const cart = group(fixed, -4.851, 0, 2.402);
  cart.rotation.y = 0.28;
  for (let x of [-0.771, 0.771])
    for (let z of [-0.473, 0.473]) box(cart, walnut, x, 0.47, z, 0.14, 0.93, 0.14);
  for (let y of [0.26, 0.872]) {
    box(cart, oak, 0, y, 0, 1.93, 0.133, 1.227);
    box(cart, brass, 0, y, 0.62, 1.944, 0.032, 0.027);
  }
  for (let i = -1; i <= 1; i++) {
    bottle(cart, 0.471 * i, 0.947, i === 0 ? -0.131 : 0.109, i === 0 ? 1.3 : 0.8);
    bottle(cart, 0.54 * i, 0.335, 0, 0.562);
  }
  glow(cart, 0, 1.34, 0.179, 1.814, '#68ffde', 0.45);
  plant(fixed, -5.12, 0, 0.962, 1.451);
  // Woven rug, round oak table, three chairs and the signature green banker’s lamp.
  const table = group(fixed, 2.581, 0, 0.033);
  const rug = group(table);
  rug.scale.z = 0.925;
  for (const [radius, y, c] of [
    [2.52, 0.008, trim],
    [2.395, 0.016, '#b57845'],
    [2.35, 0.019, '#833632'],
    [2.09, 0.022, '#b57845'],
    [2.04, 0.026, '#532535'],
  ])
    cyl(rug, c, 0, y, 0, radius, 0.009, 1, 48);
  for (let j = 0; j < 44; j++)
    box(
      rug,
      '#dcaa65',
      sin((j * tau) / 44) * 2.22,
      0.027,
      cos((j * tau) / 44) * 2.22,
      0.116,
      0.01,
      0.116,
    ).rotation.y = (j * tau) / 44 + PI / 4;
  patch(table, 0, 0, 3.2, 3.15, 0.04);
  cyl(table, trim, 0, 0.169, 0, 0.642, 0.223, 0.62);
  cyl(table, walnut, 0, 0.626, 0, 0.231, 0.86);
  cyl(table, walnut, 0, 1.036, 0, 1.257, 0.175, 1, 32);
  cyl(table, '#bc7042', 0, 1.136, 0, 1.239, 0.063, 1, 32);
  for (let i = -3; i <= 3; i++)
    box(table, '#9b5f3e', 0, 1.169, i * 0.291, Math.sqrt(1.5 - (i * 0.291) ** 2) * 2, 0.003, 0.012);
  const chairs = [];
  for (let a of [-1.52, 0.84, 2.962]) {
    const chair = group(table, sin(a) * 1.654, 0.054, cos(a) * 1.654);
    chairs.push([chair.position.x + 2.581, chair.position.z + 0.033]);
    chair.rotation.y = a;
    patch(chair, 0, 0, 1.26, 1.28, 0.003);
    for (let x of [-0.298, 0.298])
      for (let z of [-0.25, 0.25])
        box(chair, trim, x, z > 0 ? 0.603 : 0.236, z, 0.084, z > 0 ? 1.206 : 0.472, 0.085);
    box(chair, oak, 0, 0.472, 0, 0.724, 0.121, 0.7);
    box(chair, '#286763', 0, 0.553, 0, 0.673, 0.112, 0.646);
    box(chair, oak, 0, 1.084, 0.277, 0.79, 0.326, 0.123);
  }
  const lamp = group(table, 0.32, 1.166, -0.435);
  cyl(lamp, brass, 0, 0.047, 0, 0.211, 0.09, 0.843);
  cyl(lamp, brass, 0, 0.414, 0, 0.032, 0.742);
  box(lamp, brass, 0, 0.746, 0, 0.848, 0.04, 0.052);
  box(lamp, light, 0, 0.743, 0, 0.692, 0.067, 0.345);
  cyl(lamp, '#21846c', 0, 0.87, 0, 0.198, 0.777, 1, 12).rotation.z = PI / 2;
  for (const k of [-1, 1]) ball(lamp, brass, 0.425 * k, 0.869, 0, 0.061);
  for (let j = 0; j < 8; j++) ball(lamp, brass, 0.345, 0.711 - j * 0.046, 0.084, 0.018);
  ball(lamp, brass, 0.345, 0.34, 0.084, 0.041);
  glow(lamp, 0, 0.693, 0.119, 1.68, '#ffcb64', 0.43);
  patch(table, 0.26, 0.177, 2.08, 1.67, 1.176, pool);
  envelope(table, -0.262, 1.211, 0.325, 0.77, -0.26).rotation.x = -PI / 2;
  bottle(table, -0.671, 1.176, -0.438, 0.91);
  mug(table, 0.694, 1.17, 0.325);
  plant(fixed, 5.356, 0, -1.093, 1.63);
  plant(fixed, 5.41, 0, 3.12, 1.47);
  // Warm lights and hand-placed pools keep a readable silhouette on the floor.
  for (const [x, y, z] of [
    [-3.97, 3.65, -2.1],
    [-5.43, 3.32, 2.14],
    [0.77, 3.59, -2.83],
    [5.37, 3.25, -1.01],
  ]) {
    cyl(fixed, dark, x, (4.28 + y) / 2, z, 0.019, 4.28 - y);
    cyl(fixed, light, x, y - 0.24, z, 0.17, 0.415);
    cyl(fixed, trim, x, y, z, 0.276, 0.161, 0.36);
    cyl(fixed, brass, x, y - 0.481, z, 0.211, 0.078);
    for (let j = 0; j < 4; j++)
      box(
        fixed,
        walnut,
        x + sin((PI * j) / 2) * 0.159,
        y - 0.237,
        z + cos((PI * j) / 2) * 0.159,
        0.026,
        0.449,
        0.026,
      );
    glow(fixed, x, y - 0.21, z, 2.244, '#ffac43', 0.54);
    patch(fixed, x, z + 0.6, 4, 3, 0.032, pool);
  }
  // One draw per shape family / light response. No geometry is allocated in the loop.
  fixed.updateMatrixWorld(true);
  const fam = new Map();
  fixed.traverse((o) => {
    if (!o.isMesh || o.material.map || o.material.transparent) return;
    const code = o.geometry.id + ':' + !!o.material.isMeshBasicMaterial;
    if (!fam.has(code)) fam.set(code, []);
    fam.get(code).push(o);
  });
  for (const parts of fam.values()) {
    const batch = new T.InstancedMesh(
      parts[0].geometry,
      color(parts[0].material.isMeshBasicMaterial ? '!#ffffff' : '#ffffff'),
      parts.length,
    );
    parts.forEach((o, i) => {
      batch.setMatrixAt(i, o.matrixWorld);
      batch.setColorAt(i, o.material.color);
      o.removeFromParent();
    });
    root.add(batch);
    batches.push(batch);
  }
  const dustGeo = geo(new T.BufferGeometry()),
    cloud = [];
  for (let j = 0; j < 108; j++)
    cloud.push(rand() * 10.39 - 5.19, rand() * 3.28 + 0.44, rand() * 4.72 - 1.77);
  dustGeo.setAttribute('position', new T.Float32BufferAttribute(cloud, 3));
  const dust = new T.Points(
    dustGeo,
    mat(
      new T.PointsMaterial({
        color: 0xffdfa2,
        size: 0.038,
        transparent: true,
        opacity: 0.68,
        depthWrite: false,
      }),
    ),
  );
  root.add(dust);
  const fly = group(root);
  ball(fly, '!#fff7b8', 0, 0, 0, 0.078);
  const halo = glow(fly, 0, 0, 0, 1.31, '#ffb32b', 0.83);
  const wing = [-1, 1].map((k) => ball(fly, '!#fff1bd', 0.102 * k, 0.087, 0, 0.065, 0.121, 0.024));
  const hotspots = [
    { id: 'write', label: '柜台写信', x: -1.7, z: -0.99, h: 2.24 },
    { id: 'round', label: 'Mentor Table', x: 2.18, z: 1.733, h: 2.13 },
    { id: 'beach', label: '拾取漂流瓶', x: -3.48, z: 2.215, h: 1.57 },
    { id: 'exit', label: '推门出店', x: 0, z: 3.25, h: 1.03 },
  ];
  function canWalk(x, z) {
    if (x < -5.08 || x > 5.57 || z > 3.62 || z < -3.5 || z < (x - 1) * 0.48 - 3.32) return false;
    if ((x < 0.693 && z < -1.276) || (x < -3.58 && z > 1.46 && z < 3.46)) return false;
    if (
      Math.hypot(x - 2.581, z - 0.033) < 1.527 ||
      chairs.some(([a, b]) => Math.hypot(x - a, z - b) < 0.61)
    )
      return false;
    return ![
      [-5.12, 0.96],
      [5.36, -1.09],
      [5.41, 3.12],
    ].some(([a, b]) => Math.hypot(x - a, z - b) < 0.58);
  }
  let disposed = false;
  function update(t, dt, x, z) {
    if (disposed) return;
    const a = still ? 0 : t;
    const proximity = (px, pz) => Math.max(0, 1 - Math.hypot((x ?? 0) - px, (z ?? 3.25) - pz) / 2.1);
    pendantLight.intensity =
      11 + 0.26 * sin(a * 1.7) + 0.065 * cos(a * 5.3) + 1.45 * proximity(-1.7, -0.99);
    deskLight.intensity = 7 + 0.18 * sin(a * 1.2) + 1.9 * proximity(2.18, 1.733);
    tick.rotation.z = (-a * tau) / 60;
    dust.position.set(0.125 * sin(a * 0.35), 0.11 * sin(a * 0.48), 0);
    fly.position.set(1.745 + 0.31 * sin(a * 1.31), 1.69 + 0.12 * sin(a * 2.7), 0.245 + 0.25 * cos(a));
    halo.material.opacity = 0.76 + 0.17 * sin(a * 3);
    wing.forEach((o, i) => (o.rotation.z = (i ? 1 : -1) * (0.6 + 0.47 * sin(a * 23))));
  }
  function dispose() {
    if (disposed) return;
    disposed = true;
    root.removeFromParent();
    for (const b of batches) b.dispose();
    for (const set of [geometries, materials, textures]) {
      set.forEach((r) => r.dispose());
      set.clear();
    }
  }
  update(0, 0, 0, 3.25);
  return { update, dispose, hotspots, canWalk };
}
