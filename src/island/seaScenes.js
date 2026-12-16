// Two views of the same stretch of coast. Everything is built locally; the host
// supplies Three, the renderer and a clock (kept still for reduced motion).
export function makeSeaScene(T, kind) {
  const tower = kind === 'lighthouse';
  const scene = new T.Scene();
  const camera = new T.PerspectiveCamera(47, 1, 0.06, 230);
  const fixed = new T.Group();
  scene.add(fixed);
  const { sin, cos, PI } = Math;
  let seed = 479;
  const random = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const materials = new Map(),
    shapes = new Map();
  function solid(c) {
    if (!materials.has(c))
      materials.set(
        c,
        c.startsWith('!')
          ? new T.MeshBasicMaterial({ color: c.slice(1) })
          : new T.MeshStandardMaterial({ color: c, roughness: 0.86, flatShading: true }),
      );
    return materials.get(c);
  }
  function model(g, c, x, y, z, w = 1, h = 1, d = 1, parent = fixed) {
    const o = new T.Mesh(g, typeof c === 'string' ? solid(c) : c);
    o.scale.set(w, h, d);
    o.position.set(x, y, z);
    parent.add(o);
    return o;
  }
  const cube = new T.BoxGeometry(),
    pebble = new T.DodecahedronGeometry(1);
  const box = (c, x, y, z, w, h, d, p) => model(cube, c, x, y, z, w, h, d, p);
  const ball = (c, x, y, z, w, h = w, d = w, p) => model(pebble, c, x, y, z, w, h, d, p);
  function cyl(c, x, y, z, r, h, top = 1, n = 12, p) {
    const key = top + '/' + n;
    if (!shapes.has(key)) shapes.set(key, new T.CylinderGeometry(top, 1, 1, n));
    return model(shapes.get(key), c, x, y, z, r, h, r, p);
  }
  function piece(x, y, z) {
    const g = new T.Group();
    g.position.set(x, y, z);
    scene.add(g);
    return g;
  }
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 128;
  const ctx = canvas.getContext('2d'),
    gradient = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [offset, alpha] of [
    [0, 1],
    [0.15, 0.62],
    [0.45, 0.15],
    [1, 0],
  ])
    gradient.addColorStop(offset, `rgba(255,255,255,${alpha})`);
  ctx.fillStyle = gradient;
  ctx.fillRect(0, 0, 128, 128);
  const soft = new T.CanvasTexture(canvas);
  function glow(x, y, z, size, color, opacity, parent = scene) {
    const o = new T.Sprite(
      new T.SpriteMaterial({
        map: soft,
        color,
        opacity,
        transparent: true,
        depthWrite: false,
        blending: T.AdditiveBlending,
      }),
    );
    o.position.set(x, y, z);
    o.scale.setScalar(size);
    parent.add(o);
    return o;
  }
  const skyLight = new T.HemisphereLight(0xbddcff, 0x5f6c9b, tower ? 1.3 : 0.94);
  const moonlight = new T.DirectionalLight(0xa1ceff, 2.6);
  moonlight.position.set(6, 8, -10);
  scene.add(skyLight, moonlight);
  const lamp = new T.PointLight(0xffa950, tower ? 13 : 5, 6, 1.65);
  scene.add(lamp);
  const clock = { value: 0 },
    moonX = { value: tower ? -0.39 : 0.15 };
  const sky = new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: { time: clock, mx: moonX },
    vertexShader: `varying vec3 ray;
      void main(){ray=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
    fragmentShader: `varying vec3 ray; uniform float mx,time;
      float hash(vec2 uv){return fract(sin(dot(uv,vec2(57.71,227.63)))*3457.17);}
      void main(){
        vec3 dir=normalize(ray); float h=max(dir.y,0.0);
        vec3 c=mix(vec3(.04,.17,.32),vec3(.002,.014,.064),smoothstep(0.,.235,h));
        c=mix(c,vec3(.001,.0045,.022),smoothstep(.12,.48,h));
        c+=vec3(.085,.036,.047)*exp(-h*29.);
        vec2 uv=vec2(atan(dir.x,-dir.z),asin(dir.y));
        vec2 tile=uv*98.,cell=floor(tile);float r=hash(cell);
        float star=(1.-smoothstep(.015,.12,length(fract(tile)-vec2(.2+.6*hash(cell+5.),.2+.6*hash(cell+21.)))))*step(.90,r);
        c+=vec3(.68,.82,.96)*star*(.74+.24*sin(r*300.+time))*smoothstep(.025,.11,h);
        // Long, softly lit wisps low on the horizon.
        float wind=uv.x-time*.004;
        float band=uv.y+.014*sin(wind*13.)+.006*sin(wind*42.)+.003*sin(wind*91.);
        float clouds=(1.-smoothstep(.003,.026,abs(band-.104)))*smoothstep(-.25,.75,cos(wind*17.+.3));
        clouds+=(1.-smoothstep(.004,.014,abs(band-.083)))*smoothstep(-.4,.74,sin(wind*16.));
        c=mix(c,vec3(.23,.29,.42),.25*clouds);
        // A short-lived trail, not a continuous animation loop across the view.
        float phase=mod(time+10.,16.);float head=phase*.29;
        vec2 delta=uv-vec2(-.03-head,.292-head*.53);
        float tail=exp(-abs(delta.y-.53*delta.x)*710.-max(delta.x,0.)*20.);
        c+=vec3(.39,.58,.8)*tail*step(0.,delta.x)*smoothstep(0.,.13,phase)*(1.-smoothstep(.6,1.1,phase));
        float d=distance(dir,normalize(vec3(mx,.187,-1.)));
        c+=vec3(.13,.28,.4)*exp(-d*11.)+vec3(.42,.57,.62)*exp(-d*26.);
        c=mix(c,vec3(1.,.98,.79),1.-smoothstep(.047,.048,d));
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  });
  const dome = model(new T.SphereGeometry(145, 48, 24), sky, 0, 0, 0, 1, 1, 1, scene);
  dome.renderOrder = -10;
  const water = new T.ShaderMaterial({
    uniforms: { time: clock, mx: moonX },
    vertexShader: `varying vec3 p;
    void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
    fragmentShader: `varying vec3 p;uniform float time,mx;
      float hash(vec2 uv){return fract(sin(dot(uv,vec2(57.71,227.63)))*3457.17);}
      void main(){
        vec2 q=p.xz-cameraPosition.xz;float z=max(1.,-q.y);float t=time*.44;
        float w=sin(p.x*1.2+p.z*.7+t)+.32*sin(p.x*2.6-t*1.4)+sin(p.z*.68+t);
        float a=p.z*4.+.47*w+.38*sin(p.z*3.+t);
        vec2 cell=vec2((p.x+sin(floor(a)*24.)*4.+t*.35)*1.22,floor(a));float g=hash(floor(cell));
        float wave=sin(a*6.283)*.5+.5; float r=g*wave;
        vec3 c=mix(vec3(.001,.019,.046),vec3(.019,.101,.229),smoothstep(3.,55.,z));
        c+=vec3(.005,.042,.063)*(.36+.19*w+g*.44);
        float shine=exp(-abs((q.x-z*mx+.27*w)/(.65+z*.048))*1.32);
        c+=vec3(.145,.24,.34)*shine*(.25+g)+vec3(.85,.91,.82)*shine*smoothstep(.36,.78,r);
        c+=vec3(.10,.28,.36)*smoothstep(.88,.99,r);
        c+=vec3(.82,.31,.056)*exp(-abs(q.x+z*.44+.18*w)*1.6)*r*.81;
        gl_FragColor=vec4(c,1.);
        #include <colorspace_fragment>
      }`,
  });
  model(new T.PlaneGeometry(220, 220), water, 0, tower ? -6 : -0.75, 0, 1, 1, 1, scene).rotation.x =
    -PI / 2;
  const brass = '#c58a43',
    oak = '#905536',
    dark = '#36282d',
    cream = '!#ffdb91';
  // Broken coastline, distant windows, one slowly drifting sailboat.
  const horizonY = tower ? -6 : -0.75;
  for (const side of [-1, 1])
    for (let i = 0; i < 17; i++) {
      const x = side * (10 + 3 * i),
        z = -40 - random() * 8;
      const height = 0.55 + i * 0.18 + random() * 1.9;
      ball(i % 2 ? '!#163353' : '!#183a5a', x, horizonY, z, 4 + random() * 4, height, 6);
      for (let n = 0; n < 4; n++)
        ball('!#ffbe72', x + random() * 2, horizonY + 0.61 + random(), z + 6, 0.06, 0.04, 0.04);
    }
  for (const side of [-1, 1])
    for (let j = 0; j < 7; j++) {
      const a = side * (0.41 + j * 0.115),
        h = 2.1 + random() * 4;
      ball('!#234972', a * 66, horizonY, -68, 10, h, 12);
      if (j > 1) ball('!#0c233e', a * 18, horizonY, -17, 2.21, h * 0.32, 1.92);
    }
  const distant = piece(-13.2, horizonY, -24.4);
  ball('!#0e2840', 0, 0, 0, 4, 0.88, 1.9, distant);
  cyl('#d1c4ba', 0, 1.93, 0, 0.51, 2.6, 0.61, 10, distant);
  cyl('#a73538', 0, 2.36, 0, 0.46, 0.48, 0.92, 10, distant);
  cyl(dark, 0, 3.21, 0, 0.62, 0.13, 1, 12, distant);
  cyl(cream, 0, 3.56, 0, 0.41, 0.6, 1, 12, distant);
  cyl('#c14639', 0, 4, 0, 0.69, 0.47, 0.06, 12, distant);
  const beacon = glow(0, 3.56, 0.3, 2.95, '#ffac45', 0.82, distant);
  for (const x of [-1.7, 1.4]) {
    box('#49455b', x, 0.88, 0.11, 1.61, 0.94, 0.82, distant);
    box(dark, x, 1.4, 0.1, 1.8, 0.23, 1, distant);
    for (let i = -1; i < 2; i++) box(cream, x + i * 0.48, 0.89, 0.54, 0.21, 0.29, 0.06, distant);
  }
  const boat = piece(6, horizonY + 0.08, -17);
  cyl('#603324', 0, 0, 0, 0.34, 0.24, 1.45, 9, boat).scale.x = 1.2;
  box('#d7bc8f', 0, 0.91, 0, 0.035, 1.85, 0.04, boat);
  const sailGeometry = new T.BufferGeometry();
  sailGeometry.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      [0.04, 0.27, 0, 0.04, 1.77, 0, 0.82, 0.27, 0, -0.04, 0.27, 0, -0.6, 0.27, 0, -0.04, 1.46, 0],
      3,
    ),
  );
  sailGeometry.computeVertexNormals();
  model(
    sailGeometry,
    new T.MeshBasicMaterial({ side: T.DoubleSide, color: 0xc3d8e4 }),
    0,
    0,
    0,
    1,
    1,
    1,
    boat,
  );
  const flame = glow(0, 0, 0, 2.3, '#ffa75b', 0.48);
  function lantern(x, y, z) {
    cyl(dark, x, y + 0.064, z, 0.295, 0.126);
    cyl(cream, x, y + 0.39, z, 0.196, 0.59);
    cyl('#324153', x, y + 0.75, z, 0.31, 0.19, 0.49);
    for (let j = 0; j < 4; j++)
      cyl(brass, x + 0.18 * sin((PI * j) / 2), y + 0.395, z + 0.18 * cos((PI * j) / 2), 0.022, 0.66);
    model(new T.TorusGeometry(0.13, 0.018, 6, 20), brass, x, y + 0.93, z);
    lamp.position.set(x, y + 0.58, z + 0.28);
    flame.position.set(x, y + 0.4, z + 0.18);
  }
  let rotor, spindle;
  if (tower) {
    // The circular keeper’s gallery opens out onto the water, framed by rafters.
    cyl('#794632', 0, -0.15, 0, 5, 0.26, 1, 32);
    for (let j = -11; j <= 11; j++)
      box(
        j % 2 ? oak : '#844b33',
        0,
        -0.035,
        j * 0.409,
        Math.sqrt(25 - j * j * 0.409 * 0.409) * 2,
        0.068,
        0.397,
      );
    for (let i = -5; i <= 5; i++) {
      const a = (i * PI) / 7.5,
        x = 4.45 * sin(a),
        z = -4.45 * cos(a),
        b = a + PI / 15;
      box('#33313b', x, 2.94, z, 0.186, 5.9, 0.22).rotation.y = -a;
      for (let j = 0; j < 5; j++) box(oak, x, 0.15 + j * 0.24, z, 0.222, 0.209, 0.26);
      for (let [y, c, h] of [
        [0.65, '#295059', 1.3],
        [1.34, oak, 0.139],
        [1.42, brass, 0.042],
        [3.38, dark, 0.06],
        [5.4, oak, 0.23],
      ])
        box(c, 4.35 * sin(b), y, -4.35 * cos(b), 1.93, h, 0.14).rotation.y = -b;
    }
    const letterLight = new T.PointLight(0xffca85, 5.4, 4, 1.8);
    letterLight.position.set(-1.23, 2.52, 1.39);
    scene.add(letterLight);
    const dx = -1.45;
    for (let i = 0; i < 6; i++)
      box(i % 2 ? '#975237' : '#884229', dx, 0.85, -1.6 + i * 0.335, 4.52, 0.18, 0.327);
    for (let x of [-1.97, 1.97])
      for (let z of [-1.48, -0.08]) box(dark, dx + x, 0.4, z, 0.19, 0.91, 0.19);
    box('#204743', dx, 0.955, -0.72, 2.49, 0.033, 1.33);
    lantern(dx - 1.74, 0.96, -1.08);
    const cabinet = piece(dx, 1, -1.02);
    cabinet.rotation.y = 0.17;
    box('#183638', 0, 0.38, 0, 1.59, 0.75, 1, cabinet);
    for (let k = 0; k < 6; k++) {
      const letter = box(
        k % 2 ? '#f8e2bc' : '#ffefd5',
        0,
        0.89 - k * 0.051,
        -0.34 + k * 0.135,
        1.25,
        0.74,
        0.055,
        cabinet,
      );
      letter.rotation.x = -0.19;
      letter.rotation.z = 0.067 * sin(k * 2);
    }
    box('#3b786b', 0, 0.38, 0.52, 1.74, 0.75, 0.09, cabinet);
    box('#ce9849', 0, 0.76, 0.52, 1.75, 0.052, 0.12, cabinet);
    for (let j of [-1, 1]) {
      box('#315654', 0.817 * j, 0.39, 0, 0.08, 0.8, 1.1, cabinet);
      box(brass, j * 0.762, 0.42, 0.581, 0.064, 0.68, 0.05, cabinet);
    }
    box(brass, 0, 0.37, 0.59, 0.51, 0.32, 0.052, cabinet);
    box('#533130', 0, 0.37, 0.628, 0.39, 0.17, 0.03, cabinet);
    const lid = box('#32655c', 0, 1.15, -0.695, 1.74, 1.14, 0.107, cabinet);
    lid.rotation.x = -0.35;
    const envelope = piece(dx + 0.18, 1.26, 0.148);
    envelope.rotation.set(-0.42, -0.04, 0.05);
    box('#fff1c3', 0, 0, 0, 1.29, 0.712, 0.05, envelope);
    for (const i of [-1, 1])
      box('#dca46c', 0.31 * i, 0.138, 0.028, 0.675, 0.022, 0.012, envelope).rotation.z = i * 0.5;
    cyl('#bc3030', 0, -0.032, 0.062, 0.116, 0.063, 1, 14, envelope).rotation.x = PI / 2;
    glow(dx + 0.12, 1.12, 0.31, 1.29, '#ffb647', 0.23);
    for (let j = 0; j < 3; j++)
      box(
        ['#724a3b', '#275365', '#b1593d'][j],
        0.25,
        1.001 + j * 0.13,
        -0.55,
        0.84,
        0.12,
        0.76,
      ).rotation.y = 0.09 * j;
    cyl('#d6c3a8', 0.27, 1.51, -0.55, 0.18, 0.37, 1.22);
    cyl('#392222', 0.27, 1.707, -0.55, 0.184, 0.01);
    // Copper lamp hood, turning reflector and meshed clockwork.
    const copper = '#db8246';
    cyl(dark, -2.3, 5.6, -1.55, 0.044, 1.96);
    cyl(copper, -2.3, 4.86, -1.55, 0.52, 0.34, 0.48, 18);
    cyl(cream, -2.3, 4.42, -1.55, 0.238, 0.59, 1, 16);
    cyl(copper, -2.3, 4.06, -1.55, 0.48, 0.125, 1, 18);
    for (let j = 0; j < 5; j++) cyl('#ffca75', -2.3, 4.21 + 0.102 * j, -1.55, 0.265, 0.022, 1, 16);
    glow(-2.3, 4.42, -1.55, 2.3, '#ffd27c', 0.56);
    rotor = piece(-2.3, 4.42, -1.55);
    box(copper, -0.31, 0, 0, 0.05, 0.62, 0.47, rotor);
    const beamGeo = new T.CylinderGeometry(0.16, 0.92, 6, 18, 1, true);
    const beamMat = new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: T.DoubleSide,
      blending: T.AdditiveBlending,
      vertexShader:
        'varying float a;void main(){a=uv.y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'varying float a;void main(){gl_FragColor=vec4(1.,.67,.23,.109*a*a);}',
    });
    model(beamGeo, beamMat, 3.1, 0, 0, 1, 1, 1, rotor).rotation.z = PI / 2;
    spindle = piece(-2.3, 3.946, -1.55);
    const gear = new T.Shape();
    for (let j = 0; j < 64; j++) {
      const a = (j * PI) / 32,
        r = j % 4 < 2 ? 0.428 : 0.349;
      gear.lineTo(r * sin(a), r * cos(a));
    }
    gear.closePath();
    const teeth = new T.ExtrudeGeometry(gear, { depth: 0.055, bevelEnabled: false });
    model(teeth, copper, 0, 0, 0, 1, 1, 1, spindle).rotation.x = PI / 2;
    model(teeth, brass, -2.91, 3.94, -1.55, 0.64, 0.64, 1).rotation.x = PI / 2;
    cyl(dark, -2.91, 4.34, -1.55, 0.032, 0.875);
    box(dark, -0.615, 0.58, 0.17, 2.12, 0.41, 0.41);
    for (let j = 0; j < 4; j++) {
      box('#9a4d29', -1.38 + 0.51 * j, 0.59, 0.393, 0.472, 0.311, 0.061);
      box('#2d2424', -1.38 + 0.51 * j, 0.609, 0.43, 0.343, 0.063, 0.019);
      box(brass, -1.38 + 0.51 * j, 0.495, 0.448, 0.074, 0.034, 0.048);
    }
    // Visitor looking up at the keeper’s mail cabinet.
    const visitor = piece(0.09, 0, 1.09);
    visitor.rotation.y = -0.87;
    cyl('#ffc126', 0, 0.821, 0, 0.353, 0.83, 0.71, 12, visitor);
    ball('#ffd02e', 0, 1.47, 0, 0.456, 0.49, 0.454, visitor);
    cyl('#b32a1c', 0, 1.113, 0, 0.353, 0.147, 1, 12, visitor);
    box('#bf4229', 0.227, 0.948, 0.263, 0.149, 0.486, 0.064, visitor).rotation.z = 0.267;
    box('#163455', 0, 0.715, 0.343, 0.486, 0.508, 0.187, visitor);
    box('#335379', 0, 0.663, 0.438, 0.436, 0.27, 0.062, visitor);
    for (const j of [-1, 1]) {
      ball('#ffbb1c', 0.33 * j, 0.818, 0, 0.12, 0.264, 0.136, visitor);
      cyl(dark, j * 0.138, 0.21, 0, 0.105, 0.42, 1, 9, visitor);
    }
    const pendant = new T.PointLight(0xffc578, 14, 6, 1.9);
    pendant.position.set(-2.1, 3.94, -0.67);
    scene.add(pendant);
    for (let j = 0; j < 9; j++) {
      const a = -0.6 + j * 0.29;
      const step = box(oak, 2.8 + 0.65 * sin(a), 0.13 + j * 0.37, 0.65 * cos(a) - 1.6, 1.55, 0.12, 0.52);
      step.rotation.y = a - PI / 2;
    }
    cyl(dark, 2.8, 2.5, -1.6, 0.123, 5);
    box('#88362c', 2.04, 0.37, 0.78, 1.24, 0.74, 0.98);
    for (let j = 0; j < 5; j++) {
      cyl(brass, 2.04, 0.77 + j * 0.041, 0.78, 0.43, 0.036, 1, 18);
    }
  } else {
    // Viewpoint, facing away from the player across the open sea.
    ball('#364657', 0, -0.52, 2.7, 6, 0.63, 3.8);
    for (let i = -13; i < 14; i++)
      box(i % 2 ? '#835235' : '#744a36', 0, 0.044, 2.28 + i * 0.235, 7.4, 0.102, 0.225);
    for (let side of [-1, 1]) {
      for (let j = 0; j < 4; j++) {
        let z = -0.62 + j * 1.35;
        cyl(oak, side * 3.35, 0.42, z, 0.098, 1.26);
        cyl(brass, side * 3.35, 1.024, z, 0.112, 0.055);
      }
      box(oak, side * 3.35, 1, 1.35, 0.21, 0.116, 4.36);
      for (let j = 0; j < 44; j++) {
        const x = side * (2.4 + random() * 1.8),
          z = -0.92 + random() * 3.1;
        ball(j % 2 ? '#104144' : '#37554b', x, 0.19, z, 0.35, 0.12 + random() * 0.36, 0.29);
        if (j % 3 === 0) ball(j % 2 ? '#faced5' : '#cea5db', x, 0.55, z, 0.078);
      }
    }
    lantern(1.86, 0.11, 0.62);
    for (const a of [-1.3, 0.87]) {
      box(dark, a, 0.65, 0.77, 0.115, 1.18, 0.107);
      box(dark, a, 0.39, 0.39, 0.115, 0.64, 0.087);
      box(dark, a, 0.6, 0.54, 0.147, 0.083, 0.76);
    }
    for (let j = 0; j < 4; j++) box(oak, -0.21, 0.66, 0.19 + 0.16 * j, 2.91, 0.085, 0.15);
    for (let j = 0; j < 3; j++)
      box(j === 2 ? '#c07c43' : '#9d603d', -0.21, 0.79 + j * 0.174, 0.78, 2.91, 0.151, 0.095);
    const coat = '#ffbb1c';
    cyl(coat, -0.61, 1.1, 0.31, 0.44, 0.84, 0.64);
    ball('#ffcf29', -0.61, 1.77, 0.26, 0.505, 0.55, 0.536);
    cyl('#ac291d', -0.61, 1.39, 0.33, 0.37, 0.162);
    box('#ae301b', -0.84, 1.29, 0.69, 0.155, 0.4, 0.069).rotation.z = -0.33;
    for (let a of [-1, 1]) ball(coat, -0.61 + a * 0.388, 1.08, 0.351, 0.144, 0.301, 0.159);
    box('#213857', 0.245, 0.991, 0.38, 0.528, 0.632, 0.367);
    box('#324a6b', 0.245, 1.044, 0.581, 0.475, 0.274, 0.07);
    box(brass, 0.245, 0.947, 0.632, 0.074, 0.119, 0.035);
    const rim = new T.DirectionalLight(0xffc090, 1.24);
    rim.position.set(2, 1, 5);
    scene.add(rim);
  }
  // Batch stationary opaque geometry; camera, tide and lantern still animate.
  const batches = new Map();
  fixed.updateMatrixWorld(true);
  for (const m of fixed.children) {
    const key = m.geometry.id + ':' + m.material.type;
    if (!batches.has(key)) batches.set(key, []);
    batches.get(key).push(m);
  }
  for (const parts of batches.values()) {
    const layer = new T.InstancedMesh(
      parts[0].geometry,
      parts[0].material.isMeshBasicMaterial ? solid('!#ffffff') : solid('#ffffff'),
      parts.length,
    );
    parts.forEach((o, i) => {
      layer.setMatrixAt(i, o.matrix);
      layer.setColorAt(i, o.material.color);
    });
    scene.add(layer);
  }
  scene.remove(fixed);
  fixed.clear();
  const firefly = piece(0, 0, 0);
  ball('!#fff8c0', 0, 0, 0, 0.038, 0.048, 0.046, firefly);
  glow(0, 0, 0, 0.55, '#ffd363', 0.87, firefly);
  const wings = [-1, 1].map((s) => ball('!#fff1bb', s * 0.062, 0.045, 0, 0.027, 0.067, 0.018, firefly));
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let baseX = 0,
    baseY = 0,
    baseZ = 0,
    targetX = 0,
    targetY = 0;
  function resize(w, h, compact = false) {
    const aspect = Math.max(0.1, w / Math.max(1, h));
    camera.aspect = aspect;
    if (tower) {
      const portrait = compact || aspect < 1.04;
      baseX = portrait ? -0.55 : 0.21;
      baseY = 2.78;
      baseZ = portrait ? 5 : 4.85;
      targetX = portrait ? -1.55 : -0.45 + 0.73 * aspect;
      targetY = 1.97;
      camera.fov = portrait ? Math.min(80, Math.max(51, 60 / aspect)) : 51;
      moonX.value = portrait ? -0.046 : -0.135;
    } else {
      baseY = 2.48;
      baseZ = aspect < 0.85 ? 9.3 : 5.55;
      targetY = 1.82;
      camera.fov = aspect < 0.85 ? 56 : 48;
      distant.position.x = aspect < 0.85 ? -5.9 : -13.2;
    }
    camera.updateProjectionMatrix();
  }
  function update(t) {
    if (still) t = 0;
    camera.position.set(baseX + sin(t * 0.124) * 0.048, baseY + 0.025 * sin(t * 0.215), baseZ);
    camera.lookAt(targetX, targetY, tower ? -0.54 : -3);
    dome.position.copy(camera.position);
    clock.value = t;
    lamp.intensity = (tower ? 11 : 5.8) + 0.34 * sin(3 * t) + 0.09 * sin(7 * t);
    wings.forEach((wing, i) => (wing.rotation.z = (i ? 1 : -1) * (0.81 + 0.33 * sin(t * 16))));
    if (tower) {
      rotor.rotation.y = t * 0.38;
      spindle.rotation.y = t * 0.61;
    }
    beacon.material.opacity = 0.56 + 0.25 * sin(0.93 * t);
    boat.rotation.z = 0.07 * sin(t * 0.65);
    boat.position.x = camera.aspect < 0.85 ? 3.98 + 0.45 * sin(t * 0.078) : 6 + sin(t * 0.078) * 2;
    firefly.position.set(
      (tower ? -1.15 : 0.6) + 0.22 * sin(0.71 * t),
      tower ? 2 + 0.12 * cos(t) : 1.73 + 0.13 * cos(t),
      tower ? -0.04 : 0.52,
    );
  }
  function dispose() {
    const geometries = new Set([cube, pebble, ...shapes.values()]),
      mats = new Set(materials.values());
    scene.traverse((o) => {
      if (o.geometry) geometries.add(o.geometry);
      if (o.material) mats.add(o.material);
      if (o.isInstancedMesh) o.dispose();
    });
    geometries.forEach((g) => g.dispose());
    mats.forEach((m) => m.dispose());
    soft.dispose();
    scene.clear();
  }
  resize(1280, 720);
  update(0);
  return { scene, camera, update, resize, dispose };
}
