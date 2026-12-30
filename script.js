(() => {
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const finePointer = window.matchMedia('(pointer: fine)').matches;

  // Année automatique dans le pied de page.
  document.getElementById('year').textContent = new Date().getFullYear();

  // Header translucide après défilement.
  const header = document.getElementById('siteHeader');
  const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 24);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  // Menu mobile.
  const menuToggle = document.getElementById('menuToggle');
  const mainNav = document.getElementById('mainNav');
  const closeMenu = () => {
    mainNav.classList.remove('open');
    menuToggle.setAttribute('aria-expanded', 'false');
    menuToggle.setAttribute('aria-label', 'Ouvrir le menu');
  };
  menuToggle.addEventListener('click', () => {
    const open = mainNav.classList.toggle('open');
    menuToggle.setAttribute('aria-expanded', String(open));
    menuToggle.setAttribute('aria-label', open ? 'Fermer le menu' : 'Ouvrir le menu');
  });
  mainNav.querySelectorAll('a').forEach((link) => link.addEventListener('click', closeMenu));
  document.addEventListener('click', (event) => {
    if (mainNav.classList.contains('open') && !event.target.closest('.site-header')) closeMenu();
  });

  // Apparition progressive des sections.
  const revealObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in-view');
        revealObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.14, rootMargin: '0px 0px -6% 0px' });

  if (prefersReducedMotion) {
    document.querySelectorAll('.reveal').forEach((el) => el.classList.add('in-view'));
  } else {
    document.querySelectorAll('.reveal').forEach((el) => revealObserver.observe(el));
  }

  // Compteurs animés.
  const animateCounter = (el) => {
    const target = Number(el.dataset.target || 0);
    if (prefersReducedMotion) {
      el.textContent = target.toLocaleString('fr-FR');
      return;
    }
    const duration = 1600;
    const start = performance.now();
    const tick = (now) => {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      el.textContent = Math.round(target * eased).toLocaleString('fr-FR');
      if (progress < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };

  const counterObserver = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        animateCounter(entry.target);
        counterObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.45 });
  document.querySelectorAll('.counter').forEach((el) => counterObserver.observe(el));

  // Inclinaison douce de la maquette TV, uniquement sur pointeur fin.
  const heroVisual = document.getElementById('heroVisual');
  const tvShell = document.getElementById('tvShell');
  if (heroVisual && tvShell && finePointer && !prefersReducedMotion) {
    heroVisual.addEventListener('mousemove', (event) => {
      const rect = heroVisual.getBoundingClientRect();
      const x = (event.clientX - rect.left) / rect.width - 0.5;
      const y = (event.clientY - rect.top) / rect.height - 0.5;
      tvShell.style.transform = `rotateY(${x * 7}deg) rotateX(${-y * 6}deg)`;
    });
    heroVisual.addEventListener('mouseleave', () => {
      tvShell.style.transform = '';
    });
  }


  // Barre de progression de lecture + lien actif dans le menu.
  const progress = document.getElementById('scrollProgress');
  const navLinks = [...document.querySelectorAll('.main-nav a[href^="#"]')];
  const sections = navLinks
    .map((link) => document.querySelector(link.getAttribute('href')))
    .filter(Boolean);
  let ticking = false;
  const onScrollFx = () => {
    ticking = false;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (progress) progress.style.transform = `scaleX(${max > 0 ? window.scrollY / max : 0})`;
    const probe = window.scrollY + window.innerHeight * 0.35;
    let current = null;
    sections.forEach((section) => { if (section.offsetTop <= probe) current = section; });
    navLinks.forEach((link) => {
      link.classList.toggle('active', !!current && link.getAttribute('href') === `#${current.id}`);
    });
  };
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(onScrollFx); }
  }, { passive: true });
  onScrollFx();

  // Projecteur qui suit la souris sur les cartes.
  if (finePointer && !prefersReducedMotion) {
    document.querySelectorAll('.spot').forEach((card) => {
      card.addEventListener('pointermove', (event) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty('--mx', `${event.clientX - rect.left}px`);
        card.style.setProperty('--my', `${event.clientY - rect.top}px`);
      });
    });

    // Cartes Univers : inclinaison 3D légère.
    document.querySelectorAll('.universe-card').forEach((card) => {
      card.addEventListener('pointermove', (event) => {
        const rect = card.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width - 0.5;
        const y = (event.clientY - rect.top) / rect.height - 0.5;
        card.style.transform = `perspective(900px) rotateY(${x * 8}deg) rotateX(${-y * 8}deg) translateY(-6px)`;
      });
      card.addEventListener('pointerleave', () => { card.style.transform = ''; });
    });
  }

  // Zapping dans la TV du hero : numéro de chaîne affiché, comme à la télécommande.
  const tvScreen = document.getElementById('tvScreen');
  if (tvScreen && !prefersReducedMotion) {
    const slides = [...tvScreen.querySelectorAll('.zap-img')];
    const osd = document.getElementById('tvOsd');
    const title = document.getElementById('tvTitle');
    const sub = document.getElementById('tvSub');
    let index = 0;
    let osdTimer = null;
    const showOsd = (num) => {
      osd.textContent = num;
      osd.classList.add('show');
      clearTimeout(osdTimer);
      osdTimer = setTimeout(() => osd.classList.remove('show'), 1700);
    };
    const zap = () => {
      if (document.hidden) return;
      const next = (index + 1) % slides.length;
      const target = slides[next];
      showOsd(target.dataset.num);
      setTimeout(() => {
        tvScreen.classList.add('zapping');
        setTimeout(() => {
          slides[index].classList.remove('active');
          target.classList.add('active');
          title.textContent = target.dataset.title;
          sub.textContent = target.dataset.sub;
          index = next;
        }, 180);
        setTimeout(() => tvScreen.classList.remove('zapping'), 480);
      }, 650);
    };
    setTimeout(() => showOsd(slides[0].dataset.num), 1200);
    setInterval(zap, 4800);
  }

  // Scène TV & PC : scan du QR code puis diffusion, en boucle quand elle est visible.
  const castStage = document.getElementById('castStage');
  if (castStage) {
    if (prefersReducedMotion) {
      castStage.classList.add('connected');
    } else {
      let castTimer = null;
      const cycle = () => {
        castStage.classList.remove('connected');
        castTimer = setTimeout(() => {
          castStage.classList.add('connected');
          castTimer = setTimeout(cycle, 5200);
        }, 2600);
      };
      const castObserver = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !castTimer) cycle();
          if (!entry.isIntersecting && castTimer) { clearTimeout(castTimer); castTimer = null; }
        });
      }, { threshold: 0.35 });
      castObserver.observe(castStage);
    }
  }

  // FAQ en accordéon : une seule réponse ouverte à la fois.
  const faqItems = document.querySelectorAll('.faq-item');
  faqItems.forEach((item) => {
    const question = item.querySelector('.faq-question');
    const answer = item.querySelector('.faq-answer');
    question.addEventListener('click', () => {
      const isOpen = item.classList.contains('open');
      faqItems.forEach((other) => {
        other.classList.remove('open');
        other.querySelector('.faq-question').setAttribute('aria-expanded', 'false');
        other.querySelector('.faq-answer').style.maxHeight = '0px';
      });
      if (!isOpen) {
        item.classList.add('open');
        question.setAttribute('aria-expanded', 'true');
        answer.style.maxHeight = `${answer.scrollHeight}px`;
      }
    });
  });
  // Bandeau « nouvelle version » : lit l'annonce publiée dans la base
  // (config/app) et l'affiche jusqu'à la date prévue. Rien ne s'affiche
  // si l'annonce est réservée à des testeurs ou si la base est injoignable.
  (async () => {
    const bar = document.getElementById('updateBar');
    if (!bar) return;
    const fields = ['update_version', 'update_notes', 'update_testers', 'update_site_until'];
    const url = 'https://firestore.googleapis.com/v1/projects/xian1-28ddd/databases/(default)/documents/config/app?'
      + fields.map((f) => 'mask.fieldPaths=' + f).join('&');
    // Une seule lecture de la base par visiteur toutes les 6 h.
    const cacheKey = 'xian-update-info-v1';
    let f;
    try {
      const c = JSON.parse(localStorage.getItem(cacheKey) || 'null');
      if (c && Date.now() - c.at < 6 * 3600 * 1000) f = c.fields;
    } catch (_) {}
    if (!f) {
      try {
        const res = await fetch(url, { cache: 'no-store' });
        if (!res.ok) return;
        f = (await res.json()).fields || {};
        try { localStorage.setItem(cacheKey, JSON.stringify({ at: Date.now(), fields: f })); } catch (_) {}
      } catch (_) { return; }
    }
    const version = f.update_version && f.update_version.stringValue;
    const until = f.update_site_until && Date.parse(f.update_site_until.timestampValue);
    const testers = (f.update_testers && f.update_testers.arrayValue && f.update_testers.arrayValue.values) || [];
    if (!version || !until || Date.now() > until || testers.length) return;
    const key = 'xian-update-bar-' + version;
    try { if (sessionStorage.getItem(key)) return; } catch (_) {}
    document.getElementById('updateBarTitle').textContent = 'Xian ' + version + ' est disponible.';
    const notes = f.update_notes && f.update_notes.stringValue;
    document.getElementById('updateBarNotes').textContent = notes || 'Téléchargez-la et installez-la par-dessus votre version actuelle : votre compte est conservé.';
    const root = document.documentElement;
    const fit = () => root.style.setProperty('--bar-h', bar.hidden ? '0px' : bar.offsetHeight + 'px');
    bar.hidden = false;
    fit();
    window.addEventListener('resize', fit);
    document.getElementById('updateBarClose').addEventListener('click', () => {
      bar.hidden = true;
      fit();
      try { sessionStorage.setItem(key, '1'); } catch (_) {}
    });
  })();
})();
