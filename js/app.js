/* Las manos de Quel · efectos de scroll (GSAP + ScrollTrigger + Lenis) y visor de obras */
(() => {
  const $ = (s, c = document) => c.querySelector(s);
  const $$ = (s, c = document) => [...c.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
  if (!location.hash) scrollTo(0, 0);

  /* ---------- cabecera ---------- */
  const cab = $('#cab');
  const marcarCab = () => { cab.classList.toggle('solida', scrollY > 40); document.body.classList.toggle('paso-portada', scrollY > innerHeight * .9); };
  addEventListener('scroll', marcarCab, { passive: true }); marcarCab();

  /* ---------- apariciones y cintas de carrocero ---------- */
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (!e.isIntersecting) return;
    const el = e.target;
    if (el.classList.contains('cinta')) setTimeout(() => el.classList.add('despegada'), 450);
    else el.classList.add('visto');
    io.unobserve(el);
  }), { rootMargin: '0px 0px -12% 0px', threshold: .15 });
  $$('.rev, .cinta').forEach((el) => io.observe(el));

  /* ---------- rejilla tipo mosaico que se lee de izquierda a derecha ---------- */
  const rejilla = $('.rejilla');
  function mosaico() {
    $$('.obra', rejilla).forEach((o) => { if (o.hidden) return; o.style.gridRowEnd = 'auto'; const h = o.getBoundingClientRect().height; o.style.gridRowEnd = 'span ' + Math.ceil(h / 4); });
  }
  mosaico(); addEventListener('resize', mosaico);
  document.fonts && document.fonts.ready.then(mosaico);
  $$('.obra img', rejilla).forEach((im) => im.complete || im.addEventListener('load', mosaico, { once: true }));

  /* ---------- filtros de obras ---------- */
  const botones = $$('.filtros button');
  botones.forEach((b) => b.addEventListener('click', () => {
    botones.forEach((x) => x.setAttribute('aria-pressed', x === b ? 'true' : 'false'));
    const f = b.dataset.f;
    $$('.obra').forEach((o) => { o.hidden = f !== 'todas' && o.dataset.cat !== f; if (!o.hidden) o.classList.add('visto'); });
    mosaico();
    window.ScrollTrigger && ScrollTrigger.refresh();
  }));

  /* ---------- visor ---------- */
  const visor = $('#visor'), vImg = $('#visor-img'), vT = $('#visor-t'), vS = $('#visor-s'), vTiras = $('#visor-tiras');
  let actual = null, idx = 0, volverA = null, lenis = null;
  const src = (f, w) => `media/o/${f.n}-${w}.webp`;
  function pintar() {
    const f = actual.f[idx];
    const grande = f.a.filter((w) => w <= 1600).pop() || f.a[f.a.length - 1];
    vImg.src = src(f, grande); vImg.srcset = f.a.map((w) => `${src(f, w)} ${w}w`).join(', '); vImg.sizes = '92vw';
    vImg.width = f.w; vImg.height = f.h; vImg.alt = `${actual.t}, foto ${idx + 1} de ${actual.f.length}`;
    $$('button', vTiras).forEach((b, i) => b.setAttribute('aria-current', i === idx ? 'true' : 'false'));
    $$('.visor__fl', visor).forEach((b) => (b.hidden = actual.f.length < 2));
  }
  function abrir(i, desde) {
    actual = window.OBRAS[i]; idx = 0; volverA = desde;
    vT.textContent = actual.t; vS.textContent = actual.s + (actual.nota ? ' — ' + actual.nota : '');
    vTiras.innerHTML = actual.f.length > 1 ? actual.f.map((f, k) => `<button type="button" aria-label="Foto ${k + 1}"><img src="${src(f, f.a[0])}" alt="" loading="lazy"></button>`).join('') : '';
    $$('button', vTiras).forEach((b, k) => b.addEventListener('click', () => { idx = k; pintar(); }));
    pintar(); visor.hidden = false; visor.classList.add('abierto'); document.documentElement.style.overflow = 'hidden';
    lenis && lenis.stop(); $('.visor__cerrar', visor).focus();
  }
  function cerrar() { visor.classList.remove('abierto'); visor.hidden = true; document.documentElement.style.overflow = ''; lenis && lenis.start(); volverA && volverA.focus(); }
  const mover = (d) => { if (!actual || actual.f.length < 2) return; idx = (idx + d + actual.f.length) % actual.f.length; pintar(); };
  $$('.obra').forEach((o) => o.addEventListener('click', () => abrir(+o.dataset.i, o)));
  $('.visor__cerrar', visor).addEventListener('click', cerrar);
  $('.visor__fl--a', visor).addEventListener('click', () => mover(-1));
  $('.visor__fl--b', visor).addEventListener('click', () => mover(1));
  visor.addEventListener('click', (e) => { if (e.target === visor || e.target.classList.contains('visor__escena')) cerrar(); });
  addEventListener('keydown', (e) => { if (!visor.classList.contains('abierto')) return; if (e.key === 'Escape') cerrar(); if (e.key === 'ArrowLeft') mover(-1); if (e.key === 'ArrowRight') mover(1); });
  let x0 = null;
  vImg.addEventListener('pointerdown', (e) => (x0 = e.clientX));
  vImg.addEventListener('pointerup', (e) => { if (x0 !== null && Math.abs(e.clientX - x0) > 40) mover(e.clientX < x0 ? 1 : -1); x0 = null; });

  if (reduce) { $$('.rev').forEach((el) => el.classList.add('visto')); return; }

  /* ---------- scroll con GSAP ---------- */
  addEventListener('load', () => {
    if (!window.gsap || !window.ScrollTrigger) return;
    gsap.registerPlugin(ScrollTrigger);
    if (window.Lenis) {
      lenis = new Lenis({ lerp: .1, smoothWheel: true });
      lenis.on('scroll', ScrollTrigger.update);
      gsap.ticker.add((t) => lenis.raf(t * 1000)); gsap.ticker.lagSmoothing(0);
      $$('a[href^="#"]').forEach((a) => a.addEventListener('click', (e) => { const d = $(a.getAttribute('href')); if (d) { e.preventDefault(); lenis.scrollTo(d, { offset: 0, duration: 1.4 }); } }));
    }
    const mm = gsap.matchMedia();

    /* 1 · portada: el angelito sale volando y deja un trazo de pintura turquesa */
    const portada = $('.portada'), svg = $('.portada__trazo'), trazos = $$('.trazo', svg), guia = trazos[0];
    const putto = $('.portada__putto'), puntaX = .80, puntaY = .07; // dónde está el rodillo dentro de la imagen
    // el trazo se dibuja en píxeles de la portada para que empiece siempre dentro de la pantalla
    const RUTA_A = [[.87, .25], [.76, .34, .69, .23, .6, .34], [.47, .5, .36, .62, .25, .55], [.12, .48, .04, .62, -.08, .78]];
    const RUTA_M = [[.9, .4], [.78, .46, .74, .36, .6, .44], [.46, .52, .36, .62, .26, .58], [.14, .54, .04, .66, -.1, .8]];
    let largo = 0, RUTA = RUTA_A;
    function trazar() {
      const W = portada.offsetWidth, H = portada.offsetHeight, k = Math.max(.55, Math.min(W, H) / 900);
      RUTA = W < 641 || W < H ? RUTA_M : RUTA_A;
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
      trazos.forEach((t) => {
        const dy = +t.dataset.dy * k, P = (x, y) => `${(x * W).toFixed(1)} ${(y * H + dy).toFixed(1)}`;
        t.setAttribute('d', `M${P(...RUTA[0])} ` + RUTA.slice(1).map((c) => `C${P(c[0], c[1])} ${P(c[2], c[3])} ${P(c[4], c[5])}`).join(' '));
        t.setAttribute('stroke-width', (+t.dataset.w * k).toFixed(1));
        const l = t.getTotalLength(); t.style.strokeDasharray = l; t.dataset.l = l;
      });
      largo = guia.getTotalLength();
    }
    trazar();
    function colocarPutto(p) {
      const pt = guia.getPointAtLength(largo * p);
      const caja = { left: 0, top: 0 }, w = putto.offsetWidth, h = putto.offsetHeight;
      const giro = -18 * p;
      putto.style.transform = `translate(${pt.x - caja.left - w * puntaX}px, ${pt.y - caja.top - h * puntaY}px) rotate(${giro}deg)`;
      trazos.forEach((t) => { t.style.strokeDashoffset = t.dataset.l * (1 - p); t.style.visibility = p > .004 ? 'visible' : 'hidden'; });
    }
    putto.style.left = '0'; putto.style.top = '0'; putto.style.right = 'auto';
    colocarPutto(0);
    gsap.set('.portada__quel', { xPercent: -50, x: 0 }); // centrada en %, para que siga en su sitio al girar el móvil
    const tlP = gsap.timeline({ defaults: { ease: 'none' } });
    tlP.to('.portada__titulo .l1', { xPercent: -14, opacity: .15 }, 0)
      .to('.portada__titulo .l2', { xPercent: 14, opacity: .15 }, 0)
      .to('.portada__quel', { yPercent: -6, scale: 1.05 }, 0)
      .to('.portada__cielo', { yPercent: 8, scale: 1.06 }, 0)
      .to('.portada__pie', { opacity: 0, y: 30 }, 0);
    const stPortada = ScrollTrigger.create({
      trigger: portada, start: 'top top', end: '+=85%', pin: true, scrub: .6, animation: tlP,
      onUpdate: (s) => colocarPutto(Math.min(1, s.progress * 1.05)),
    });
    // al girar el móvil o cambiar la ventana: se espera a que la portada tenga ya su medida nueva
    ScrollTrigger.addEventListener('refresh', () => { trazar(); colocarPutto(Math.min(1, stPortada.progress * 1.05)); });

    /* chorreones: las gotas se alargan al bajar */
    $$('.chorreo').forEach((c) => {
      const gotas = $$('.gota', c);
      gsap.fromTo(gotas, { scaleY: .12 }, { scaleY: 1, ease: 'none', stagger: { each: .02, from: 'random' }, scrollTrigger: { trigger: c, start: 'top 95%', end: 'top 15%', scrub: .8 } });
    });

    /* 2 · las manos se buscan y, al tocarse, salpica la pintura */
    mm.add({ ancho: '(min-width: 641px)', movil: '(max-width: 640px)' }, (ctx) => {
      const lejos = ctx.conditions.ancho ? 60 : 75;
      const tl = gsap.timeline({ defaults: { ease: 'none' } });
      tl.fromTo('.manos__mano--izq', { xPercent: -lejos, rotate: -4 }, { xPercent: 0, rotate: 0, duration: 1 }, 0)
        .fromTo('.manos__mano--der', { xPercent: lejos, rotate: 4 }, { xPercent: 0, rotate: 0, duration: 1 }, 0)
        .fromTo('.manos__texto', { y: 40, opacity: 0 }, { y: 0, opacity: 1, duration: .35 }, 0)
        .fromTo('.manos__chispa', { scale: 0, rotate: -30, opacity: 0 }, { scale: 1, rotate: 0, opacity: 1, duration: .22, ease: 'back.out(2.2)' }, .92)
        .fromTo('.manos__pie', { y: 30, opacity: 0 }, { y: 0, opacity: 1, duration: .2 }, 1.02)
        .to({}, { duration: .25 });
      ScrollTrigger.create({ trigger: '.manos', start: 'top top', end: '+=160%', pin: true, scrub: .7, animation: tl });
    });

    /* 3 · el rodillo pinta la pared de arriba abajo */
    mm.add({ ancho: '(min-width: 981px)', movil: '(max-width: 980px)' }, (ctx) => {
      const pared = $('.rodillo__pared'), herr = $('.rodillo__herr'), pintado = $('.rodillo__pintado');
      const o = { p: 0 };
      const pinta = () => {
        // el rodillo baja de lado a lado; la pintura avanza con un borde irregular y más honda donde pasa el rodillo
        const W = pared.offsetWidth, h = pared.offsetHeight, G = window.RODILLO, p = o.p;
        const front = p * (h + 60) - 30, rx = .5 + .3 * Math.sin(p * Math.PI * 5);
        const ancho = W * .46 / (G.c1 - G.c0);
        const pts = [];
        for (let i = 0; i <= 30; i++) {
          const xf = i / 30, yy = front + 7 * Math.sin(xf * 13 + p * 24) + 34 * Math.exp(-(((xf - rx) / .2) ** 2));
          pts.push(`${(xf * 100).toFixed(2)}% ${Math.max(0, Math.min(h, yy)).toFixed(1)}px`);
        }
        pintado.style.clipPath = p >= .999 ? 'none' : `polygon(0 0, 100% 0, ${pts.reverse().join(', ')})`;
        herr.style.width = ancho.toFixed(1) + 'px';
        const yRod = front + 34 - herr.offsetHeight * G.y;
        herr.style.transform = `translate(${(rx * W - (G.c0 + G.c1) / 2 * ancho).toFixed(1)}px, ${yRod.toFixed(1)}px) rotate(${(Math.cos(p * Math.PI * 5) * 3).toFixed(2)}deg)`;
        herr.style.opacity = p > .97 || p < .01 ? 0 : 1;
      };
      pinta();
      const tw = gsap.to(o, { p: 1, ease: 'none', onUpdate: pinta });
      if (ctx.conditions.ancho) ScrollTrigger.create({ trigger: '.rodillo', start: 'top top', end: '+=130%', pin: true, scrub: .6, animation: tw });
      else ScrollTrigger.create({ trigger: pared, start: 'top 75%', end: 'bottom 45%', scrub: .6, animation: tw });
    });

    /* marquesina de oficios que avanza con el scroll */
    gsap.fromTo('.marquesina__pista', { xPercent: 0 }, { xPercent: -50, ease: 'none', scrollTrigger: { trigger: '.marquesina', start: 'top bottom', end: 'bottom top', scrub: .5 } });

    /* 4 · paseo horizontal por la galería del museo */
    mm.add('(min-width: 981px)', () => {
      const pista = $('.museo__pista');
      const dist = () => pista.scrollWidth - innerWidth;
      const tl = gsap.timeline({ defaults: { ease: 'none' } });
      tl.to(pista, { x: () => -dist() }, 0).to('.museo__fondo', { xPercent: -6, scale: 1.08 }, 0);
      ScrollTrigger.create({ trigger: '.museo', start: 'top top', end: () => '+=' + dist(), pin: true, scrub: .6, animation: tl, invalidateOnRefresh: true });
      $$('.cuadro__putto').forEach((p, i) => gsap.to(p, { y: -16, rotate: i % 2 ? 4 : -4, duration: 2.6 + i * .4, yoyo: true, repeat: -1, ease: 'sine.inOut' }));
    });

    /* 5 · los rollos de papel se desenrollan */
    $$('.rollo').forEach((r, i) => {
      const tira = $('.rollo__tira', r), cil = $('.rollo__cilindro', r), o = { p: 0 };
      const pinta = () => { tira.style.clipPath = `inset(0 0 ${(100 - o.p * 100).toFixed(2)}% 0)`; cil.style.transform = `translateY(calc(-50% + ${(o.p * tira.offsetHeight).toFixed(1)}px))`; };
      pinta();
      gsap.to(o, { p: 1, ease: 'none', onUpdate: pinta, scrollTrigger: { trigger: r, start: `top ${88 - i * 4}%`, end: `top ${18 - i * 4}%`, scrub: .7 } });
    });
    gsap.fromTo('.papel__putto', { x: 80, y: -30, rotate: 8 }, { x: -60, y: 80, rotate: -6, ease: 'none', scrollTrigger: { trigger: '.papel', start: 'top bottom', end: 'bottom top', scrub: 1 } });

    /* 6 · la llana pasa el microcemento de bruto a bello */
    mm.add({ ancho: '(min-width: 981px)', movil: '(max-width: 980px)' }, (ctx) => {
      const sec = $('.micro'), despues = $('.micro__despues'), llana = $('.micro__llana'), o = { p: 0 };
      const pinta = () => {
        despues.style.clipPath = `inset(0 ${(100 - o.p * 100).toFixed(2)}% 0 0)`;
        llana.style.left = (o.p * 100).toFixed(2) + '%';
        llana.style.transform = `translate(-50%, calc(-50% + ${(Math.sin(o.p * 26) * 18).toFixed(1)}px)) rotate(${(-4 + Math.sin(o.p * 22) * 3).toFixed(2)}deg)`;
        llana.style.opacity = o.p < .01 || o.p > .99 ? 0 : 1;
      };
      pinta();
      const tw = gsap.to(o, { p: 1, ease: 'none', onUpdate: pinta });
      if (ctx.conditions.ancho) ScrollTrigger.create({ trigger: sec, start: 'top top', end: '+=120%', pin: true, scrub: .6, animation: tw });
      else ScrollTrigger.create({ trigger: sec, start: 'top 60%', end: 'bottom 70%', scrub: .6, animation: tw });
    });
    gsap.fromTo('.micro__quel', { yPercent: 18 }, { yPercent: 0, ease: 'none', scrollTrigger: { trigger: '.micro', start: 'top bottom', end: 'top top', scrub: .6 } });

    /* 8 · Quel sube a su pedestal */
    gsap.fromTo('.quel__figura', { yPercent: 12, opacity: 0 }, { yPercent: 0, opacity: 1, ease: 'power2.out', scrollTrigger: { trigger: '.quel', start: 'top 70%', end: 'top 20%', scrub: .8 } });
    gsap.fromTo('.quel__pieza .cartela', { rotate: 9, y: 50, opacity: 0 }, { rotate: 1.5, y: 0, opacity: 1, ease: 'power2.out', scrollTrigger: { trigger: '.quel', start: 'top 55%', end: 'top 10%', scrub: .8 } });

    /* 9 · proceso: Quel protegida entra desde abajo */
    gsap.fromTo('.proceso__quel', { y: 80, rotate: -6 }, { y: -20, rotate: 2, ease: 'none', scrollTrigger: { trigger: '.proceso', start: 'top bottom', end: 'bottom top', scrub: 1 } });

    /* 10 · contacto: el cielo de la tarde y Quel que se aleja */
    gsap.fromTo('.contacto__cielo', { yPercent: -8 }, { yPercent: 4, ease: 'none', scrollTrigger: { trigger: '.contacto', start: 'top bottom', end: 'bottom bottom', scrub: true } });
    gsap.fromTo('.contacto__quel', { yPercent: 25, scale: 1.1 }, { yPercent: 0, scale: 1, ease: 'none', scrollTrigger: { trigger: '.contacto', start: 'top bottom', end: 'top 10%', scrub: .8 } });

    ScrollTrigger.refresh();
  });
})();
