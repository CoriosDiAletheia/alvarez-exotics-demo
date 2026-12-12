/* Rin y esfera de color modelados por código (sin modelos ni fotos externas).
   Se empaqueta en assets/js/rin3d.js:
   esbuild src/rin3d.js --bundle --format=esm --minify --outfile=assets/js/rin3d.js */
import {
  WebGLRenderer, Scene, PerspectiveCamera, PMREMGenerator, Group, Mesh, Color, Vector2, Vector3,
  MeshPhysicalMaterial, MeshStandardMaterial, MeshBasicMaterial, BufferGeometry, Float32BufferAttribute,
  LatheGeometry, SphereGeometry, CircleGeometry, RingGeometry, PlaneGeometry, TorusGeometry, ExtrudeGeometry, Shape,
  CanvasTexture, DirectionalLight, DoubleSide, BackSide, SRGBColorSpace, NeutralToneMapping,
} from 'three';

const TAU = Math.PI * 2;
const mezcla = (a, b, k) => a + (b - a) * k;
const suave = (a, b, x) => { const k = Math.min(1, Math.max(0, (x - a) / (b - a))); return k * k * (3 - 2 * k); };

export const ACABADOS = {
  Brillante: { metalness: 0.42, roughness: 0.2, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.15 },
  Satinado: { metalness: 0.62, roughness: 0.4, clearcoat: 0.35, clearcoatRoughness: 0.35, envMapIntensity: 1 },
  Mate: { metalness: 0.2, roughness: 0.74, clearcoat: 0, clearcoatRoughness: 1, envMapIntensity: 0.8 },
  Metalizado: { metalness: 0.95, roughness: 0.27, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.35 },
};

/* ---------- estudio: cajas de luz que se reflejan en la pintura ---------- */
function estudio(renderer) {
  const s = new Scene();
  s.add(new Mesh(new SphereGeometry(40, 32, 16), new MeshBasicMaterial({ color: new Color(0.025, 0.027, 0.03), side: BackSide })));
  const caja = (w, h, x, y, z, i, tinte = [1, 1, 1]) => {
    const m = new Mesh(new PlaneGeometry(w, h), new MeshBasicMaterial({ color: new Color(tinte[0] * i, tinte[1] * i, tinte[2] * i), side: DoubleSide }));
    m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m);
  };
  caja(16, 6, 0, 12, 5, 3.2);            // cenital
  caja(2.2, 16, -12, 2, 6, 5);           // tira izquierda
  caja(1.2, 16, 13, 1, 3, 3.5);          // tira derecha
  caja(9, 9, -8, 3, 14, 0.55);           // relleno frontal
  caja(20, 0.6, 0, 3.5, 15, 2.2);        // línea de horizonte
  caja(14, 3, 6, -9, 8, 0.35);           // rebote del piso
  caja(8, 3, 8, 6, -10, 2.5, [0.8, 0.88, 1]);
  const pm = new PMREMGenerator(renderer);
  const tex = pm.fromScene(s, 0.015, 0.1, 100).texture;
  pm.dispose();
  return tex;
}

const lienzo = (w, h, dibuja) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  dibuja(c.getContext('2d'), w, h);
  const t = new CanvasTexture(c); t.colorSpace = SRGBColorSpace; t.anisotropy = 8; return t;
};

/* perfil de revolución: puntos [radio, profundidad]; el eje de la rueda es Z */
const torno = (pts, mat, seg = 256) => {
  const g = new LatheGeometry(pts.map(([r, z]) => new Vector2(r, z)), seg);
  g.rotateX(Math.PI / 2);
  return new Mesh(g, mat);
};
const arco = (cr, cz, rad, a0, a1, n = 12) => Array.from({ length: n + 1 }, (_, i) => {
  const a = mezcla(a0, a1, i / n); return [cr + Math.cos(a) * rad, cz + Math.sin(a) * rad];
});

function llanta() {
  const goma = new MeshStandardMaterial({ color: 0x131315, roughness: 0.66, metalness: 0, envMapIntensity: 1, side: DoubleSide });
  const banda = [];
  /* banda de rodadura con tres canales, de atrás hacia delante */
  banda.push(...arco(1.84, -0.42, 0.18, -Math.PI / 2 + 0.25, 0, 14));
  for (const z of [-0.22, 0, 0.22]) banda.push([2.02, z - 0.055], [1.975, z - 0.035], [1.968, z], [1.975, z + 0.035], [2.02, z + 0.055]);
  banda.push(...arco(1.84, 0.42, 0.18, 0, Math.PI / 2 - 0.25, 14));
  const perfil = [
    [1.5, -0.5], [1.58, -0.6], [1.7, -0.63], ...banda,
    [1.86, 0.612], [1.83, 0.622], [1.63, 0.632], [1.6, 0.622], [1.585, 0.6], [1.55, 0.57], [1.5, 0.5],
  ];
  const g = new Group();
  g.add(torno(perfil, goma));
  /* letras del costado */
  const letras = lienzo(2048, 2048, (x) => {
    x.translate(1024, 1024); x.fillStyle = '#8d9096'; x.textAlign = 'center'; x.textBaseline = 'middle';
    const curva = (texto, centro, abajo, tam) => {
      x.font = `600 ${tam}px "Inter Tight", system-ui, sans-serif`;
      const R = 1024 * 0.935, paso = 1.12;
      const total = [...texto].reduce((a, c) => a + x.measureText(c).width * paso, 0) / R;
      let a = centro - (abajo ? -total : total) / 2;
      for (const c of texto) {
        const w = (x.measureText(c).width * paso) / R;
        a += (abajo ? -w : w) / 2;
        x.save(); x.rotate(a); x.translate(0, abajo ? R : -R); if (abajo) x.rotate(0); x.fillText(c, 0, 0); x.restore();
        a += (abajo ? -w : w) / 2;
      }
    };
    curva('ÁLVAREZ EXOTICS', 0, false, 78);
    curva('S T U D I O', 0, true, 64);
  });
  const texto = new Mesh(new RingGeometry(1.64, 1.82, 256, 1), new MeshStandardMaterial({ map: letras, transparent: true, roughness: 0.55, metalness: 0.1, depthWrite: false }));
  const uv = texto.geometry.attributes.uv, pos = texto.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) uv.setXY(i, pos.getX(i) / (1.86 * 2) + 0.5, pos.getY(i) / (1.86 * 2) + 0.5);
  texto.position.z = 0.6345;
  g.add(texto);
  return g;
}

/* rayo: sección redondeada barrida del centro a la orilla, una sola malla lisa */
function rayo(angulo, lado) {
  const L = 90, C = 48, pos = [], idx = [];
  const punto = (s) => {
    const r = mezcla(0.4, 1.47, s);
    const a = angulo + lado * (0.045 + 0.155 * suave(0.12, 1, s));
    return new Vector3(Math.cos(a) * r, Math.sin(a) * r, 0.2 + 0.31 * Math.pow(s, 1.8));
  };
  const Z = new Vector3(0, 0, 1);
  for (let i = 0; i <= L; i++) {
    const s = i / L, p = punto(s);
    const t = punto(Math.min(1, s + 0.002)).sub(punto(Math.max(0, s - 0.002))).normalize();
    const b = new Vector3().crossVectors(t, Z).normalize();
    const n = new Vector3().crossVectors(b, t).normalize();
    const ancho = mezcla(0.092, 0.064, s) + 0.05 * Math.pow(s, 9) + 0.05 * Math.pow(1 - s, 4);
    const alto = mezcla(0.085, 0.052, s) + 0.02 * Math.pow(s, 9);
    for (let j = 0; j < C; j++) {
      const a = (j / C) * TAU, c = Math.cos(a), se = Math.sin(a);
      const x = Math.sign(c) * Math.pow(Math.abs(c), 0.55) * ancho, y = Math.sign(se) * Math.pow(Math.abs(se), 0.62) * alto;
      pos.push(p.x + b.x * x + n.x * y, p.y + b.y * x + n.y * y, p.z + b.z * x + n.z * y);
    }
  }
  for (let i = 0; i < L; i++) for (let j = 0; j < C; j++) {
    const a = i * C + j, b = i * C + ((j + 1) % C), c = a + C, d = b + C;
    idx.push(a, b, c, b, d, c);
  }
  const g = new BufferGeometry();
  g.setAttribute('position', new Float32BufferAttribute(pos, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

function rin(pintura, metal) {
  const g = new Group();
  const oscuro = new MeshStandardMaterial({ color: 0x17181b, roughness: 0.45, metalness: 0.8, side: DoubleSide });
  /* barril (interior oscuro) y ceja */
  g.add(torno([[1.52, -0.56], [1.4, -0.52], [1.37, -0.3], [1.39, 0.3], [1.43, 0.46]], oscuro));
  const ceja = pintura.clone(); ceja.side = DoubleSide;
  g.add(torno([[1.43, 0.45], ...arco(1.485, 0.5, 0.055, Math.PI, Math.PI / 2, 10), [1.52, 0.572], ...arco(1.535, 0.535, 0.038, Math.PI / 2, 0, 10), [1.545, 0.49], [1.5, 0.47]], ceja));
  const filo = new Mesh(new TorusGeometry(1.522, 0.02, 24, 256), metal);
  filo.position.z = 0.574; g.add(filo);
  /* cinco rayos dobles */
  for (let k = 0; k < 5; k++) for (const lado of [-1, 1]) g.add(new Mesh(rayo(Math.PI / 2 + (k * TAU) / 5, lado), pintura));
  /* maza */
  g.add(torno([[0.56, 0], [0.56, 0.18], ...arco(0.51, 0.19, 0.05, 0, Math.PI / 2, 8), [0.45, 0.25], [0.24, 0.27], [0.22, 0.3], [0.2, 0.34], [0.001, 0.34]], pintura, 160));
  /* birlos */
  for (let k = 0; k < 5; k++) {
    const a = Math.PI / 2 + Math.PI / 5 + (k * TAU) / 5;
    const hueco = torno([[0.085, 0], [0.085, 0.015], [0.066, 0.02], [0.062, 0.002]], oscuro, 48);
    const birlo = torno([[0.052, 0], [0.052, 0.07], ...arco(0.03, 0.07, 0.022, 0, Math.PI / 2, 6), [0.001, 0.092]], metal, 48);
    for (const m of [hueco, birlo]) { m.position.set(Math.cos(a) * 0.35, Math.sin(a) * 0.35, 0.255); g.add(m); }
  }
  /* tapa central */
  const negro = new MeshPhysicalMaterial({ color: 0x050506, roughness: 0.12, metalness: 0.4, clearcoat: 1 });
  g.add(torno([[0.19, 0.33], [0.19, 0.38], ...arco(0.15, 0.38, 0.04, 0, Math.PI / 2, 8), [0.001, 0.425]], negro, 128));
  const sello = lienzo(512, 512, (x) => {
    x.strokeStyle = '#e8e9ec'; x.lineWidth = 15; x.lineCap = 'round'; x.lineJoin = 'round';
    x.beginPath(); x.moveTo(256, 120); x.lineTo(150, 370); x.moveTo(256, 120); x.lineTo(362, 370); x.moveTo(256, 120); x.lineTo(256, 370);
    x.moveTo(205, 250); x.lineTo(307, 250); x.moveTo(175, 312); x.lineTo(337, 312); x.stroke();
  });
  const marca = new Mesh(new CircleGeometry(0.14, 96), new MeshStandardMaterial({ map: sello, transparent: true, metalness: 0.6, roughness: 0.3 }));
  marca.position.z = 0.428; g.add(marca);
  return g;
}

function freno(mordaza) {
  const g = new Group();
  const barrenado = lienzo(1024, 1024, (x) => {
    x.fillStyle = '#8c9096'; x.fillRect(0, 0, 1024, 1024);
    for (let r = 505; r > 270; r -= 3) { x.strokeStyle = `rgba(${r % 2 ? 40 : 230},${r % 2 ? 40 : 230},${r % 2 ? 44 : 235},.09)`; x.beginPath(); x.arc(512, 512, r, 0, TAU); x.stroke(); }
    x.fillStyle = '#17181a';
    for (let k = 0; k < 24; k++) for (let j = 0; j < 4; j++) {
      const a = (k / 24) * TAU + j * 0.075, r = 300 + j * 55;
      x.beginPath(); x.arc(512 + Math.cos(a) * r, 512 + Math.sin(a) * r, 11, 0, TAU); x.fill();
    }
  });
  const acero = new MeshStandardMaterial({ map: barrenado, metalness: 0.85, roughness: 0.36 });
  const cara = new Mesh(new RingGeometry(0.55, 1.22, 192, 2), acero);
  cara.position.z = -0.08; g.add(cara);
  g.add(torno([[1.22, -0.2], [1.22, -0.081]], new MeshStandardMaterial({ color: 0x55585e, metalness: 0.9, roughness: 0.4, side: DoubleSide }), 192));
  g.add(torno([[0.55, -0.1], [0.56, 0.02], [0.3, 0.04], [0.001, 0.04]], new MeshStandardMaterial({ color: 0x3a3c41, metalness: 0.8, roughness: 0.45, side: DoubleSide }), 128));
  return { disco: g, pinza: pinza(mordaza) };
}
function pinza(mat) {
  const a0 = -0.62, a1 = 0.62, s = new Shape();
  s.absarc(0, 0, 1.3, a0, a1, false); s.absarc(0, 0, 0.86, a1, a0, true); s.closePath();
  const geo = new ExtrudeGeometry(s, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 8, curveSegments: 96 });
  const g = new Group();
  const m = new Mesh(geo, mat); m.position.z = -0.14; g.add(m);
  const t = lienzo(1024, 160, (x) => { x.fillStyle = '#fff'; x.font = '600 96px "Inter Tight", system-ui, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('Á L V A R E Z', 512, 84); });
  const et = new Mesh(new PlaneGeometry(0.9, 0.14), new MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
  et.position.set(1.085, 0, 0.083); et.rotation.z = -Math.PI / 2; g.add(et);
  g.rotation.z = Math.PI - 0.35;
  return g;
}

function sombra() {
  const t = lienzo(512, 512, (x) => {
    const g = x.createRadialGradient(256, 256, 0, 256, 256, 256);
    g.addColorStop(0, 'rgba(0,0,0,.85)'); g.addColorStop(0.55, 'rgba(0,0,0,.45)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    x.fillStyle = g; x.fillRect(0, 0, 512, 512);
  });
  const m = new Mesh(new PlaneGeometry(1, 1), new MeshBasicMaterial({ map: t, transparent: true, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.position.y = -2.04;
  return m;
}

/* ---------- escena ---------- */
export function crear(canvas, { arrastra = false, quieto = false } = {}) {
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.toneMapping = NeutralToneMapping;
  renderer.toneMappingExposure = 1.18;
  const escena = new Scene();
  escena.environment = estudio(renderer);
  const cam = new PerspectiveCamera(24, 1, 0.5, 80);

  const clave = new DirectionalLight(0xffffff, 1.3); clave.position.set(-4, 5, 7); escena.add(clave);
  const contra = new DirectionalLight(0xffffff, 2.2); contra.position.set(6, 1, -4); escena.add(contra);

  const pintura = new MeshPhysicalMaterial({ color: 0x6d737b, ...ACABADOS.Metalizado });
  const metal = new MeshStandardMaterial({ color: 0xd9dce1, metalness: 1, roughness: 0.16 });
  const mordaza = new MeshPhysicalMaterial({ color: 0xc8141b, roughness: 0.25, metalness: 0.2, clearcoat: 1 });
  const esfera = new MeshPhysicalMaterial({ color: 0x143f2a, ...ACABADOS.Satinado });

  const pose = new Group(); escena.add(pose);
  const rueda = new Group(), gira = new Group();
  const { disco, pinza: caliper } = freno(mordaza);
  gira.add(llanta(), rin(pintura, metal), disco);
  rueda.add(gira, caliper);
  const bola = new Mesh(new SphereGeometry(1.82, 192, 144), esfera);
  bola.visible = false;
  pose.add(rueda, bola);
  const suelo = sombra(); escena.add(suelo);

  /* los cambios de color y acabado se deslizan, no saltan */
  const metas = new Map();
  const ceja = () => gira.children[1].children[1].material;
  const pon = (mat, hex, acabado) => metas.set(mat, { c: new Color(hex), a: ACABADOS[acabado] });
  const aplica = (k) => metas.forEach((m, mat) => {
    mat.color.lerp(m.c, k);
    for (const p in m.a) mat[p] = mezcla(mat[p], m.a[p], k);
    if (mat === pintura) contra.color.lerp(m.c.clone().lerp(new Color(1, 1, 1), 0.45), k);
  });

  const P = { yaw: 0.45, pitch: 0, escala: 1, x: 0, y: 0 };
  let modo = 'rin', vel = 0.5, visible = false, vivo = 0, antes = 0, W = 0, H = 0, arr = null, extraY = 0, extraX = 0, t = 0;
  const movil = matchMedia('(max-width: 900px)').matches;
  let ratio = Math.min(devicePixelRatio * (movil ? 1 : 1.5), movil ? 2.5 : 2.4), lentos = 0, cuadros = 0;

  const mide = () => {
    const r = canvas.getBoundingClientRect();
    W = Math.round(canvas.clientWidth || r.width); H = Math.round(canvas.clientHeight || r.height);
    if (!W || !H) return;
    renderer.setPixelRatio(ratio);
    renderer.setSize(W, H, false);
    cam.aspect = W / H;
    const medio = Math.tan((cam.fov * Math.PI) / 360);
    cam.position.z = Math.max(2.4 / medio, 2.3 / (medio * cam.aspect));
    cam.updateProjectionMatrix();
  };
  const dibuja = () => {
    const alto = 2 * Math.tan((cam.fov * Math.PI) / 360) * cam.position.z;
    pose.position.set(P.x * alto * cam.aspect, P.y * alto, 0);
    pose.scale.setScalar(P.escala);
    pose.rotation.set(P.pitch + extraX, P.yaw + extraY + (quieto ? 0 : Math.sin(t * 0.45) * 0.07), 0);
    suelo.position.set(pose.position.x, pose.position.y - 2.04 * P.escala, 0);
    suelo.scale.set(5.4 * P.escala, 2.2 * P.escala, 1);
    renderer.render(escena, cam);
  };
  const cuadro = (now) => {
    vivo = 0;
    const dt = antes ? Math.min((now - antes) / 1000, 0.05) : 0.016; antes = now; t += dt;
    aplica(1 - Math.pow(0.0006, dt));
    if (!quieto) { gira.rotation.z -= vel * dt; bola.rotation.y += dt * 0.25; }
    dibuja();
    /* si el equipo no alcanza, se baja la nitidez una sola vez */
    if (cuadros < 60 && dt > 0) { cuadros++; if (dt > 0.03) lentos++; if (cuadros === 60 && lentos > 30) { ratio = Math.min(ratio, Math.max(1, devicePixelRatio)); mide(); } }
    if (visible && !quieto) pide();
  };
  const pide = () => { if (!vivo) vivo = requestAnimationFrame(cuadro); };

  new ResizeObserver(() => { mide(); if (W) dibuja(); }).observe(canvas);
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; antes = 0; if (visible) pide(); }, { rootMargin: '10%' }).observe(canvas);

  if (arrastra) {
    canvas.addEventListener('pointerdown', (e) => { arr = { x: e.clientX, y: e.clientY, ey: extraY, ex: extraX }; canvas.setPointerCapture(e.pointerId); });
    canvas.addEventListener('pointermove', (e) => {
      if (!arr) return;
      extraY = Math.max(-1.3, Math.min(1.3, arr.ey + (e.clientX - arr.x) / 180));
      extraX = Math.max(-0.45, Math.min(0.45, arr.ex + (e.clientY - arr.y) / 320));
      pide();
    });
    const suelta = () => (arr = null);
    canvas.addEventListener('pointerup', suelta); canvas.addEventListener('pointercancel', suelta);
  }
  mide();

  return {
    pintar(que, hex, acabado, ya = false) {
      if (que === 'rin') {
        pon(pintura, hex, acabado); pon(ceja(), hex, acabado);
        const rojo = /^#(c|d|e)[0-4][0-4]/i.test(hex);
        mordaza.color.set(rojo ? '#f2bd00' : '#c8141b');
      } else pon(esfera, hex, acabado);
      if (ya || quieto) aplica(1);
      pide();
    },
    modo(m) { modo = m; rueda.visible = m === 'rin'; bola.visible = m !== 'rin'; suelo.visible = true; extraX = extraY = 0; pide(); },
    pose(p) { Object.assign(P, p); if (quieto) dibuja(); else pide(); },
    velocidad(v) { vel = v; },
  };
}
