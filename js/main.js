/* =========================================================
   Rapolu Ramu — Portfolio Interactions
   ========================================================= */
(function () {
  'use strict';

  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = (sel, ctx = document) => ctx.querySelector(sel);
  const $$ = (sel, ctx = document) => Array.from(ctx.querySelectorAll(sel));

  /* ---------- Scroll progress, header state, active nav ---------- */
  const header = $('#siteHeader');
  const scrollBar = $('#scrollBar');
  const toTop = $('#toTop');
  const sections = $$('main section[id]');
  const navLinks = $$('.nav-link');
  let ticking = false;
  let orbFloat = null;
  let parallaxBlobs = [];

  function onScroll() {
    const y = window.scrollY || window.pageYOffset || 0;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docHeight > 0 ? Math.min(Math.max(y / docHeight, 0), 1) : 0;

    if (scrollBar) scrollBar.style.width = (progress * 100).toFixed(2) + '%';
    if (header) header.classList.toggle('scrolled', y > 24);
    if (toTop) toTop.classList.toggle('show', y > 640);
    updateParallax(y);

    const probe = y + window.innerHeight * 0.32;
    let currentId = sections.length ? sections[0].id : '';
    for (const sec of sections) {
      if (sec.offsetTop <= probe) currentId = sec.id;
    }
    navLinks.forEach((link) => {
      const isActive = link.getAttribute('href') === '#' + currentId;
      link.classList.toggle('active', isActive);
      if (isActive) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
    });

    ticking = false;
  }

  function requestScroll() {
    if (!ticking) {
      ticking = true;
      window.requestAnimationFrame(onScroll);
    }
  }

  window.addEventListener('scroll', requestScroll, { passive: true });
  window.addEventListener('resize', requestScroll);
  onScroll();

  /* ---------- Mobile navigation ---------- */
  const navToggle = $('#navToggle');
  const navPanel = $('#navLinks');

  function closeMenu() {
    if (!navToggle || !navPanel) return;
    navToggle.classList.remove('open');
    navPanel.classList.remove('open');
    if (header) header.classList.remove('menu-open');
    navToggle.setAttribute('aria-expanded', 'false');
    navToggle.setAttribute('aria-label', 'Open menu');
  }

  if (navToggle && navPanel) {
    navToggle.addEventListener('click', () => {
      const isOpen = navPanel.classList.toggle('open');
      navToggle.classList.toggle('open', isOpen);
      if (header) header.classList.toggle('menu-open', isOpen);
      navToggle.setAttribute('aria-expanded', String(isOpen));
      navToggle.setAttribute('aria-label', isOpen ? 'Close menu' : 'Open menu');
    });

    navPanel.addEventListener('click', (e) => {
      if (e.target.closest('a')) closeMenu();
    });

    document.addEventListener('click', (e) => {
      if (!navPanel.classList.contains('open')) return;
      if (!e.target.closest('.nav')) closeMenu();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeMenu();
    });

    window.addEventListener('resize', () => {
      if (window.innerWidth > 980) closeMenu();
    });
  }

  /* ---------- Staggered reveal groups ---------- */
  $$('[data-stagger]').forEach((parent) => {
    const step = parseInt(parent.getAttribute('data-stagger'), 10) || 60;
    $$(':scope > .reveal', parent).forEach((el, i) => {
      el.style.setProperty('--reveal-delay', (i * step) + 'ms');
    });
  });

  /* ---------- Reveal on scroll + counters ---------- */
  function animateCounter(el) {
    if (el.dataset.counted) return;
    el.dataset.counted = '1';

    const target = parseFloat(el.getAttribute('data-count'));
    const decimals = parseInt(el.getAttribute('data-decimals'), 10) || 0;
    if (isNaN(target)) return;

    if (prefersReducedMotion) {
      el.textContent = target.toFixed(decimals);
      return;
    }

    const duration = 1500;
    const start = performance.now();
    const easeOut = (t) => 1 - Math.pow(1 - t, 3);

    function tick(now) {
      const p = Math.min((now - start) / duration, 1);
      el.textContent = (target * easeOut(p)).toFixed(decimals);
      if (p < 1) requestAnimationFrame(tick);
      else el.textContent = target.toFixed(decimals);
    }
    requestAnimationFrame(tick);
  }

  const revealEls = $$('.reveal');
  if ('IntersectionObserver' in window && !prefersReducedMotion) {
    const revealObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in');
        $$('[data-count]', entry.target).forEach(animateCounter);
        revealObserver.unobserve(entry.target);
      });
    }, { threshold: 0.1, rootMargin: '0px 0px -6% 0px' });

    revealEls.forEach((el) => revealObserver.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('in'));
    $$('[data-count]').forEach(animateCounter);
  }

  /* ---------- Skill cards: pointer spotlight ---------- */
  $$('.skill-card').forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      card.style.setProperty('--mx', (((e.clientX - rect.left) / rect.width) * 100).toFixed(1) + '%');
      card.style.setProperty('--my', (((e.clientY - rect.top) / rect.height) * 100).toFixed(1) + '%');
    });
  });

  /* ---------- Typing role rotator ---------- */
  const roleEl = $('#roleRotate');
  const roles = ['AI/ML Engineer', 'Python Developer', 'Generative AI Builder', 'FastAPI + React Developer'];

  if (roleEl && !prefersReducedMotion) {
    let roleIndex = 0;
    let charIndex = roles[0].length;
    let deleting = false;
    const hold = 1900;

    function typeLoop() {
      const word = roles[roleIndex];
      if (!deleting) {
        charIndex++;
        roleEl.textContent = word.slice(0, charIndex);
        if (charIndex >= word.length) {
          deleting = true;
          setTimeout(typeLoop, hold);
          return;
        }
        setTimeout(typeLoop, 55 + Math.random() * 45);
      } else {
        charIndex--;
        roleEl.textContent = word.slice(0, charIndex);
        if (charIndex <= 0) {
          deleting = false;
          roleIndex = (roleIndex + 1) % roles.length;
          setTimeout(typeLoop, 320);
          return;
        }
        setTimeout(typeLoop, 26 + Math.random() * 20);
      }
    }
    setTimeout(typeLoop, 2200);
  }
  /* ---------- Hero particle constellation ---------- */
  const canvas = $('#heroCanvas');
  const hero = $('#home');

  if (canvas && hero && canvas.getContext) {
    const ctx = canvas.getContext('2d');
    const palette = [
      { r: 139, g: 123, b: 255 },
      { r: 34, g: 211, b: 238 },
      { r: 240, g: 171, b: 252 }
    ];
    let width = 0;
    let height = 0;
    let particles = [];
    let rafId = null;
    let heroVisible = true;

    function buildParticles() {
      const count = Math.max(24, Math.min(70, Math.round((width * height) / 20000)));
      particles = Array.from({ length: count }, () => ({
        x: Math.random() * width,
        y: Math.random() * height,
        vx: (Math.random() - 0.5) * 0.28,
        vy: (Math.random() - 0.5) * 0.28,
        r: 0.8 + Math.random() * 1.6,
        c: palette[Math.floor(Math.random() * palette.length)],
        a: 0.32 + Math.random() * 0.42
      }));
    }

    function sizeCanvas() {
      const rect = hero.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.max(1, Math.floor(width * dpr));
      canvas.height = Math.max(1, Math.floor(height * dpr));
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      buildParticles();
    }

    function draw() {
      ctx.clearRect(0, 0, width, height);
      const linkDist = Math.min(150, Math.max(100, width / 9));

      for (let i = 0; i < particles.length; i++) {
        const p = particles[i];
        for (let j = i + 1; j < particles.length; j++) {
          const q = particles[j];
          const dx = p.x - q.x;
          const dy = p.y - q.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < linkDist * linkDist) {
            const alpha = (1 - Math.sqrt(d2) / linkDist) * 0.22;
            ctx.strokeStyle = 'rgba(139, 123, 255, ' + alpha.toFixed(3) + ')';
            ctx.lineWidth = 0.7;
            ctx.beginPath();
            ctx.moveTo(p.x, p.y);
            ctx.lineTo(q.x, q.y);
            ctx.stroke();
          }
        }
      }

      for (const p of particles) {
        ctx.beginPath();
        ctx.fillStyle = 'rgba(' + p.c.r + ',' + p.c.g + ',' + p.c.b + ',' + p.a + ')';
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    function step() {
      for (const p of particles) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < -12) p.x = width + 12;
        else if (p.x > width + 12) p.x = -12;
        if (p.y < -12) p.y = height + 12;
        else if (p.y > height + 12) p.y = -12;
      }
      draw();
      rafId = requestAnimationFrame(step);
    }

    function startLoop() {
      if (rafId === null && heroVisible && !document.hidden) rafId = requestAnimationFrame(step);
    }
    function stopLoop() {
      if (rafId !== null) {
        cancelAnimationFrame(rafId);
        rafId = null;
      }
    }

    sizeCanvas();

    if (prefersReducedMotion) {
      draw();
    } else {
      startLoop();

      let resizeTimer = null;
      window.addEventListener('resize', () => {
        clearTimeout(resizeTimer);
        resizeTimer = setTimeout(() => {
          stopLoop();
          sizeCanvas();
          startLoop();
        }, 150);
      });

      if ('IntersectionObserver' in window) {
        new IntersectionObserver((entries) => {
          heroVisible = entries[0].isIntersecting;
          if (heroVisible) startLoop();
          else stopLoop();
        }, { threshold: 0 }).observe(hero);
      }

      document.addEventListener('visibilitychange', () => {
        if (document.hidden) stopLoop();
        else startLoop();
      });
    }
  }

  /* ---------- Copy email + toast ---------- */
  const toast = $('#toast');
  const toastMsg = $('#toastMsg');
  let toastTimer = null;

  function showToast(message) {
    if (!toast) return;
    if (toastMsg) toastMsg.textContent = message;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toast.classList.remove('show'), 2600);
  }

  function legacyCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch (err) {
      ok = false;
    }
    document.body.removeChild(ta);
    return ok;
  }

  const copyBtn = $('#copyEmail');
  if (copyBtn) {
    copyBtn.addEventListener('click', async () => {
      const email = copyBtn.getAttribute('data-email') || '';
      let ok = false;
      try {
        if (navigator.clipboard && window.isSecureContext) {
          await navigator.clipboard.writeText(email);
          ok = true;
        }
      } catch (err) {
        ok = false;
      }
      if (!ok) ok = legacyCopy(email);

      copyBtn.classList.add('copied');
      setTimeout(() => copyBtn.classList.remove('copied'), 2000);
      showToast(ok ? 'Email copied — ramsunny2004@gmail.com' : 'Email: ramsunny2004@gmail.com');
    });
  }

  /* ---------- Contact form: validate, then open mail client ---------- */
  const form = $('#contactForm');
  if (form) {
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
    const fields = {
      name: $('#cf-name'),
      email: $('#cf-email'),
      subject: $('#cf-subject'),
      message: $('#cf-message')
    };
    const errorText = {
      name: 'Please tell me your name.',
      email: 'Please enter a valid email address.',
      subject: 'Please add a short subject.',
      message: 'Please write a short message.'
    };

    function validateField(key) {
      const input = fields[key];
      if (!input) return true;

      const value = input.value.trim();
      let ok = value.length > 0;
      if (ok && key === 'email') ok = emailPattern.test(value);

      const wrap = input.closest('.field');
      const errorEl = form.querySelector('[data-error-for="' + input.id + '"]');
      if (wrap) wrap.classList.toggle('invalid', !ok);
      if (errorEl) errorEl.textContent = ok ? '' : errorText[key];
      input.setAttribute('aria-invalid', String(!ok));
      return ok;
    }

    Object.keys(fields).forEach((key) => {
      const input = fields[key];
      if (!input) return;
      input.addEventListener('blur', () => validateField(key));
      input.addEventListener('input', () => {
        const wrap = input.closest('.field');
        if (wrap && wrap.classList.contains('invalid')) validateField(key);
      });
    });

    form.addEventListener('submit', (e) => {
      e.preventDefault();
      let allValid = true;
      let firstInvalid = null;

      Object.keys(fields).forEach((key) => {
        const ok = validateField(key);
        if (!ok) {
          allValid = false;
          if (!firstInvalid) firstInvalid = fields[key];
        }
      });

      if (!allValid) {
        if (firstInvalid) firstInvalid.focus();
        return;
      }

      const name = fields.name.value.trim();
      const email = fields.email.value.trim();
      const subject = encodeURIComponent(fields.subject.value.trim());
      const body = encodeURIComponent(fields.message.value.trim() + '\n\n— ' + name + '\n' + email);

      showToast('Opening your email app…');
      window.location.href = 'mailto:ramsunny2004@gmail.com?subject=' + subject + '&body=' + body;

      form.reset();
      Object.keys(fields).forEach((key) => {
        const input = fields[key];
        if (!input) return;
        const wrap = input.closest('.field');
        if (wrap) wrap.classList.remove('invalid');
        input.removeAttribute('aria-invalid');
      });
    });
  }

  /* ---------- Back to top + footer year ---------- */
  if (toTop) {
    toTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    });
  }

  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ---------- Preloader ---------- */
  const preloader = $('#preloader');
  if (preloader) {
    let hidden = false;
    const hidePreloader = () => {
      if (hidden) return;
      hidden = true;
      preloader.classList.add('done');
      setTimeout(() => {
        if (preloader.parentNode) preloader.parentNode.removeChild(preloader);
      }, 900);
    };
    const minShow = 700;
    const t0 = performance.now();
    const scheduleHide = () => {
      const wait = Math.max(0, minShow - (performance.now() - t0));
      setTimeout(hidePreloader, wait);
    };
    if (document.readyState === 'complete') scheduleHide();
    else window.addEventListener('load', scheduleHide);
    setTimeout(hidePreloader, 3000);
  }

  /* ---------- Scroll parallax (hero orb + ambient blobs) ---------- */
  orbFloat = $('#orbFloat');
  parallaxBlobs = $$('.bg-decor .blob');

  function updateParallax(y) {
    if (prefersReducedMotion) return;
    if (orbFloat) {
      const v = Math.min(y, window.innerHeight * 1.25);
      orbFloat.style.transform = 'translate3d(0,' + (v * 0.085).toFixed(1) + 'px,0)';
    }
    const yy = Math.min(y, 2400);
    for (let i = 0; i < parallaxBlobs.length; i++) {
      const f = i === 0 ? 0.05 : (i === 1 ? -0.035 : -0.025);
      parallaxBlobs[i].style.transform = 'translate3d(0,' + (yy * f).toFixed(1) + 'px,0)';
    }
  }

  /* ---------- Custom cursor (fine pointers only) ---------- */
  const canFineHover = window.matchMedia('(hover: hover) and (pointer: fine)').matches;
  const cursorDot = $('#cursorDot');
  const cursorRing = $('#cursorRing');

  if (canFineHover && !prefersReducedMotion && cursorDot && cursorRing) {
    let mx = -100;
    let my = -100;
    let rx = -100;
    let ry = -100;
    let cursorRaf = null;
    const hoverSel = 'a, button, .skill-card, .project, .stat-card, .profile-card, .float-chip, input, textarea';

    const cursorTick = () => {
      rx += (mx - rx) * 0.18;
      ry += (my - ry) * 0.18;
      cursorRing.style.transform = 'translate3d(' + rx.toFixed(2) + 'px,' + ry.toFixed(2) + 'px,0)';
      if (Math.abs(mx - rx) > 0.15 || Math.abs(my - ry) > 0.15) {
        cursorRaf = requestAnimationFrame(cursorTick);
      } else {
        cursorRing.style.transform = 'translate3d(' + mx + 'px,' + my + 'px,0)';
        cursorRaf = null;
      }
    };

    window.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      mx = e.clientX;
      my = e.clientY;
      cursorDot.style.transform = 'translate3d(' + mx + 'px,' + my + 'px,0)';
      if (!document.body.classList.contains('cursor-on')) document.body.classList.add('cursor-on');
      if (!cursorRaf) cursorRaf = requestAnimationFrame(cursorTick);
    }, { passive: true });

    document.addEventListener('pointerover', (e) => {
      const t = e.target;
      cursorRing.classList.toggle('hover', !!(t && t.closest && t.closest(hoverSel)));
    });

    document.documentElement.addEventListener('mouseleave', () => document.body.classList.remove('cursor-on'));
    document.documentElement.addEventListener('mouseenter', () => document.body.classList.add('cursor-on'));
  }

  /* ---------- 3D tilt (hero orb + project mockups) ---------- */
  function attachTilt(el, zone, max) {
    if (!el || !zone || !canFineHover || prefersReducedMotion) return;
    let raf = null;
    let tx = 0;
    let ty = 0;
    let cx = 0;
    let cy = 0;
    let hovering = false;

    const render = () => {
      cx += (tx - cx) * 0.18;
      cy += (ty - cy) * 0.18;
      if (Math.abs(tx - cx) < 0.03 && Math.abs(ty - cy) < 0.03 && !hovering) {
        el.style.transform = '';
        raf = null;
        return;
      }
      el.style.transform = 'perspective(1200px) rotateX(' + cy.toFixed(2) + 'deg) rotateY(' + cx.toFixed(2) + 'deg)';
      raf = requestAnimationFrame(render);
    };

    zone.addEventListener('pointermove', (e) => {
      if (e.pointerType !== 'mouse') return;
      const r = el.getBoundingClientRect();
      const px = Math.min(Math.max((e.clientX - r.left) / r.width, 0), 1);
      const py = Math.min(Math.max((e.clientY - r.top) / r.height, 0), 1);
      tx = (px - 0.5) * 2 * max;
      ty = -(py - 0.5) * 2 * max;
      el.style.setProperty('--sx', (px * 100).toFixed(1) + '%');
      el.style.setProperty('--sy', (py * 100).toFixed(1) + '%');
      hovering = true;
      if (!raf) raf = requestAnimationFrame(render);
    });

    zone.addEventListener('pointerleave', () => {
      hovering = false;
      tx = 0;
      ty = 0;
      if (!raf) raf = requestAnimationFrame(render);
    });
  }
  attachTilt($('#orbFrame'), $('.hero-visual'), 8);
  $$('.project-visual').forEach((zone) => attachTilt($('.mock', zone), zone, 5));

  /* ---------- Magnetic buttons ---------- */
  if (canFineHover && !prefersReducedMotion) {
    $$('.btn').forEach((btn) => {
      btn.classList.add('magnetic');
      btn.addEventListener('pointermove', (e) => {
        if (e.pointerType !== 'mouse') return;
        const r = btn.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2);
        const dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
        btn.style.transform = 'translate3d(' + (dx * 4).toFixed(2) + 'px,' + (dy * 3 - 2).toFixed(2) + 'px,0)';
      });
      btn.addEventListener('pointerleave', () => { btn.style.transform = ''; });
    });
  }

})();
