(() => {
  const d = document, root = d.documentElement, body = d.body;
  const $ = (s, c = d) => c.querySelector(s), $$ = (s, c = d) => [...c.querySelectorAll(s)];
  const RM = root.classList.contains('rm');
  const FINE = matchMedia('(hover: hover) and (pointer: fine)').matches;
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const WA = 'https://wa.me/525510728481?text=';
  const HI = 'Hola, Álvarez Exotics Studio. ';

  /* Fotos: se piden mucho antes de verse y aparecen ya decodificadas */
  const lista = (i) => {
    const ok = () => i.classList.add('ok');
    /* se muestra al decodificar; si el navegador se demora, al poco de haber llegado */
    const tope = () => setTimeout(ok, 400);
    i.decode().then(ok, () => {});
    if (i.complete && i.naturalWidth) tope(); else i.addEventListener('load', tope, { once: true });
  };
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return; io.unobserve(e.target); e.target.loading = 'eager'; lista(e.target);
  }), { rootMargin: '150% 100%' });
  $$('.ph img').forEach((i) => (i.loading === 'lazy' ? io.observe(i) : lista(i)));

  /* Entradas al hacer scroll */
  const rv = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('on'); rv.unobserve(e.target); } }), { rootMargin: '0px 0px -6% 0px' });
  $$('[data-rv]').forEach((e) => rv.observe(e));

  /* Frase que se ilumina palabra por palabra */
  const frase = $('.palabras');
  const palabras = frase.textContent.trim().split(/\s+/).map((p) => { const s = d.createElement('span'); s.textContent = p; return s; });
  frase.textContent = ''; palabras.forEach((s) => frase.append(s, ' '));

  /* Carrusel del inicio: cada capítulo es un video */
  const hero = $('.hero'), slides = $$('.slide'), tabs = $$('.hero__tabs button'), pausa = $('.pausa');
  const videos = $$('.slide video');
  const VERT = matchMedia('(max-aspect-ratio: 4/5)').matches;
  const CHICO = VERT || innerWidth < 900;
  const ruta = (n) => `assets/video/${n}${CHICO ? '-m' : ''}.mp4`;
  const DUR = 8000; let n = 0, t = 0, ant = 0, parado = RM, fuera = false, foco = false;
  const carga = (v) => { if (!v.src) { v.preload = 'auto'; v.src = ruta(v.dataset.v); v.addEventListener('playing', () => v.classList.add('ok')); } };
  const toca = () => {
    const v = videos[n];
    if (parado || fuera || d.hidden || body.classList.contains('fijo')) { v.pause(); return; }
    if (v.paused && !v.ended) v.play().catch(() => {});
  };
  const va = (k) => {
    n = (k + slides.length) % slides.length; t = 0;
    slides.forEach((s, i) => { s.classList.toggle('on', i === n); s.inert = i !== n; });
    tabs.forEach((b, i) => { b.classList.toggle('on', i === n); b.setAttribute('aria-pressed', i === n); b.style.setProperty('--p', 0); });
    videos.forEach((v, i) => { if (i !== n) v.pause(); });
    if (!RM) { carga(videos[n]); if (videos[n].readyState) videos[n].currentTime = 0; toca(); }
  };
  const estado = () => { pausa.classList.toggle('parado', parado); pausa.setAttribute('aria-label', parado ? 'Reanudar video' : 'Pausar video'); toca(); };
  const tic = (now) => {
    const dt = ant ? Math.min(now - ant, 100) : 0; ant = now;
    const v = videos[n];
    if (!parado && !fuera && !foco && !d.hidden && !body.classList.contains('fijo')) {
      let p;
      if (v.classList.contains('ok') && v.duration) p = v.currentTime / v.duration;
      else { t += dt; p = t / DUR; }
      tabs[n].style.setProperty('--p', Math.min(1, p).toFixed(3));
      if (v.ended || p >= .995) va(n + 1);
      else if (p > .5) carga(videos[(n + 1) % videos.length]);
    }
    requestAnimationFrame(tic);
  };
  d.addEventListener('visibilitychange', () => toca());
  tabs.forEach((b, i) => b.addEventListener('click', () => va(i)));
  pausa.addEventListener('click', () => { parado = !parado; estado(); });
  hero.addEventListener('focusin', (e) => (foco = !!e.target.closest('.slide') && e.target.matches(':focus-visible')));
  hero.addEventListener('focusout', () => (foco = false));
  let x0 = null, y0 = 0;
  hero.addEventListener('pointerdown', (e) => { if (!e.target.closest('a,button')) { x0 = e.clientX; y0 = e.clientY; } });
  hero.addEventListener('pointerup', (e) => {
    if (x0 === null) return;
    const dx = e.clientX - x0;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(e.clientY - y0)) va(n + (dx < 0 ? 1 : -1));
    x0 = null;
  });
  hero.addEventListener('pointercancel', () => (x0 = null));
  if (FINE && !RM) hero.addEventListener('pointermove', (e) => {
    hero.style.setProperty('--px', ((e.clientX / innerWidth - .5) * -18).toFixed(1) + 'px');
    hero.style.setProperty('--py', ((e.clientY / innerHeight - .5) * -12).toFixed(1) + 'px');
  });
  new IntersectionObserver(([e]) => { fuera = !e.isIntersecting; toca(); }, { threshold: .25 }).observe(hero);
  estado(); va(0); requestAnimationFrame(tic);

  /* Scroll con inercia: solo con mouse en escritorio */
  const S = { on: FINE && !RM && innerWidth > 900, t: 0, y: 0, raf: 0 };
  const maxY = () => root.scrollHeight - innerHeight;
  const suelta = () => { cancelAnimationFrame(S.raf); S.raf = 0; };
  let prev = 0;
  const paso = (now) => {
    const dt = prev ? Math.min(now - prev, 60) : 16; prev = now;
    S.y += (S.t - S.y) * (1 - Math.pow(.87, dt / 16.7));
    if (Math.abs(S.t - S.y) < .6) { scrollTo(0, S.t); S.raf = 0; return; }
    scrollTo(0, S.y); S.raf = requestAnimationFrame(paso);
  };
  if (S.on) {
    addEventListener('wheel', (e) => {
      if (e.ctrlKey || e.shiftKey || e.defaultPrevented || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault(); if (body.classList.contains('fijo')) return;
      const k = e.deltaMode === 1 ? 34 : e.deltaMode === 2 ? innerHeight : 1;
      if (!S.raf) { S.y = S.t = scrollY; prev = 0; S.raf = requestAnimationFrame(paso); }
      S.t = clamp(S.t + e.deltaY * k, 0, maxY());
    }, { passive: false });
    addEventListener('keydown', suelta); addEventListener('pointerdown', suelta);
  }

  /* Menú */
  const abre = $('.hdr__menu'), menu = $('.menu'), velo = $('.velo');
  const ponMenu = (on, devolver = true) => {
    if (on === menu.classList.contains('on')) return;
    menu.classList.toggle('on', on); body.classList.toggle('fijo', on); velo.hidden = !on;
    menu.inert = !on; ['main', '.pie', '.hdr'].forEach((s) => ($(s).inert = on));
    abre.setAttribute('aria-expanded', on); toca();
    if (on) { suelta(); setTimeout(() => $('.menu__x').focus(), 60); } else if (devolver) abre.focus({ preventScroll: true });
  };
  abre.addEventListener('click', () => ponMenu(true));
  $('.menu__x').addEventListener('click', () => ponMenu(false));
  velo.addEventListener('click', () => ponMenu(false));
  addEventListener('keydown', (e) => e.key === 'Escape' && ponMenu(false));

  /* Anclas */
  d.addEventListener('click', (e) => {
    const a = e.target.closest('a[href^="#"]'); if (!a) return;
    const el = d.getElementById(a.getAttribute('href').slice(1)); if (!el) return;
    e.preventDefault(); ponMenu(false, false); suelta();
    const y = el.id === 'inicio' || el.id === 'contenido' ? 0 : el.getBoundingClientRect().top + scrollY;
    scrollTo({ top: y, behavior: RM ? 'auto' : 'smooth' });
    history.replaceState(null, '', '#' + el.id);
    if (!el.hasAttribute('tabindex')) el.setAttribute('tabindex', '-1');
    el.focus({ preventScroll: true });
  });

  /* Rin 3D: se carga poco antes de necesitarse */
  let modulo;
  const trae3d = () => (modulo ||= import('./rin3d.js').catch((e) => { root.classList.add('sin3d'); throw e; }));
  const cerca = (el, fn) => { const o = new IntersectionObserver(([e]) => { if (e.isIntersecting) { o.disconnect(); fn(); } }, { rootMargin: '180% 0px' }); o.observe(el); };

  /* La llanta del video se convierte en tu rin */
  const giro = $('.giro'), gVid = $('.giro__video'), gv = $('.giro__video video'), g3 = $('.giro__3d');
  const gT1 = $('.giro__t1'), gT2 = $('.giro__t2'), gCol = $('.giro__color'), gPuntos = $$('.giro__color i');
  const PASOS = [['Titanio', '#8b929b', 'Metalizado'], ['Bronce', '#8a6134', 'Satinado'], ['Azul', '#0f4fc4', 'Brillante'], ['Rojo', '#c20f16', 'Brillante'], ['Negro', '#0b0c0f', 'Mate']];
  let g = null, gPaso = -1, gp = 0;
  const lerp = (a, b, k) => a + (b - a) * k;
  const tramo = (p, a, b) => { const k = clamp((p - a) / (b - a)); return k * k * (3 - 2 * k); };
  const ponPaso = (i) => {
    if (i === gPaso) return; gPaso = i;
    const [nombre, hex, acab] = PASOS[i];
    $('#g-color').textContent = nombre; $('#g-acab').textContent = acab;
    giro.style.setProperty('--tinte', hex);
    gPuntos.forEach((e, k) => e.classList.toggle('on', k === i));
    g?.pintar('rin', hex, acab);
  };
  const mueveGiro = () => {
    const r = giro.getBoundingClientRect();
    if (!RM && (r.bottom < -100 || r.top > innerHeight + 100)) return;
    const p = gp = RM ? .7 : clamp(-r.top / Math.max(1, r.height - innerHeight));
    /* la cámara entra en la llanta: se calcula dónde quedó el centro del rin dentro del video */
    const z = tramo(p, 0, .34), W = gVid.clientWidth, H = gVid.clientHeight;
    const vw = gv.videoWidth || (CHICO ? 800 : 1920), vh = gv.videoHeight || (CHICO ? 800 : 1018);
    const e = Math.max(W / vw, H / vh);
    /* la cámara del video va y viene: el centro de la llanta se mueve con ella */
    const ida = gv.duration ? 1 - Math.abs(gv.currentTime / (gv.duration / 2) - 1) : 0;
    const wx = .654 - .057 * ida, cx = CHICO ? (wx * 1920 - 710) / 1018 : wx, cy = .54;
    const px = (W - vw * e) / 2 + cx * vw * e, py = (H - vh * e) / 2 + cy * vh * e;
    gv.style.transformOrigin = `${px}px ${py}px`;
    gv.style.transform = `translate(${((W / 2 - px) * z).toFixed(1)}px,${((H / 2 - py) * z).toFixed(1)}px) scale(${(1 + z * .55).toFixed(3)})`;
    const cambio = tramo(p, .3, .4);
    gVid.style.opacity = 1 - cambio; g3.style.opacity = root.classList.contains('sin3d') ? 0 : cambio;
    gT1.style.opacity = 1 - tramo(p, .12, .24);
    gT2.style.opacity = tramo(p, .42, .48) * (1 - tramo(p, .56, .62));
    const c = tramo(p, .58, .66); gCol.style.opacity = c; gCol.style.visibility = c > 0 ? 'visible' : 'hidden';
    giro.style.setProperty('--luz', tramo(p, .34, .6).toFixed(3));
    const k = tramo(p, .34, .6);
    g?.pose({ yaw: lerp(.82, .36, k), pitch: lerp(0, .06, k), escala: lerp(Math.min(1.25, 1.25 * innerHeight / innerWidth * 1.6), innerWidth < 900 ? .98 : .82, k), y: lerp(0, .02, k) });
    g?.velocidad(lerp(5.5, .45, tramo(p, .32, .62)));
    ponPaso(RM ? 0 : Math.min(PASOS.length - 1, Math.floor(clamp((p - .6) / .36) * PASOS.length)));
  };
  cerca(giro, () => {
    gv.src = ruta('giro'); gv.poster = `assets/video/giro${CHICO ? '-m' : ''}.jpg`;
    if (!RM) new IntersectionObserver(([e]) => (e.isIntersecting ? gv.play().catch(() => {}) : gv.pause())).observe(giro);
    gv.addEventListener('loadedmetadata', mueveGiro); gv.addEventListener('timeupdate', () => { if (gp < .42) mueveGiro(); });
    trae3d().then((m) => {
      g = m.crear(g3, { quieto: RM });
      const [, hex, acab] = PASOS[Math.max(0, gPaso)]; g.pintar('rin', hex, acab, true);
      mueveGiro();
    });
  });
  addEventListener('scroll', mueveGiro, { passive: true }); addEventListener('resize', mueveGiro); mueveGiro();

  const hdr = $('.hdr'), ven = $('.ventana'), marco = $('.ventana__marco'), cita = $('.ventana blockquote');
  let uy = scrollY, acum = 0, pend = 0;
  const corre = () => {
    pend = 0;
    const h = innerHeight, y = clamp(scrollY, 0, maxY()), dy = y - uy; uy = y;
    /* se esconde al bajar; solo vuelve tras subir de verdad */
    if (dy) acum = Math.sign(dy) === Math.sign(acum) ? acum + dy : dy;
    if (y < 60) hdr.classList.remove('oculto'); else if (acum > 10) hdr.classList.add('oculto'); else if (acum < -48) hdr.classList.remove('oculto');
    hdr.classList.toggle('solido', y > hero.offsetHeight - 90);
    if (!RM) {
      const r = frase.getBoundingClientRect(), p = clamp((h * .88 - r.top) / (h * .5));
      palabras.forEach((s, i) => s.classList.toggle('on', i < p * palabras.length));
      const v = ven.getBoundingClientRect(), q = clamp(-v.top / Math.max(1, v.height - h)), k = clamp(q / .55);
      marco.style.setProperty('--k', (k * k * (3 - 2 * k)).toFixed(4));
      const o = clamp((q - .5) / .2);
      cita.style.setProperty('--o', o.toFixed(3)); cita.style.setProperty('--ty', ((1 - o) * 40).toFixed(1) + 'px');
    }
  };
  const pide = () => { if (!pend) pend = requestAnimationFrame(corre); };
  addEventListener('scroll', pide, { passive: true }); addEventListener('resize', pide); corre();
  addEventListener('keydown', (e) => { if (e.key === 'Tab') { hdr.classList.remove('oculto'); acum = 0; } }, true);

  /* Riel de autos */
  const riel = $('.riel'), barra = $('.riel__barra i'), flechas = $$('.riel__ctl button');
  const mide = () => {
    const max = riel.scrollWidth - riel.clientWidth, vista = riel.clientWidth / riel.scrollWidth;
    barra.style.width = vista * 100 + '%';
    barra.style.transform = `translateX(${max > 0 ? (riel.scrollLeft / max) * (1 / vista - 1) * 100 : 0}%)`;
    flechas[0].disabled = riel.scrollLeft < 8; flechas[1].disabled = riel.scrollLeft > max - 8;
  };
  flechas.forEach((b) => b.addEventListener('click', () => riel.scrollBy({ left: b.dataset.dir * ($('.auto').offsetWidth + 16), behavior: RM ? 'auto' : 'smooth' })));
  riel.addEventListener('scroll', mide, { passive: true }); addEventListener('resize', mide); mide();

  /* Compra, venta y consigna */
  const vender = $('#vender');
  vender.addEventListener('submit', (e) => {
    e.preventDefault();
    const campo = vender.elements.auto, auto = campo.value.trim(), err = $('.error', vender);
    if (!auto) { err.textContent = 'Escribe la marca, el modelo y el año.'; campo.setAttribute('aria-invalid', 'true'); campo.focus(); return; }
    err.textContent = ''; campo.removeAttribute('aria-invalid');
    open(WA + encodeURIComponent(`${HI}${vender.elements.que.value}: ${auto}.`), '_blank', 'noopener');
  });

  /* Cotizador */
  const cot = $('#cot'), msg = $('#msg'), enviar = $('#enviar'), taller = $('.taller');
  const une = (a) => (a.length < 2 ? a[0] || '' : a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1]);
  const val = (n) => $(`input[name="${n}"]:checked`, cot);
  let vista = null;
  const elige = () => {
    const modo = val('modo').value, c = val(modo === 'rin' ? 'rinc' : 'color'), a = val(modo === 'rin' ? 'rina' : 'acab').value;
    cot.dataset.modo = modo;
    taller.style.setProperty('--tinte', c.dataset.hex);
    taller.dataset.acab = a;
    $('.taller__nombre strong').textContent = c.value; $('.taller__nombre span').textContent = a;
    vista?.pintar(modo, c.dataset.hex, a);
  };
  const arma = () => {
    const serv = $$('input[name="serv"]:checked', cot).map((i) => i.value);
    const auto = $('input[name="auto"]', cot).value.trim();
    $('#colorN').textContent = val('color').value; $('#rinN').textContent = val('rinc').value;
    let m = HI + (serv.length ? `Quiero cotizar: ${une(serv.map((s) => (s === 'PPF' ? s : s.toLowerCase())))}.` : 'Quiero cotizar un servicio.');
    if (serv.includes('Wrap')) m += `\nWrap: ${val('color').value.toLowerCase()}, ${val('acab').value.toLowerCase()}.`;
    if (serv.includes('Rines')) m += `\nRines: ${val('rinc').value.toLowerCase()}, ${val('rina').value.toLowerCase()}.`;
    if (auto) m += `\nMi auto: ${auto}.`;
    msg.textContent = m; enviar.href = WA + encodeURIComponent(m);
  };
  cot.addEventListener('input', (e) => {
    const nom = e.target.name;
    /* elegir un color marca su servicio */
    const serv = nom === 'rinc' || nom === 'rina' ? 'Rines' : nom === 'color' || nom === 'acab' ? 'Wrap' : null;
    if (serv) $(`input[name="serv"][value="${serv}"]`, cot).checked = true;
    if (nom === 'modo') vista?.modo(val('modo').value);
    elige(); arma();
  });
  cot.addEventListener('submit', (e) => e.preventDefault()); elige(); arma();
  cerca(taller, () => trae3d().then((m) => {
    vista = m.crear($('.taller__3d'), { arrastra: true, quieto: RM });
    vista.pintar('rin', val('rinc').dataset.hex, val('rina').value, true);
    vista.pintar('wrap', val('color').dataset.hex, val('acab').value, true);
    vista.modo(val('modo').value); vista.pose(innerWidth < 900 ? { yaw: .4, escala: .88, y: -.035 } : { yaw: .45, escala: 1 });
  }));
})();
