/* Núcleo: datos, WhatsApp, fotos, textos, encabezado, menú y scroll con inercia */
(() => {
  const d = document, root = d.documentElement, body = d.body;
  const $ = (s, c = d) => c.querySelector(s), $$ = (s, c = d) => [...c.querySelectorAll(s)];
  const RM = root.classList.contains('rm');
  const FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const ease = (t) => (t = clamp(t), t * t * (3 - 2 * t));

  /* ---- Datos editables ---- */
  const WA = '525510728481';
  const COLORES = [
    { id: 'piano', n: 'Negro piano', h: '#0b0c0f', a: '#d9dde2', osc: 1 },
    { id: 'blanco', n: 'Blanco perla', h: '#e4e5e3', a: '#eef0f2' },
    { id: 'acero', n: 'Gris acero', h: '#6f757d', a: '#aab1ba' },
    { id: 'arena', n: 'Arena', h: '#b7a27f', a: '#cbb692' },
    { id: 'naranja', n: 'Naranja', h: '#e8500f', a: '#ff6a24' },
    { id: 'amarillo', n: 'Amarillo', h: '#f2bd00', a: '#f2c500' },
    { id: 'lima', n: 'Verde lima', h: '#8fc41a', a: '#a5d62c' },
    { id: 'bosque', n: 'Verde bosque', h: '#143f2a', a: '#3f9a6c' },
    { id: 'azul', n: 'Azul', h: '#0f4fc4', a: '#4d8bff' },
    { id: 'morado', n: 'Morado', h: '#5a1f93', a: '#a066e0' },
    { id: 'rojo', n: 'Rojo', h: '#c20f16', a: '#f0353c' },
    { id: 'cobre', n: 'Cobre', h: '#a4552f', a: '#d98256' }
  ];
  const ACABADOS = [['brillo', 'Brillante'], ['satin', 'Satinado'], ['mate', 'Mate'], ['metal', 'Metalizado']];
  const ZONAS = [['Auto completo', 'auto completo'], ['Cofre y toldo', 'cofre y toldo'], ['Franjas', 'franjas']];
  const EXTRAS = [['PPF', 'PPF'], ['Cerámico', 'cerámico'], ['Detallado', 'detallado'], ['Rines', 'rines']];

  const waUrl = (t) => `https://wa.me/${WA}?text=${encodeURIComponent(t)}`;
  $$('[data-wa]').forEach((a) => (a.href = waUrl(a.dataset.wa)));
  const acento = (c) => { root.style.setProperty('--acento', c.a); root.style.setProperty('--capa', c.osc ? '#e8500f' : c.h); };

  /* ---- Fotos: precarga lejana, se muestran ya decodificadas ---- */
  const LQ = window.LQ || {};
  const carga = (f) => {
    if (f.dataset.ok) return; f.dataset.ok = 1;
    const n = f.dataset.img, i = new Image();
    i.alt = f.dataset.alt || ''; i.decoding = 'async'; i.sizes = f.dataset.sizes || '100vw';
    const w = { pulido: 2000, 'pulido-v': 900, visita: 1400 }[n] || 1200;
    i.srcset = `assets/img/${n}-sm.webp ${w / 2}w, assets/img/${n}.webp ${w}w`;
    i.src = `assets/img/${n}-sm.webp`;
    f.prepend(i);
    const ok = () => f.classList.add('on');
    i.decode().then(ok, () => (i.complete && i.naturalWidth ? ok() : i.addEventListener('load', ok)));
  };
  const ioF = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { carga(e.target); ioF.unobserve(e.target); } }), { rootMargin: '200% 0px' });
  $$('.ph[data-img]').forEach((f) => { if (LQ[f.dataset.img]) f.style.backgroundImage = `url(${LQ[f.dataset.img]})`; ioF.observe(f); });
  /* Con la página ya quieta se adelantan todas las demás */
  addEventListener('load', () => setTimeout(() => $$('.ph[data-img], .portal__foto[data-img]').forEach(carga), 2500));

  /* ---- Títulos por palabra ---- */
  $$('.split').forEach((el) => {
    const t = el.textContent.trim(); el.textContent = '';
    const voz = d.createElement('span'); voz.className = 'sr'; voz.textContent = t;
    const vis = d.createElement('span'); vis.setAttribute('aria-hidden', 'true');
    t.split(/\s+/).forEach((p, i) => {
      const w = d.createElement('span'); w.className = 'w'; const s = d.createElement('span');
      s.textContent = p; s.style.setProperty('--i', i); w.append(s); vis.append(w, ' ');
    });
    el.append(voz, vis);
  });
  const ioR = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('on'); ioR.unobserve(e.target); } }), { threshold: .1, rootMargin: '0px 0px -7% 0px' });
  $$('[data-rv], .split:not(#h-hero)').forEach((e) => ioR.observe(e));

  /* ---- Scroll con inercia: solo mouse, en escritorio ---- */
  const S = { on: FINE && !RM && innerWidth > 900, t: scrollY, y: scrollY, raf: 0 };
  const maxY = () => root.scrollHeight - innerHeight;
  const suelta = () => { cancelAnimationFrame(S.raf); S.raf = 0; };
  let ant = 0;
  const paso = (now) => {
    const dt = ant ? Math.min(now - ant, 60) : 16; ant = now;
    S.y = lerp(S.y, S.t, 1 - Math.pow(.885, dt / 16.7));
    if (Math.abs(S.t - S.y) < .6) { S.y = S.t; scrollTo(0, S.y); S.raf = 0; return; }
    scrollTo(0, S.y); S.raf = requestAnimationFrame(paso);
  };
  const hacia = (y) => { if (!S.raf) { S.y = scrollY; ant = 0; S.raf = requestAnimationFrame(paso); } S.t = clamp(y, 0, maxY()); };
  const vaA = (y) => {
    if (RM) scrollTo(0, y); else if (S.on) hacia(y); else scrollTo({ top: y, behavior: 'smooth' });
  };
  if (S.on) {
    addEventListener('wheel', (e) => {
      if (e.ctrlKey || e.shiftKey || e.defaultPrevented) return;
      e.preventDefault(); if (body.classList.contains('fijo')) return;
      const k = e.deltaMode === 1 ? 34 : e.deltaMode === 2 ? innerHeight : 1;
      hacia((S.raf ? S.t : scrollY) + e.deltaY * k);
    }, { passive: false });
    /* Teclado, barra de scroll o clic toman el control sin pelear con la inercia */
    addEventListener('keydown', (e) => { if (['ArrowDown', 'ArrowUp', 'PageDown', 'PageUp', 'Home', 'End', ' ', 'Tab'].includes(e.key)) suelta(); });
    addEventListener('pointerdown', suelta);
  }
  d.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]'); if (!a) return;
    const el = d.getElementById(a.getAttribute('href').slice(1)); if (!el) return;
    e.preventDefault(); menu(false);
    vaA(el.id === 'inicio' || el.id === 'contenido' ? 0 : el.getBoundingClientRect().top + scrollY);
    history.replaceState(null, '', '#' + el.id);
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
  });

  /* ---- Encabezado: se esconde al bajar, vuelve solo al subir ----
     Acumula el recorrido en un mismo sentido. Un rebote de pocos pixeles
     (inercia, redondeo, barra del navegador móvil) no alcanza a regresarlo. */
  const hdr = $('.hdr'); let uy = scrollY, acum = 0;
  const cabeza = () => {
    const y = clamp(scrollY, 0, maxY()), dy = y - uy; uy = y;
    if (dy) acum = Math.sign(dy) === Math.sign(acum) ? acum + dy : dy;
    hdr.classList.toggle('solido', y > innerHeight * .9);
    if (y < 60 || body.classList.contains('menu-on')) hdr.classList.remove('oculto');
    else if (acum > 10) hdr.classList.add('oculto');
    else if (acum < -48) hdr.classList.remove('oculto');
  };
  /* Con teclado nunca queda un foco escondido */
  addEventListener('keydown', (e) => { if (e.key === 'Tab') { hdr.classList.remove('oculto'); acum = 0; } }, true);

  /* ---- Menú móvil ---- */
  const bg = $('.burger'), mn = $('.menu');
  $$('.menu nav a').forEach((a, i) => a.style.setProperty('--i', i));
  function menu(on) {
    if (on === body.classList.contains('menu-on')) return;
    body.classList.toggle('menu-on', on); body.classList.toggle('fijo', on);
    bg.setAttribute('aria-expanded', on); bg.setAttribute('aria-label', on ? 'Cerrar menú' : 'Abrir menú');
    mn.inert = !on; $('main').inert = on; $('.pie').inert = on; $('.flota').inert = on;
    if (!on) bg.focus({ preventScroll: true });
  }
  bg.addEventListener('click', () => menu(!body.classList.contains('menu-on')));
  addEventListener('keydown', (e) => { if (e.key === 'Escape') menu(false); });
  matchMedia('(min-width: 901px)').addEventListener('change', (e) => e.matches && menu(false));

  /* ---- Un solo ciclo para todo lo que depende del scroll ---- */
  const subs = []; let pend = 0;
  const corre = () => { pend = 0; cabeza(); subs.forEach((f) => f(scrollY, innerHeight)); };
  const pide = () => { if (!pend) pend = requestAnimationFrame(corre); };
  addEventListener('scroll', pide, { passive: true }); addEventListener('resize', pide);
  const avance = (el) => { const r = el.getBoundingClientRect(); return clamp(-r.top / Math.max(1, r.height - innerHeight)); };

  /* Enlace activo y botón flotante */
  const links = $$('.nav a'), secs = links.map((a) => $(a.getAttribute('href'))), flota = $('.flota'), lab = $('.lab'), vis = $('.visita'), capas = $('.capas'), autos = $('.autos');
  subs.push((y, h) => {
    let k = -1; secs.forEach((s, i) => { if (s.getBoundingClientRect().top < h * .45) k = i; });
    links.forEach((a, i) => { a.classList.toggle('aqui', i === k); i === k ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'); });
    const tapa = (s) => { const r = s.getBoundingClientRect(); return r.top < h * .8 && r.bottom > h * .5; };
    flota.classList.toggle('on', y > h * 1.6 && !tapa(lab) && !tapa(vis) && !tapa(capas) && !(innerWidth <= 900 && tapa(autos)));
  });

  /* ---- Cursor contextual ---- */
  if (FINE && !RM) {
    const c = $('.cur'), ct = $('span', c); let x = 0, y = 0, cx = 0, cy = 0, r = 0;
    const sigue = () => { cx = lerp(cx, x, .22); cy = lerp(cy, y, .22); c.style.transform = `translate3d(${cx}px,${cy}px,0)`; r = Math.abs(cx - x) + Math.abs(cy - y) > .3 ? requestAnimationFrame(sigue) : 0; };
    addEventListener('pointermove', (e) => {
      x = e.clientX; y = e.clientY; const t = e.target.closest && e.target.closest('[data-cursor]');
      if (t && !c.classList.contains('on')) { cx = x; cy = y; }
      c.classList.toggle('on', !!t); if (t) ct.textContent = t.dataset.cursor;
      if (t && !r) r = requestAnimationFrame(sigue);
    }, { passive: true });
    root.addEventListener('pointerleave', () => c.classList.remove('on'));
  }

  window.AES = { $, $$, RM, FINE, clamp, lerp, ease, COLORES, ACABADOS, ZONAS, EXTRAS, waUrl, acento, subs, pide, avance, vaA, LQ, ioF };
})();
