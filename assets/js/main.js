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

  /* Carrusel del inicio */
  const hero = $('.hero'), slides = $$('.slide'), tabs = $$('.hero__tabs button'), pausa = $('.pausa');
  const DUR = 7000; let n = 0, t = 0, ant = 0, parado = RM, fuera = false, foco = false;
  const va = (k) => {
    n = (k + slides.length) % slides.length; t = 0;
    slides.forEach((s, i) => { s.classList.toggle('on', i === n); s.inert = i !== n; });
    tabs.forEach((b, i) => { b.classList.toggle('on', i === n); b.setAttribute('aria-pressed', i === n); b.style.setProperty('--p', i === n && parado ? 1 : 0); });
  };
  const estado = () => { pausa.classList.toggle('parado', parado); pausa.setAttribute('aria-label', parado ? 'Reanudar carrusel' : 'Pausar carrusel'); };
  const tic = (now) => {
    const dt = ant ? Math.min(now - ant, 100) : 0; ant = now;
    if (!parado && !fuera && !foco && !d.hidden && !body.classList.contains('fijo')) {
      t += dt; if (t >= DUR) va(n + 1); tabs[n].style.setProperty('--p', t / DUR);
    }
    requestAnimationFrame(tic);
  };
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
  new IntersectionObserver(([e]) => (fuera = !e.isIntersecting), { threshold: .25 }).observe(hero);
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
    abre.setAttribute('aria-expanded', on);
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

  /* Encabezado y escenas ligadas al scroll */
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
  const cot = $('#cot'), msg = $('#msg'), enviar = $('#enviar'), num = $('.num');
  const une = (a) => (a.length < 2 ? a[0] || '' : a.slice(0, -1).join(', ') + ' y ' + a[a.length - 1]);
  const arma = () => {
    const serv = $$('input[name="serv"]:checked', cot).map((i) => i.value), wrap = serv.includes('Wrap');
    const color = $('input[name="color"]:checked', cot).value, acab = $('input[name="acab"]:checked', cot).value;
    const auto = $('input[name="auto"]', cot).value.trim();
    cot.classList.toggle('sin-wrap', !wrap); num.textContent = wrap ? 3 : 2; $('#colorN').textContent = color;
    let m = HI + (serv.length ? `Quiero cotizar: ${une(serv.map((s) => (s === 'PPF' ? s : s.toLowerCase())))}.` : 'Quiero cotizar un servicio.');
    if (wrap) m += `\nWrap: ${color.toLowerCase()}, ${acab.toLowerCase()}.`;
    if (auto) m += `\nMi auto: ${auto}.`;
    msg.textContent = m; enviar.href = WA + encodeURIComponent(m);
  };
  cot.addEventListener('input', arma); cot.addEventListener('submit', (e) => e.preventDefault()); arma();
})();
