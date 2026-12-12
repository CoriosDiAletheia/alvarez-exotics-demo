/* Escenas: hero, capas, Wrap Lab, portal, autos, tarjeta y pie */
(() => {
  const { $, $$, RM, FINE, clamp, lerp, ease, COLORES, ACABADOS, ZONAS, EXTRAS, waUrl, acento, subs, pide, avance, vaA, LQ, ioF } = window.AES;
  const d = document, root = d.documentElement, TOUCH = !FINE;
  const alto = () => innerWidth / innerHeight < .8;
  const colorDe = (id) => COLORES.find((c) => c.id === id);
  const espera = (ms) => new Promise((r) => setTimeout(r, ms));
  const nuevo = (cv) => new window.Studio(cv, { hq: FINE && innerWidth > 900, scale: FINE ? .8 : .62, maxScale: FINE ? 1 : .8, maxPx: FINE ? 1700000 : 620000, fps: FINE ? 60 : 32 });

  let colorHero = COLORES[0], lS = null, lVis = false, hVis = true;
  const boton = (c) => `<button type="button" class="hexc${c.osc ? ' osc' : ''}" style="--c:${c.h}" data-c="${c.id}" aria-pressed="false" aria-label="${c.n}" title="${c.n}"></button>`;
  const marca = (sel, id) => $$(sel + ' .hexc').forEach((b) => b.setAttribute('aria-pressed', b.dataset.c === id));

  /* Arrastre horizontal con inercia. Un toque sin mover cuenta como "tocar" */
  function arrastre(cv, st, { toca, mueve }) {
    let x0 = 0, y0 = 0, px = 0, m = 0, on = false;
    cv.addEventListener('pointerdown', (e) => { if (e.button) return; on = true; x0 = px = e.clientX; y0 = e.clientY; m = 0; st.v = 0; try { cv.setPointerCapture(e.pointerId); } catch (x) {} });
    cv.addEventListener('pointermove', (e) => {
      if (!on) return; const dx = e.clientX - px; px = e.clientX; m = Math.max(m, Math.hypot(e.clientX - x0, e.clientY - y0));
      if (m > 6) { const g = -dx / cv.clientWidth * (TOUCH ? 3.2 : 3.6); st.yaw += g; st.v = g; mueve && mueve(); }
    });
    cv.addEventListener('pointerup', (e) => { if (on && m <= 6 && toca) toca(e); on = false; });
    cv.addEventListener('pointercancel', () => (on = false));
    return () => on;
  }

  /* ============ HERO ============ */
  const hero = $('.hero'), hcv = $('.hero__gl'), hS = nuevo(hcv), hst = { yaw: 0, v: 0, mx: 0, my: 0, cx: 0, cy: 0, p: 0, pp: 0, t: 0 };
  /* De un 3/4 bajo a mirar el cofre desde arriba, con el panal reflejado */
  function vistaHero(v, p) {
    const e = ease(p / .8), a = innerWidth / innerHeight, al = alto();
    if (al) Object.assign(v, { dist: lerp(7.4, 4.7, e), focal: lerp(1.56, 1.36, e), sx: lerp(.03, .02, e), sy: lerp(.25, .12, e), ty: lerp(.5, .55, e), tz: lerp(0, .7, e) });
    else Object.assign(v, { dist: lerp(6.1, 3.7, e), focal: 2.45 * Math.min(1, a / 1.5), sx: lerp(Math.min(.74, a * .40), 0, e), sy: lerp(.05, .1, e), ty: lerp(.56, .58, e), tz: lerp(0, .85, e) });
    v.yaw = lerp(al ? .62 : .60, .36, e) + hst.yaw + hst.cx * .16 * (1 - e * .5) + (RM ? 0 : Math.sin(hst.t * .22) * .035);
    v.pitch = lerp(al ? .115 : .085, .40, e) + hst.cy * .035;
  }
  hS.onFrame = (dt) => {
    hst.t += dt;
    if (!hArr()) { hst.yaw += hst.v; hst.v *= Math.pow(.02, dt); if (Math.abs(hst.v) < .00004) hst.v = 0; }
    hst.cx = lerp(hst.cx, hst.mx, 1 - Math.pow(.02, dt)); hst.cy = lerp(hst.cy, hst.my, 1 - Math.pow(.02, dt));
    hst.pp = lerp(hst.pp, hst.p, 1 - Math.pow(.0004, dt));
    if (hst.enc) { hS.on = Math.min(1, hS.on + dt / 1.9); if (hS.on >= 1) hst.enc = 0; }
    vistaHero(hS.view, hst.pp);
    hS.exp = 1 - ease((hst.pp - .84) / .16) * .97;
  };
  const pintaHero = (c, hit, at) => {
    colorHero = c; marca('.js-hexes', c.id); acento(c);
    hS.setPaint(c.h, 'brillo', { glow: c.a, hit, at, now: RM }); if (RM) hS.draw();
    est.color = c; pintaTxt(); pintaLab(true);
  };
  /* Dónde tocaste, proyectado sobre el auto */
  function punto(e) {
    const r = hcv.getBoundingClientRect(), v = hS.view, [ro, ta] = hS.cam();
    const ux = (2 * (e.clientX - r.left) - r.width) / r.height - v.sx, uy = (r.height - 2 * (e.clientY - r.top)) / r.height - v.sy;
    const n = (a) => { const l = Math.hypot(...a); return a.map((q) => q / l); }, x = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    const f = n(ta.map((q, i) => q - ro[i])), s = n(x(f, [0, 1, 0])), u = x(s, f), rd = f.map((q, i) => q * v.focal + s[i] * ux + u[i] * uy);
    const t = rd[1] < -.02 ? (.6 - ro[1]) / rd[1] : 6 / Math.hypot(...rd);
    return [clamp(ro[0] + rd[0] * t, -1, 1), .6, clamp(ro[2] + rd[2] * t, -2.3, 2.3)];
  }
  const CH = ['piano', 'naranja', 'amarillo', 'bosque', 'azul', 'morado'].map(colorDe);
  $('.js-hexes').innerHTML = CH.map(boton).join('');
  $('.js-hexes').addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if (b) pintaHero(colorDe(b.dataset.c)); });
  const hArr = arrastre(hcv, hst, {
    toca: (e) => { const i = CH.findIndex((c) => c.id === colorHero.id), h = punto(e); pintaHero(CH[(i + 1) % CH.length], h, [h[0], h[2]]); },
    mueve: () => { if (RM) { vistaHero(hS.view, 0); hS.draw(); } }
  });
  if (FINE && !RM) hero.addEventListener('pointermove', (e) => { hst.mx = e.clientX / innerWidth * 2 - 1; hst.my = e.clientY / innerHeight * 2 - 1; }, { passive: true });
  marca('.js-hexes', 'piano');
  hS.setPaint(COLORES[0].h, 'brillo', { now: true });

  /* ============ WRAP LAB (estado y mensaje) ============ */
  const lcv = $('.lab__gl'), lv = $('.lab__vista'), est = { color: colorDe('naranja'), fin: 'satin', zona: 0, extra: new Set(), auto: '' };
  const lst = { yaw: .72, v: 0, meta: null, t: 0 };
  $('.js-colores').innerHTML = COLORES.map(boton).join('');
  const ops = (sel, tipo, name, arr, val, txt) => { $(sel).innerHTML = arr.map((o, i) => `<label class="op"><input type="${tipo}" name="${name}" value="${val(o, i)}"><span>${txt(o)}</span></label>`).join(''); };
  ops('.js-acabado', 'radio', 'fin', ACABADOS, (o) => o[0], (o) => o[1]);
  ops('.js-zona', 'radio', 'zona', ZONAS, (o, i) => i, (o) => o[0]);
  ops('.js-extra', 'checkbox', 'extra', EXTRAS, (o) => o[1], (o) => o[0]);
  $(`[name=fin][value=${est.fin}]`).checked = true; $('[name=zona][value="0"]').checked = true;

  const junta = (a) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1]);
  const finTxt = () => ACABADOS.find((a) => a[0] === est.fin)[1].toLowerCase();
  function mensaje() {
    const l = ['Hola, Álvarez Exotics Studio. Armé esto en su Wrap Lab:', ''];
    if (est.auto) l.push(`Auto: ${est.auto}`);
    l.push(`Color: ${est.color.n}`, `Acabado: ${finTxt()}`, `Cobertura: ${ZONAS[est.zona][1]}`);
    if (est.extra.size) l.push(`También me interesa: ${junta(EXTRAS.filter((e) => est.extra.has(e[1])).map((e) => e[1]))}`);
    l.push('', '¿Me lo cotizan?'); return l.join('\n');
  }
  function pintaTxt() {
    const m = mensaje(); $('.js-msg').textContent = m; $('.js-enviar').href = waUrl(m);
    $('.lab__nombre').textContent = `${est.color.n}, ${finTxt()}`; marca('.js-colores', est.color.id);
  }
  function vistaLab() {
    const v = lS.view, a = lcv.clientWidth / Math.max(1, lcv.clientHeight);
    Object.assign(v, { dist: 6, focal: 2.5 * Math.min(1, a / 1.28), sx: 0, sy: .02, ty: .56, tz: 0, pitch: .2 });
    v.yaw = lst.yaw + (RM ? 0 : Math.sin(lst.t * .25) * .03);
  }
  function pintaLab(now) {
    if (!lS) return; now = now || RM;
    lS.setPaint(est.color.h, est.fin, { glow: est.color.a, zone: est.zona, now, hit: [Math.sin(lst.yaw) * .9, .5, Math.cos(lst.yaw) * 2.1] });
    if (now && lS.ok) { vistaLab(); lS.draw(); }
  }
  const cambio = () => { acento(est.color); pintaTxt(); pintaLab(); };
  $('.js-colores').addEventListener('click', (e) => { const b = e.target.closest('[data-c]'); if (b) { est.color = colorDe(b.dataset.c); cambio(); } });
  const lf = $('.lab__form');
  lf.addEventListener('change', (e) => {
    const t = e.target;
    if (t.name === 'fin') { est.fin = t.value; cambio(); } else if (t.name === 'zona') { est.zona = +t.value; cambio(); }
    else if (t.name === 'extra') { t.checked ? est.extra.add(t.value) : est.extra.delete(t.value); pintaTxt(); }
  });
  $('#lab-auto').addEventListener('input', (e) => { est.auto = e.target.value.trim(); pintaTxt(); });
  lf.addEventListener('submit', (e) => e.preventDefault());
  const gira = (s) => { lst.v = 0; lst.meta = (lst.meta === null ? lst.yaw : lst.meta) + s * .75; if (RM && lS) { lst.yaw = lst.meta; lst.meta = null; vistaLab(); lS.draw(); } };
  $('.js-izq').addEventListener('click', () => gira(-1)); $('.js-der').addEventListener('click', () => gira(1));
  const lArr = arrastre(lcv, lst, { mueve: () => { lst.meta = null; if (RM && lS) { vistaLab(); lS.draw(); } } });
  pintaTxt();

  /* ============ ENTRADA ============ */
  const telon = $('.telon'), intro = root.classList.contains('intro');
  const entra = () => { root.classList.add('lista'); $('#h-hero').classList.add('on'); };
  const visHero = () => { if (RM || !root.classList.contains('lista')) return; hVis && !d.hidden ? hS.start() : hS.stop(); };
  const visLab = () => { if (RM || !lS) return; lVis && !d.hidden ? lS.start() : lS.stop(); };
  const hListo = hS.ready().then((ok) => { if (ok) { vistaHero(hS.view, 0); if (RM) { hS.draw(); hcv.classList.add('is-on'); } } return ok; });
  if (RM) entra();
  else (async () => {
    if (intro) {
      d.body.classList.add('fijo');
      const t = espera(1150), listo = await Promise.race([hListo, espera(1900).then(() => false)]); await t;
      if (listo) { hS.on = 0; hst.enc = 1; hS.draw(); hcv.style.transition = 'none'; hcv.classList.add('is-on'); hS.start(); }
      telon.classList.add('fuera'); d.body.classList.remove('fijo'); setTimeout(() => telon.remove(), 950);
      await espera(listo ? 420 : 100);
    }
    entra(); visHero();
    if (await hListo) { if (!hcv.classList.contains('is-on')) { hS.draw(); hcv.classList.add('is-on'); } visHero(); setTimeout(() => (hcv.style.transition = ''), 200); }
  })();
  new IntersectionObserver(([e]) => { hVis = e.isIntersecting; visHero(); }).observe(hero);

  new IntersectionObserver(([e], o) => {
    if (!e.isIntersecting) return; o.disconnect();
    lS = nuevo(lcv); window.__lab = { lS, lst, vistaLab };
    lS.onFrame = (dt) => {
      lst.t += dt;
      if (lst.meta !== null) { lst.yaw = lerp(lst.yaw, lst.meta, 1 - Math.pow(.004, dt)); if (Math.abs(lst.meta - lst.yaw) < .002) lst.meta = null; }
      else if (!lArr()) { lst.yaw += lst.v; lst.v *= Math.pow(.02, dt); if (Math.abs(lst.v) < .00004) lst.v = 0; }
      vistaLab();
    };
    lS.ready().then((ok) => { if (!ok) return; pintaLab(true); lcv.classList.add('is-on'); visLab(); });
  }, { rootMargin: '120% 0px' }).observe(lv);
  new IntersectionObserver(([e]) => { lVis = e.isIntersecting; visLab(); }).observe(lv);
  d.addEventListener('visibilitychange', () => { visHero(); visLab(); });
  let rz; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => {
    if (hS.ok) { hS.size(); vistaHero(hS.view, hst.pp); hS.draw(); }
    if (lS && lS.ok) { lS.size(); vistaLab(); lS.draw(); }
  }, 120); });
  window.__hero = { hS, hst, vistaHero };

  const htxt = $('.hero__txt'), hcol = $('.hero__col'), hfr = $('.hero__frase'), velo = $('.hero__velo');
  if (!RM) subs.push(() => {
    const p = hst.p = avance(hero), f = 1 - ease(p / .2);
    [htxt, hcol].forEach((x) => { x.style.opacity = p > 0 ? f : ''; x.style.transition = p > 0 ? 'none' : ''; x.style.transform = p > 0 ? `translateY(${-p * 170}px)` : ''; x.style.visibility = f < .02 ? 'hidden' : ''; });
    velo.style.opacity = 1 - ease(p / .3) * .75;
    hfr.style.opacity = ease((p - .34) / .16) * (1 - ease((p - .84) / .12)); hfr.style.transform = `translateY(${(1 - ease((p - .34) / .3)) * 40}px)`;
  });

  /* ============ CAPAS ============ */
  const cap = $('.capas'), placas = $$('.placa'), pasos = $$('.paso'), cnav = $$('.capas__nav button'), giro = $('.pila__giro');
  const A0 = .10, A1 = .92; let cAct = -2; // tramo del scroll en que se recorren los servicios
  if (!RM) {
    subs.push((y, h) => {
      const r = cap.getBoundingClientRect(); if (cAct > -2 && (r.top > h * 1.2 || r.bottom < -50)) return;
      const p = avance(cap), q = clamp((p - A0) / (A1 - A0), 0, .9999) * 4, n = Math.floor(q);
      const ab = ease((h * .55 - r.top) / (h * .9)) * (1 - ease((p - .95) / .05) * .55);
      const g = .19 * giro.offsetHeight * ab + 12;
      placas.forEach((pl, i) => {
        const k = i - 1, act = k < 0 ? 0 : clamp(1.15 - Math.abs(q - .5 - k));
        pl.style.setProperty('--z', ((i - 2) * g + (k > n ? g * .55 * ab : 0)).toFixed(1) + 'px');
        pl.style.setProperty('--o', (k < 0 ? .9 : lerp(1, .34 + .66 * ease(act), ab)).toFixed(3));
      });
      giro.style.setProperty('--g', (p * 2 - 1).toFixed(3));
      if (n !== cAct) { cAct = n; placas.forEach((pl, i) => pl.classList.toggle('on', i - 1 === n)); pasos.forEach((x, i) => { x.classList.toggle('on', i === n); x.inert = i !== n; }); cnav.forEach((b, i) => b.setAttribute('aria-current', i === n)); }
    });
    cnav.forEach((b) => b.addEventListener('click', () => {
      const i = +b.dataset.ir, t = cap.getBoundingClientRect().top + scrollY;
      vaA(t + (cap.offsetHeight - innerHeight) * (A0 + (A1 - A0) * (i + .5) / 4));
    }));
  }

  /* ============ PORTAL ============ */
  const por = $('.portal'), phx = $('.portal__hex'), pft = $('.portal__foto'), pli = $('.portal__linea'), pts = $$('.portal__t span');
  pft.dataset.img = alto() ? 'pulido-v' : 'pulido'; pft.dataset.sizes = '100vw';
  pft.style.backgroundImage = `url(${LQ[pft.dataset.img]})`; ioF.observe(pft);
  if (!RM) subs.push((y, h) => {
    const r = por.getBoundingClientRect(); if (r.top > h || r.bottom < 0) return;
    const p = avance(por), ent = clamp((h - r.top) / h), w = innerWidth;
    const r0 = Math.min(w * .40, h * .34) * ease(ent * 1.15), R = (h * .5 + w * .30) * 1.06;
    const e = ease(p / .58), rr = lerp(r0, R, e);
    phx.style.setProperty('--r', e >= 1 ? '150vmax' : rr.toFixed(1) + 'px'); pli.style.setProperty('--rl', (rr + 13).toFixed(1) + 'px'); pli.style.setProperty('--lo', (ent * (1 - ease((p - .30) / .25))).toFixed(3));
    pft.style.setProperty('--s', lerp(1.22, 1, e).toFixed(4));
    pts[0].style.setProperty('--a', ease((p - .46) / .10)); pts[1].style.setProperty('--a', ease((p - .60) / .12));
  });

  /* ============ BUSCO / VENDO / CONSIGNA ============ */
  const tf = $('.trato'), tA = $('#tr-auto'), tD = $('#tr-det'), tE = $('#tr-err');
  const MODO = {
    busco: ['¿Qué auto buscas?', 'Color, versión, presupuesto', (a) => `Estoy buscando un auto: ${a}.`],
    vendo: ['¿Qué auto quieres vender?', 'Kilometraje, estado, equipo', (a) => `Quiero vender mi auto: ${a}.`],
    consigno: ['¿Qué auto quieres dejar a consigna?', 'Kilometraje, estado, equipo', (a) => `Quiero dejar mi auto a consigna: ${a}.`]
  };
  const modo = () => tf.querySelector('[name=modo]:checked').value;
  tf.addEventListener('change', (e) => { if (e.target.name !== 'modo') return; const m = MODO[modo()]; $('.js-tr-l').textContent = m[0]; tD.placeholder = m[1]; });
  tA.addEventListener('input', () => { if (tA.value.trim()) { tE.textContent = ''; tA.removeAttribute('aria-invalid'); } });
  tf.addEventListener('submit', (e) => {
    e.preventDefault(); const a = tA.value.trim().replace(/\.+$/, '');
    if (a.length < 2) { tE.textContent = 'Escribe al menos la marca y el modelo.'; tA.setAttribute('aria-invalid', 'true'); tA.focus(); return; }
    const x = tD.value.trim(), m = `Hola, Álvarez Exotics Studio. ${MODO[modo()][2](a)}${x ? `\nDetalles: ${x}` : ''}`;
    window.open(waUrl(m), '_blank', 'noopener');
  });

  /* ============ PANAL DIBUJADO (tarjeta y pie) ============ */
  function panal(cv, R, alfa, caida) {
    const w = cv.clientWidth, h = cv.clientHeight, k = Math.min(devicePixelRatio || 1, 2), c = cv.getContext('2d'); if (!w) return;
    cv.width = w * k; cv.height = h * k; c.scale(k, k); c.lineWidth = 1.2; c.strokeStyle = '#fff'; c.shadowColor = 'rgba(220,235,255,.9)'; c.shadowBlur = 7;
    const dx = R * 1.732, dy = R * 1.5;
    for (let j = -1; j * dy < h + R; j++) for (let i = -1; i * dx < w + dx; i++) {
      const x = i * dx + (j & 1 ? dx / 2 : 0), y = j * dy; c.globalAlpha = clamp(alfa * caida(x / w, y / h)); if (c.globalAlpha < .004) continue;
      c.beginPath(); for (let a = 0; a < 6; a++) c.lineTo(x + R * .95 * Math.sin(a * 1.0472), y + R * .95 * Math.cos(a * 1.0472)); c.closePath(); c.stroke();
    }
  }
  const pan = () => { panal($('.tarj__hex'), 30, .85, () => 1); panal($('.pie__hex'), innerWidth < 700 ? 46 : 78, .3, (x, y) => Math.pow(clamp(1 - y * 1.5), 1.6) * (.25 + .75 * clamp(x))); };
  let pt, pw = 0; const pideP = () => { clearTimeout(pt); pt = setTimeout(() => { if (innerWidth !== pw) { pw = innerWidth; pan(); } }, 160); };
  new IntersectionObserver((es, o) => { if (es.some((e) => e.isIntersecting)) { o.disconnect(); pideP(); addEventListener('resize', pideP); } }, { rootMargin: '150% 0px' }).observe($('.fiel'));

  const tj = $('.tarj__c');
  const luz = (x, y) => { tj.style.setProperty('--mx', x * 100 + '%'); tj.style.setProperty('--my', y * 100 + '%'); tj.style.setProperty('--ry', (x - .5) * 30 + 'deg'); tj.style.setProperty('--rx', (.5 - y) * 22 + 'deg'); };
  if (!RM) {
    tj.addEventListener('pointermove', (e) => { const r = tj.parentElement.getBoundingClientRect(); luz(clamp((e.clientX - r.left) / r.width), clamp((e.clientY - r.top) / (r.width / 1.586))); });
    tj.addEventListener('pointerleave', () => luz(.68, .22));
    if (TOUCH) subs.push((y, h) => { const r = tj.getBoundingClientRect(); if (r.bottom > 0 && r.top < h) { const q = clamp(1 - (r.top + r.height / 2) / h); luz(.15 + q * .75, .2 + q * .45); } });
  }
  pide();
})();
