// Close-ups for the letter shop. The host owns rendering and the paper UI.
// All assets are procedural. No letter text (or other user data) enters this scene.
export function makeLetterScene(T, kind) {
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.05, 110);
  const { PI, sin, cos } = Math;
  const wet = kind === 'beach';
  const outside = wet || kind === 'milkbox';
  const tau = PI * 2;
  const assets = new Set();
  const keep = (item) => {
    assets.add(item);
    return item;
  };
  const shaders = new Map();
  const tubes = new Map();
  const cube = keep(new T.BoxGeometry());
  const sheet = keep(new T.PlaneGeometry());
  const stone = keep(new T.DodecahedronGeometry(1));
  const rim = keep(new T.TorusGeometry(1, 0.065, 5, 28));
  let seed = 32605;
  const rand = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
  const pick = (xs) => xs[Math.floor(rand() * xs.length)];
  const brass = '#e1a45c',
    dark = '#301e26',
    oak = '#995437',
    trim = '#4f2c27';
  const wood = ['#87482e', '#9a5435', '#874632', '#9b5735', '#a4603c'];
  const mint = '#5ab6a0',
    teal = '#205957',
    paper = '#fff0c8';
  function group(parent, x = 0, y = 0, z = 0) {
    const o = new T.Group();
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  }
  const fixed = group(scene);
  function paint(c) {
    if (typeof c !== 'string') return c;
    if (!shaders.has(c))
      shaders.set(
        c,
        keep(
          c.startsWith('!')
            ? new T.MeshBasicMaterial({ color: c.slice(1) })
            : new T.MeshLambertMaterial({ color: c, flatShading: true }),
        ),
      );
    return shaders.get(c);
  }
  function obj(parent, geometry, c, x, y, z, w, h, d) {
    const o = new T.Mesh(geometry, paint(c));
    o.position.set(x, y, z);
    o.scale.set(w, h, d);
    parent.add(o);
    return o;
  }
  const brick = (p, c, x, y, z, w, h, d) => obj(p, cube, c, x, y, z, w, h, d);
  const pebble = (p, c, x, y, z, w, h = w, d = w) => obj(p, stone, c, x, y, z, w, h, d);
  function tube(p, c, x, y, z, r, h, ratio = 1, sides = 16) {
    const key = `${ratio}:${sides}`;
    if (!tubes.has(key)) tubes.set(key, keep(new T.CylinderGeometry(ratio, 1, 1, sides)));
    return obj(p, tubes.get(key), c, x, y, z, r, h, r);
  }
  function ring(p, c, x, y, z, r) {
    return obj(p, rim, c, x, y, z, r, r, r);
  }
  function rod(p, c, a, b, r) {
    const v = new T.Vector3(...a),
      u = new T.Vector3(...b),
      m = v.clone().lerp(u, 0.5);
    const part = tube(p, c, m.x, m.y, m.z, r, u.distanceTo(v));
    part.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), u.sub(v).normalize());
    return part;
  }
  const pixels = new Uint8Array(64 * 64 * 4);
  for (let j = 0; j < 4096; j++) {
    const r = Math.hypot((j % 64) - 31.5, (j >> 6) - 31.5) / 32;
    pixels.set([255, 255, 255, Math.round(255 * Math.max(0, 1 - r * r) ** 3)], j * 4);
  }
  const soft = keep(new T.DataTexture(pixels, 64, 64));
  soft.magFilter = T.LinearFilter;
  soft.needsUpdate = true;
  function glow(p, x, y, z, size, color, opacity) {
    const g = new T.Sprite(
      keep(
        new T.SpriteMaterial({
          color,
          map: soft,
          opacity,
          transparent: true,
          depthWrite: false,
          blending: T.AdditiveBlending,
        }),
      ),
    );
    p.add(g);
    g.scale.setScalar(size);
    g.position.set(x, y, z);
    return g;
  }
  const shadow = keep(
    new T.MeshBasicMaterial({
      map: soft,
      color: 0x100f20,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    }),
  );
  function shade(p, x, y, z, w, d) {
    obj(p, sheet, shadow, x, y, z, w, d, 1).rotation.x = -PI / 2;
  }
  function light(x, y, z, color, intensity, range) {
    const l = new T.PointLight(color, intensity, range, 1.85);
    l.position.set(x, y, z);
    scene.add(l);
    return l;
  }
  scene.background = new T.Color(0x12233b);
  scene.fog = new T.FogExp2(0x17273f, 0.014);
  scene.add(new T.HemisphereLight(outside ? 0xb3ceff : 0xffecd2, 0x85698b, 1.12));
  const key = new T.DirectionalLight(outside ? 0xc5ddff : 0xffdfbf, 1.78);
  key.position.set(-5, 9, 4);
  scene.add(key);
  const moonlight = new T.DirectionalLight(0x9baaff, 1.15);
  moonlight.position.set(8, 5, -8);
  scene.add(moonlight);
  const fireflies = [];
  function fairy(x, y, z, color = '#ffce72') {
    const g = group(scene, x, y, z);
    pebble(g, '!#fff6bf', 0, 0, 0, 0.064, 0.096, 0.062);
    const wings = [-1, 1].map((j) => pebble(g, '!#fff2cc', j * 0.077, 0.092, 0, 0.047, 0.114, 0.023));
    const halo = glow(g, 0, 0, 0.01, 1.02, color, 0.68);
    fireflies.push({ g, wings, halo, x, y, z });
  }
  function letter(p, x, y, z, scale = 1, angle = 0) {
    const g = group(p, x, y, z);
    g.scale.setScalar(scale);
    g.rotation.y = angle;
    brick(g, paper, 0, 0, 0, 1.14, 0.046, 0.72);
    for (let j of [-1, 1]) rod(g, '#c78951', [j * 0.55, 0.025, -0.33], [0, 0.025, 0.085], 0.009);
    tube(g, '#bb3024', 0, 0.045, 0.085, 0.098, 0.04, 1, 12);
    ring(g, '#f06141', 0, 0.067, 0.085, 0.065).rotation.x = -PI / 2;
    return g;
  }
  function flowers(p, x, y, z, n, scale = 1) {
    const g = group(p, x, y, z);
    g.scale.setScalar(scale);
    for (let i = 0; i < n; i++) {
      const a = i * 2.4,
        r = 0.54 * Math.sqrt((i + 1) / n),
        xx = cos(a) * r,
        zz = sin(a) * r,
        hh = 0.32 + rand() * 0.4;
      rod(g, '#36685b', [0, 0.04, 0], [xx, hh, zz], 0.018);
      pebble(
        g,
        pick(['#3a705e', '#66976b', '#2b6059']),
        xx,
        hh * 0.62,
        zz,
        0.098,
        0.246,
        0.077,
      ).rotation.z = -0.87 * xx;
      const flower = group(g, xx, hh, zz);
      flower.rotation.x = -0.4 - rand() * 0.62;
      const c = pick(['#a398fd', '#94b9f3', '#eee8fa', '#728ae1']);
      for (let j = 0; j < 5; j++)
        pebble(flower, c, 0.075 * cos((j * tau) / 5), 0.075 * sin((j * tau) / 5), 0, 0.065, 0.058, 0.05);
      pebble(flower, '!#fff0b2', 0, 0, 0.046, 0.039);
    }
  }
  function paneledWall(z) {
    brick(fixed, dark, 0, 3, z, 44, 14, 0.12);
    for (let j = -4; j < 18; j++) {
      const y = 0.52 * j;
      brick(fixed, pick(wood), 0, y, z + 0.096, 44, 0.508, 0.102);
      for (let a = 0; a < 9; a++)
        brick(
          fixed,
          trim,
          rand() * 15 - 6,
          y + rand() * 0.39 - 0.2,
          z + 0.148,
          0.18 + rand() * 1.4,
          0.012,
          0.004,
        );
    }
    for (let x of [-5.3, -2.15, 2.17, 6.5, 10.7]) brick(fixed, trim, x, 3, z + 0.18, 0.21, 14, 0.25);
  }
  function lantern(x, y, z) {
    const g = group(fixed, x, y, z);
    rod(g, dark, [0, 0.4, 0], [0, 5, 0], 0.03);
    tube(g, '!#ffe89e', 0, 0, 0, 0.228, 0.58, 1, 8);
    tube(g, trim, 0, 0.37, 0, 0.37, 0.18, 0.31, 8);
    tube(g, brass, 0, -0.31, 0, 0.239, 0.078, 1, 8);
    tube(g, dark, 0, -0.4, 0, 0.09, 0.12, 2.4, 8);
    for (let a = 0; a < 6; a++)
      tube(g, trim, 0.226 * cos((a * PI) / 3), 0, 0.226 * sin((a * PI) / 3), 0.016, 0.57);
    glow(g, 0, 0, 0.18, 2.3, '#ffb657', 0.57);
    light(x, y - 0.27, z + 0.36, 0xffb054, 7, 5);
  }
  function lamp(p, x, y, z) {
    const g = group(p, x, y, z);
    shade(g, 0, 0.023, 0, 1.36, 0.86);
    tube(g, trim, 0, 0.05, 0, 0.38, 0.092, 0.93);
    tube(g, brass, 0, 0.14, 0, 0.3, 0.12, 0.48);
    tube(g, brass, 0, 0.75, 0, 0.047, 1.24);
    brick(g, brass, 0, 1.31, 0, 1.19, 0.058, 0.07);
    brick(g, '!#ffedab', 0, 1.26, 0.18, 0.91, 0.126, 0.43);
    brick(g, '#28665c', 0, 1.43, 0.15, 1.08, 0.23, 0.57);
    brick(g, '#368c77', 0, 1.57, 0.1, 1.01, 0.125, 0.41);
    brick(g, brass, 0, 1.32, 0.435, 1.08, 0.035, 0.029);
    for (let j of [-1, 1]) pebble(g, brass, j * 0.585, 1.33, 0.03, 0.072);
    tube(g, brass, 0.44, 1.01, 0.22, 0.009, 0.5);
    pebble(g, brass, 0.44, 0.75, 0.22, 0.038);
    glow(g, 0, 1.15, 0.21, 1.85, '#ffc752', 0.46);
    light(x, y + 0.94, z + 0.45, 0xffb257, 6, 4.1);
  }
  function coffee(p, x, y, z) {
    shade(p, x, y + 0.01, z, 0.99, 0.82);
    tube(p, paper, x, y + 0.026, z, 0.35, 0.046, 1.1);
    tube(p, '#ffdea0', x, y + 0.246, z, 0.164, 0.38, 1.43);
    tube(p, '#4a2019', x, y + 0.438, z, 0.21, 0.009);
    ring(p, '#f4c880', x + 0.248, y + 0.26, z, 0.125);
  }
  let surf, lid, shimmer, desk, eye;
  if (kind === 'milkbox') {
    eye = [-3.35, 5, 10.9];
    desk = [0, 2.02, 0];
    paneledWall(-1.08);
    for (let j = -12; j < 22; j++)
      for (let k = 0; k < 25; k++)
        brick(
          fixed,
          pick(['#455065', '#536176', '#384860']),
          j * 1.17 + 0.52 * (k % 2),
          -0.124,
          k * 0.69 - 0.31,
          1.146,
          0.24,
          0.675,
        );
    const cabinet = group(fixed, 0, 0, 0);
    shade(cabinet, 0, 0.015, 0.02, 6.15, 3.2);
    for (let j of [-1, 1]) {
      brick(cabinet, trim, j * 1.16, 0.84, -0.46, 0.185, 1.68, 0.27);
      rod(cabinet, trim, [j * 1.16, 0.51, -0.41], [j * 1.16, 1.09, 0.64], 0.074);
      brick(cabinet, mint, j * 1.46, 1.99, 0.09, 0.145, 1.72, 1.54);
    }
    brick(cabinet, teal, 0, 1.16, 0.075, 3.1, 0.23, 1.59);
    brick(cabinet, '#183638', 0, 1.97, -0.63, 2.94, 1.61, 0.12);
    brick(cabinet, '#327e75', 0, 1.96, 0.86, 2.94, 1.54, 0.12);
    for (let i = 0; i < 7; i++)
      brick(cabinet, i % 2 ? '#429283' : '#468d84', (i - 3) * 0.406, 1.95, 0.927, 0.397, 1.42, 0.036);
    brick(cabinet, mint, 0, 2.69, 0.91, 3.07, 0.108, 0.21);
    brick(cabinet, teal, 0, 1.2, 0.935, 3.14, 0.12, 0.212);
    for (let j of [-1, 1])
      for (let y of [1.36, 2.54]) {
        brick(cabinet, brass, j * 1.376, y, 0.964, 0.228, 0.202, 0.048);
        pebble(cabinet, trim, j * 1.376, y, 0.991, 0.036);
      }
    // Enamel milk-bottle medallion on the front. The box is visibly open, not a posting slot.
    tube(cabinet, brass, 0, 1.91, 0.985, 0.509, 0.07, 1, 32).rotation.x = PI / 2;
    tube(cabinet, teal, 0, 1.91, 1.024, 0.452, 0.033, 1, 32).rotation.x = PI / 2;
    tube(cabinet, paper, 0, 1.805, 1.054, 0.155, 0.326);
    tube(cabinet, paper, 0, 2.032, 1.054, 0.155, 0.129, 0.59);
    tube(cabinet, paper, 0, 2.135, 1.054, 0.09, 0.115);
    tube(cabinet, '#e98256', 0, 2.203, 1.054, 0.111, 0.054);
    lid = group(scene, 0, 2.766, -0.69);
    brick(lid, '#34766c', 0, 0, 0.83, 3.23, 0.185, 1.82);
    brick(lid, mint, 0, -0.11, 0.81, 2.99, 0.05, 1.53);
    brick(lid, brass, 0, -0.18, 1.43, 0.58, 0.114, 0.084);
    for (let j of [-1, 1]) tube(cabinet, brass, j * 0.96, 2.77, -0.67, 0.064, 0.41).rotation.z = PI / 2;
    for (let j = 0; j < 3; j++) {
      const l = letter(cabinet, (j - 1) * 0.55, 2.82 + 0.083 * j, -0.22 + j * 0.29, 1.5);
      l.rotation.x = 1.36;
      l.rotation.z = 0.1 - 0.13 * j;
    }
    lantern(-1.95, 3.79, 0.69);
    light(0.18, 3.68, 1.22, 0xffb56c, 1.72, 3.8);
    shimmer = glow(cabinet, 0, 2.94, 0.66, 2.24, '#ff9e47', 0.32);
    for (let j of [-1, 1]) {
      tube(cabinet, '#9b4e36', j * 1.82, 0.46, 0.7, 0.37, 0.91, 1.34);
      tube(cabinet, '#ce784e', j * 1.82, 0.886, 0.7, 0.524, 0.121);
      flowers(cabinet, j * 1.82, 0.915, 0.7, 12, 1.17);
    }
    fairy(1.69, 3.75, 0.99);
  } else if (wet) {
    eye = [-1, 4.05, 9.9];
    desk = [0, 1.08, 0.06];
    const water = keep(
      new T.ShaderMaterial({
        uniforms: { time: { value: 0 } },
        vertexShader: `varying vec3 p; void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
        fragmentShader: `varying vec3 p; uniform float time;void main(){float y=p.z+.083*p.x; float a=sin(8.*y+2.*sin(p.x*.8+time*.5)+time*1.2)+sin(y*17.+p.x*1.8-time*.9);float choppiness=sin(y*2.+p.x*1.3+time*.2)*sin(y*3.4-p.x*1.7+time*.3);float edge=y-0.08*a-.16*sin(p.x*1.5+time*.9);float v=1.-smoothstep(-.3,1.1,edge);vec3 sea=mix(vec3(.014,.22,.25),vec3(.002,.014,.08),smoothstep(.0,7.,-y));sea+=smoothstep(1.23,2.2,a+.48*choppiness)*vec3(.19,.39,.5)*(.24+.76*exp(-.43*p.x*p.x));vec3 sand=vec3(.38,.24,.16)+.05*sin(y*.7);vec3 c=mix(sand,sea,v);c+=vec3(.52,.62,.7)*(1.-smoothstep(.02,.08,abs(edge-.32)));gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
      }`,
      }),
    );
    surf = water.uniforms.time;
    obj(fixed, sheet, water, 0, -0.03, -1, 84, 84, 1).rotation.x = -PI / 2;
    const glass = keep(
      new T.MeshPhongMaterial({
        color: 0x74eed8,
        transparent: true,
        opacity: 0.34,
        shininess: 85,
        depthWrite: false,
        side: T.DoubleSide,
      }),
    );
    const flask = group(fixed, 0, 0.545, 0.5);
    flask.rotation.z = 0.21;
    flask.rotation.x = 0.17;
    shade(fixed, 0.05, 0.008, 0.5, 2.29, 1.14);
    tube(flask, glass, 0, 0.44, 0, 0.643, 1.86, 0.94, 24);
    tube(flask, glass, 0, 1.56, 0, 0.6, 0.389, 0.4, 24);
    tube(flask, glass, 0, 2, 0, 0.239, 0.58, 1, 24);
    for (const [r, y] of [
      [0.604, -0.44],
      [0.594, 1.35],
      [0.245, 2.182],
      [0.245, 2.284],
    ])
      ring(flask, '#75f3dc', 0, y, 0, r).rotation.x = PI / 2;
    tube(flask, '#b77f42', 0, 2.39, 0, 0.21, 0.38, 1.13);
    tube(flask, '#fff4c5', 0, 0.48, 0, 0.353, 1.55);
    tube(flask, '#d5352f', 0, 0.55, 0, 0.36, 0.11);
    rod(flask, '!#91f9fa', [-0.408, -0.22, 0.479], [-0.38, 1.22, 0.476], 0.022);
    glow(flask, 0, 0.42, 0.1, 2.35, '#76f8df', 0.24);
    for (let i = 0; i < 75; i++) {
      const x = rand() * 18 - 7,
        z = rand() * 5 + 0.5;
      if (Math.hypot(x, z - 0.55) < 1.3) continue;
      const r = 0.035 + rand() ** 4 * 0.27;
      pebble(
        fixed,
        pick(['#62403a', '#e1b285', '#798390', '#fff0b2']),
        x,
        0.01,
        z,
        r,
        0.45 * r,
        r * 0.75,
      );
    }
    for (let j of [-1, 1])
      for (let i = 0; i < 4; i++)
        pebble(fixed, '#344860', j * (2.86 + rand()), 0.08, -1.4 + rand(), 0.66, 0.43, 0.56);
    for (let j = 0; j < 5; j++)
      rod(
        fixed,
        '#e67752',
        [0.97, 0.064, 1.35],
        [0.97 + 0.36 * cos((j * tau) / 5), 0.04, 1.35 + 0.36 * sin((j * tau) / 5)],
        0.078,
      );
    fairy(-1.1, 2.74, 0.15);
  } else {
    const round = kind === 'round';
    eye = [2.7, 6.98, 9];
    desk = [0, 1.42, 0];
    paneledWall(-3.29);
    for (let j = 0; j < 37; j++) brick(fixed, pick(wood), 0, -0.057, -3 + j * 0.51, 52, 0.1, 0.496);
    const view = group(fixed, 0.4, 3, -3.017);
    brick(view, '!#12294b', 0, 0, 0, 7.1, 4.05, 0.11);
    brick(view, '!#194467', 0, -1.2, 0.066, 7.1, 1.63, 0.04);
    for (let i = 0; i < 110; i++)
      brick(
        view,
        pick(['!#417998', '!#68a4ba', '!#547590']),
        rand() * 6.9 - 3.45,
        -0.53 - rand() * 1.4,
        0.102,
        0.045 + rand() * 0.47,
        0.022,
        0.019,
      );
    tube(view, '!#f8faff', -0.86, 0.55, 0.14, 0.325, 0.03, 1, 30).rotation.x = PI / 2;
    glow(view, -0.86, 0.55, 0.23, 2.55, '#72bdff', 0.7);
    for (let j = -2; j <= 2; j++) brick(view, trim, j * 1.762, 0, 0.177, 0.102, 4.15, 0.21);
    for (let j of [-1, 0, 1]) brick(view, trim, 0, j * 2, 0.177, 7.24, 0.11, 0.19);
    for (let i = 0; i < 48; i++)
      pebble(view, '!#b0dcef', rand() * 6.7 - 3.35, 0.26 + rand() * 1.68, 0.1, 0.009 + rand() * 0.016);
    lantern(-2.41, 3.42, -0.78);
    lamp(fixed, -0.125, 1.27, -0.62);
    coffee(fixed, 1.21, 1.286, 0.12);
    if (round) {
      tube(fixed, '#6c2a2c', 0, 0.017, 0, 3.07, 0.032, 1, 40);
      const rug = ring(fixed, brass, 0, 0.04, 0, 2.76);
      rug.rotation.x = PI / 2;
      rug.scale.z = 0.13;
      tube(fixed, oak, 0, 0.56, 0, 0.29, 1.16);
      tube(fixed, trim, 0, 1.11, 0, 2.02, 0.214, 1, 40);
      tube(fixed, '#be7643', 0, 1.241, 0, 2.05, 0.075, 1, 40);
      for (let i = 0; i < 3; i++) {
        const a = 0.16 + (i * tau) / 3,
          chair = group(fixed, 2.39 * sin(a), 0, -2.39 * cos(a));
        chair.rotation.y = -a;
        for (let j of [-1, 1])
          for (let k of [-1, 1]) brick(chair, trim, j * 0.45, 0.387, k * 0.39, 0.095, 0.774, 0.095);
        brick(chair, trim, 0, 0.77, 0, 1.22, 0.129, 1.08);
        brick(chair, teal, 0, 0.889, 0, 1.12, 0.124, 1.02);
        brick(chair, trim, 0, 1.34, -0.49, 1.17, 1.21, 0.134);
        brick(chair, jadeColor(i), 0, 1.53, -0.41, 1.03, 0.663, 0.081);
        fairy(
          1.42 * sin(a) + (i === 0 ? 0.68 : 0),
          i === 0 ? 2.55 : 2.18,
          -1.4 * cos(a),
          ['#ffc74f', '#8affff', '#ff9ba5'][i],
        );
      }
      letter(fixed, 0.08, 1.312, 0.71, 1.13, 0.12);
    } else {
      brick(fixed, trim, 0, 1.16, 0, 7.7, 0.22, 3.55);
      brick(fixed, '#b66b41', 0, 1.26, 0, 7.69, 0.073, 3.61);
      brick(fixed, teal, -0.38, 1.317, 0.49, 3.26, 0.025, 2.22);
      brick(fixed, paper, -0.4, 1.345, 0.56, 1.26, 0.02, 1.68).rotation.y = 0.07;
      for (let j = 0; j < 6; j++)
        brick(
          fixed,
          '#bb8558',
          -0.42,
          1.36,
          0.07 + 0.16 * j,
          j === 5 ? 0.58 : 0.97,
          0.008,
          0.012,
        ).rotation.y = 0.07;
      rod(fixed, '#ffbc50', [0.45, 1.4, 0.98], [0.76, 1.4, -0.03], 0.048);
      letter(fixed, -2.28, 1.335, -0.35, 0.9, 0.33);
      for (let j of [-1, 1])
        for (let k of [-1, 1]) brick(fixed, trim, j * 3.39, 0.578, k * 1.52, 0.21, 1.156, 0.21);
      fairy(-1.34, 2.04, 0.05);
    }
  }
  function jadeColor(i) {
    return ['#296855', '#266377', '#943d35'][i];
  }
  // Batch only static, opaque geometry, retaining individually animated pieces and soft light sprites.
  const groups = new Map();
  fixed.updateMatrixWorld(true);
  fixed.traverse((o) => {
    if (!o.isMesh || o.material.transparent || o.material.isShaderMaterial) return;
    const k = o.geometry.id + ':' + o.material.isMeshBasicMaterial;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(o);
  });
  for (const parts of groups.values()) {
    const batch = keep(
      new T.InstancedMesh(
        parts[0].geometry,
        paint(parts[0].material.isMeshBasicMaterial ? '!#ffffff' : '#ffffff'),
        parts.length,
      ),
    );
    parts.forEach((o, i) => {
      batch.setMatrixAt(i, o.matrixWorld);
      batch.setColorAt(i, o.material.color);
      o.removeFromParent();
    });
    scene.add(batch);
  }
  const points = keep(new T.BufferGeometry()),
    dust = [];
  for (let j = 0; j < 64; j++) dust.push(rand() * 12 - 4, rand() * 5, rand() * 3.5 - 0.9);
  points.setAttribute('position', new T.Float32BufferAttribute(dust, 3));
  const cloud = new T.Points(
    points,
    keep(
      new T.PointsMaterial({
        color: 0xffebb2,
        opacity: 0.71,
        transparent: true,
        depthWrite: false,
        size: 0.024,
      }),
    ),
  );
  scene.add(cloud);
  camera.position.set(...eye);
  camera.lookAt(...desk);
  camera.updateMatrixWorld();
  function resize(w, h, compact = w <= 790) {
    const ratio = Math.max(1, w) / Math.max(1, h),
      full = wet ? 5.43 : kind === 'round' ? 7.62 : 6.41;
    const width = Math.max(full * (compact ? 1.1 : 2.25), ratio * full * (compact ? 0.95 : 1.12));
    const center = compact ? 0.5 : 0.208;
    camera.left = -width * center;
    camera.right = width * (1 - center);
    camera.top = (width / ratio) * 0.5;
    camera.bottom = -camera.top;
    camera.updateProjectionMatrix();
  }
  function update(t) {
    if (lid) lid.rotation.x = -0.91 - 0.048 * cos(t * 0.47);
    if (shimmer) shimmer.material.opacity = 0.29 + 0.05 * sin(t * 1.52);
    if (surf) surf.value = t;
    cloud.position.y = sin(t * 0.7) * 0.16;
    fireflies.forEach(({ g, wings, halo, y, x, z }, i) => {
      g.position.set(x + 0.139 * cos(t + i * 1.7), y + 0.134 * sin(t * 1.5 + i), z + 0.12 * sin(t + i));
      halo.material.opacity = 0.68 + 0.14 * cos(t * 2 + i);
      wings.forEach((w, j) => (w.rotation.z = (j ? 1 : -1) * (0.73 + 0.39 * sin(t * 17 + i))));
    });
  }
  function dispose() {
    for (const a of assets) a.dispose();
    assets.clear();
    scene.clear();
  }
  resize(1000, 660);
  update(0);
  return { scene, camera, update, resize, dispose };
}
