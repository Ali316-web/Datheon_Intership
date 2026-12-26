/* ==========================================================================
   Alex Morgan — Developer Portfolio
   Vanilla JavaScript (ES6+) · no dependencies
   ========================================================================== */
(() => {
  'use strict';

  const $ = (selector, context = document) => context.querySelector(selector);
  const $$ = (selector, context = document) => Array.from(context.querySelectorAll(selector));
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const desktopNav = window.matchMedia('(min-width: 900px)');

  /* ------------------------------------------------------------------------
     Current year
     ------------------------------------------------------------------------ */
  const yearEl = $('#year');
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  /* ------------------------------------------------------------------------
     Theme toggle (persisted in localStorage, respects system preference)
     ------------------------------------------------------------------------ */
  const themeToggle = $('#theme-toggle');
  const themeMeta = $('#theme-color-meta');
  const THEME_KEY = 'portfolio-theme';
  const themeColors = { light: '#f4f1e8', dark: '#07110e' };

  const getStoredTheme = () => {
    try {
      const stored = localStorage.getItem(THEME_KEY);
      return stored === 'light' || stored === 'dark' ? stored : null;
    } catch (error) {
      return null;
    }
  };

  const applyTheme = (theme) => {
    const next = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    if (themeMeta) themeMeta.setAttribute('content', themeColors[next]);
    if (themeToggle) {
      const label = next === 'dark' ? 'Switch to light theme' : 'Switch to dark theme';
      themeToggle.setAttribute('aria-label', label);
      themeToggle.setAttribute('title', label);
    }
  };

  applyTheme(document.documentElement.getAttribute('data-theme'));

  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const current = document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
      const next = current === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      try {
        localStorage.setItem(THEME_KEY, next);
      } catch (error) {
        /* Storage can be unavailable in private mode — the theme still switches. */
      }
    });
  }

  const systemTheme = window.matchMedia('(prefers-color-scheme: dark)');
  const handleSystemTheme = (event) => {
    if (!getStoredTheme()) applyTheme(event.matches ? 'dark' : 'light');
  };
  if (typeof systemTheme.addEventListener === 'function') {
    systemTheme.addEventListener('change', handleSystemTheme);
  } else if (typeof systemTheme.addListener === 'function') {
    systemTheme.addListener(handleSystemTheme);
  }

  /* ------------------------------------------------------------------------
     Header state, scroll progress, back-to-top, active nav link
     ------------------------------------------------------------------------ */
  const header = $('#site-header');
  const progressBar = $('#scroll-progress-bar');
  const backToTop = $('#back-to-top');
  const navLinks = $$('.nav-link');
  const navSections = navLinks
    .map((link) => {
      const id = link.getAttribute('href');
      if (!id || !id.startsWith('#')) return null;
      const section = $(id);
      return section ? { link, section } : null;
    })
    .filter(Boolean);

  let scrollTicking = false;
  let revealQueue = [];

  // Reveal any queued element whose top edge has entered the viewport (or was
  // scrolled past). Checking on scroll means content never gets stuck hidden,
  // even if the visitor jumps straight to a section via an anchor link.
  const revealInView = () => {
    if (!revealQueue.length) return;
    const triggerLine = window.innerHeight * 0.93;
    revealQueue = revealQueue.filter((el) => {
      if (el.getBoundingClientRect().top <= triggerLine) {
        el.classList.add('is-visible');
        return false;
      }
      return true;
    });
  };

  const updateActiveNav = () => {
    if (!navSections.length) return;

    const headerHeight = header ? header.offsetHeight : 0;
    const probe = window.scrollY + headerHeight + Math.min(window.innerHeight * 0.3, 240);
    const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
    let active = navSections[0];

    for (const item of navSections) {
      if (item.section.offsetTop <= probe) active = item;
    }
    if (atBottom) active = navSections[navSections.length - 1];

    for (const item of navSections) {
      const isActive = item === active;
      item.link.classList.toggle('is-active', isActive);
      if (isActive) {
        item.link.setAttribute('aria-current', 'location');
      } else {
        item.link.removeAttribute('aria-current');
      }
    }
  };

  const updateOnScroll = () => {
    const scrollTop = window.scrollY || document.documentElement.scrollTop;
    const docHeight = document.documentElement.scrollHeight - window.innerHeight;
    const progress = docHeight > 0 ? Math.min(Math.max(scrollTop / docHeight, 0), 1) : 0;

    if (progressBar) progressBar.style.transform = `scaleX(${progress})`;
    if (header) header.classList.toggle('is-scrolled', scrollTop > 8);
    if (backToTop) backToTop.classList.toggle('is-visible', scrollTop > 560);
    updateActiveNav();
    revealInView();
    scrollTicking = false;
  };

  const onScroll = () => {
    if (scrollTicking) return;
    scrollTicking = true;
    window.requestAnimationFrame(updateOnScroll);
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  window.addEventListener('load', onScroll);
  updateOnScroll();

  if (backToTop) {
    backToTop.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: reduceMotion.matches ? 'auto' : 'smooth' });
      const brand = $('.site-header .brand');
      if (brand) brand.focus({ preventScroll: true });
    });
  }

  /* ------------------------------------------------------------------------
     Mobile navigation drawer
     ------------------------------------------------------------------------ */
  const menuToggle = $('#menu-toggle');
  const primaryNav = $('#primary-nav');
  const navBackdrop = $('#nav-backdrop');
  let navKeydownHandler = null;

  const getNavFocusable = () => {
    const candidates = [
      ...(header ? $$('a[href], button:not([disabled])', header) : []),
      ...(primaryNav ? $$('a[href], button:not([disabled])', primaryNav) : []),
    ];
    return candidates.filter((el) => {
      if (el === menuToggle) return true;
      const style = window.getComputedStyle(el);
      return style.display !== 'none' && style.visibility !== 'hidden' && el.offsetParent !== null;
    });
  };

  const openNav = () => {
    if (!menuToggle || !primaryNav || desktopNav.matches) return;
    document.body.classList.add('nav-open');
    menuToggle.setAttribute('aria-expanded', 'true');
    menuToggle.setAttribute('aria-label', 'Close navigation menu');
    if (navBackdrop) navBackdrop.setAttribute('aria-hidden', 'false');

    navKeydownHandler = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeNav(true);
        return;
      }
      if (event.key !== 'Tab') return;

      const focusable = getNavFocusable();
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', navKeydownHandler);

    const firstLink = $('.nav-link', primaryNav);
    if (firstLink) {
      window.setTimeout(() => firstLink.focus({ preventScroll: true }), 80);
    }
  };

  const closeNav = (returnFocus = true) => {
    if (!document.body.classList.contains('nav-open')) return;
    document.body.classList.remove('nav-open');
    if (menuToggle) {
      menuToggle.setAttribute('aria-expanded', 'false');
      menuToggle.setAttribute('aria-label', 'Open navigation menu');
    }
    if (navBackdrop) navBackdrop.setAttribute('aria-hidden', 'true');
    if (navKeydownHandler) {
      document.removeEventListener('keydown', navKeydownHandler);
      navKeydownHandler = null;
    }
    if (returnFocus && menuToggle) menuToggle.focus({ preventScroll: true });
  };

  if (menuToggle && primaryNav) {
    menuToggle.addEventListener('click', () => {
      if (document.body.classList.contains('nav-open')) {
        closeNav(true);
      } else {
        openNav();
      }
    });

    if (navBackdrop) navBackdrop.addEventListener('click', () => closeNav(true));

    primaryNav.addEventListener('click', (event) => {
      const link = event.target.closest('a');
      if (link && !desktopNav.matches) closeNav(false);
    });

    const handleDesktopChange = (event) => {
      if (event.matches) closeNav(false);
    };
    if (typeof desktopNav.addEventListener === 'function') {
      desktopNav.addEventListener('change', handleDesktopChange);
    } else if (typeof desktopNav.addListener === 'function') {
      desktopNav.addListener(handleDesktopChange);
    }
  }

  /* ------------------------------------------------------------------------
     Scroll reveal
     ------------------------------------------------------------------------ */
  const revealEls = $$('.reveal');
  const showAllReveals = () => {
    revealEls.forEach((el) => el.classList.add('is-visible'));
    revealQueue = [];
  };

  if (reduceMotion.matches) {
    showAllReveals();
  } else {
    revealQueue = revealEls.slice();
    revealInView();
  }

  const handleReduceMotionChange = (event) => {
    if (event.matches) showAllReveals();
  };
  if (typeof reduceMotion.addEventListener === 'function') {
    reduceMotion.addEventListener('change', handleReduceMotionChange);
  } else if (typeof reduceMotion.addListener === 'function') {
    reduceMotion.addListener(handleReduceMotionChange);
  }

  /* ------------------------------------------------------------------------
     Project data & case-study modal
     ------------------------------------------------------------------------ */
  const projectData = {
    'orbit-notes': {
      title: 'Orbit Notes',
      meta: 'Full-stack app · 2025',
      image: 'assets/projects/orbit-notes.svg',
      overview:
        'Orbit Notes is a full-stack note-taking app designed for people who think in Markdown. It pairs a distraction-free editor with offline support and a sync layer that keeps every device up to date.',
      highlights: [
        'Offline-first editing that syncs automatically when the connection returns.',
        'JWT authentication with protected routes and private per-user workspaces.',
        'Instant full-text search, nested tags, and a keyboard-first command menu.',
      ],
      role: 'Solo developer · UI/UX, frontend & backend',
      tech: ['React', 'Vite', 'Node.js', 'Express', 'MongoDB', 'Mongoose', 'JWT', 'Tailwind CSS'],
      live: 'https://example.com/orbit-notes',
      source: 'https://github.com/your-username/orbit-notes',
    },
    pulseboard: {
      title: 'PulseBoard',
      meta: 'Web app · 2025',
      image: 'assets/projects/pulseboard.svg',
      overview:
        'PulseBoard is a responsive analytics dashboard concept that gives small product teams a clear view of activation, retention, and revenue — without drowning in spreadsheets.',
      highlights: [
        'Custom, theme-aware charts with hover details and fluid responsive breakpoints.',
        'Saved dashboard views, date comparisons, and one-click CSV export.',
        'Optimistic filters and skeletons that keep the interface snappy on slow networks.',
      ],
      role: 'Frontend developer · Data visualization & UI',
      tech: ['React', 'TypeScript', 'Recharts', 'Tailwind CSS', 'Vite', 'REST APIs'],
      live: 'https://example.com/pulseboard',
      source: 'https://github.com/your-username/pulseboard',
    },
    devdock: {
      title: 'DevDock',
      meta: 'Web app · 2024',
      image: 'assets/projects/devdock.svg',
      overview:
        'DevDock is a lightweight discovery hub for developers who are tired of digging through endless browser tabs. Resources are organized into practical collections and can be searched instantly.',
      highlights: [
        'Fuzzy search and multi-tag filtering that stay fast even on large lists.',
        'Bookmarks and recently viewed items persisted locally in the browser.',
        'Fully responsive, keyboard-friendly layout with light and dark themes.',
      ],
      role: 'Solo developer · Product, UI & frontend',
      tech: ['JavaScript (ES6+)', 'HTML5', 'CSS3', 'Fuse.js', 'Vite', 'localStorage'],
      live: 'https://example.com/devdock',
      source: 'https://github.com/your-username/devdock',
    },
    shelfwise: {
      title: 'Shelfwise',
      meta: 'Full-stack app · 2024',
      image: 'assets/projects/shelfwise.svg',
      overview:
        "Shelfwise helps avid readers keep track of what they own, what they've read, and what's next. Reading goals and simple stats turn a messy habit into a satisfying routine.",
      highlights: [
        'Book search with an instant add-to-shelf flow powered by the Google Books API.',
        'Annual reading goals, streaks, and genre insights with a clean progress view.',
        'Server-rendered pages with optimistic updates and accessible forms.',
      ],
      role: 'Solo developer · Full-stack & product design',
      tech: ['Next.js', 'React', 'PostgreSQL', 'Prisma', 'Tailwind CSS', 'Google Books API'],
      live: 'https://example.com/shelfwise',
      source: 'https://github.com/your-username/shelfwise',
    },
    'lumina-ui': {
      title: 'Lumina UI',
      meta: 'UI & open source · 2024',
      image: 'assets/projects/lumina-ui.svg',
      overview:
        'Lumina UI is a set of copy-paste-friendly interface components focused on accessibility, motion preferences, and thoughtful defaults. Built as a learning project and shared openly.',
      highlights: [
        'Accessible modal, tabs, dropdown, and toast primitives with full keyboard support.',
        'Design tokens for color, spacing, and typography across light and dark themes.',
        'Zero runtime dependencies and a deliberately tiny CSS footprint.',
      ],
      role: 'Designer & maintainer · Components, docs & a11y',
      tech: ['HTML5', 'CSS3', 'JavaScript (ES6+)', 'CSS Custom Properties', 'Web Components'],
      live: 'https://example.com/lumina-ui',
      source: 'https://github.com/your-username/lumina-ui',
    },
    trailmate: {
      title: 'TrailMate',
      meta: 'Web app · 2025',
      image: 'assets/projects/trailmate.svg',
      overview:
        "TrailMate combines a simple itinerary builder with live weather and map previews, so weekend plans don't fall apart because of an unexpected downpour.",
      highlights: [
        "Seven-day destination forecast with a clear 'best day to go' score.",
        'Drag-to-reorder itinerary with smart packing checklist suggestions.',
        'Interactive route map with saved trips and shareable links.',
      ],
      role: 'Solo developer · Frontend & third-party integrations',
      tech: ['React', 'Vite', 'Mapbox GL JS', 'OpenWeather API', 'CSS Modules'],
      live: 'https://example.com/trailmate',
      source: 'https://github.com/your-username/trailmate',
    },
  };

  const projectModal = $('#project-modal');
  const modalClose = $('#modal-close');
  const modalCard = projectModal ? $('.modal-card', projectModal) : null;
  const modalImage = $('#modal-image');
  const modalMeta = $('#modal-meta');
  const modalTitle = $('#modal-title');
  const modalOverview = $('#modal-overview');
  const modalHighlights = $('#modal-highlights');
  const modalRole = $('#modal-role');
  const modalTech = $('#modal-tech');
  const modalLive = $('#modal-live');
  const modalSource = $('#modal-source');
  let lastModalTrigger = null;

  const fillModal = (project) => {
    if (modalTitle) modalTitle.textContent = project.title;
    if (modalMeta) modalMeta.textContent = project.meta;
    if (modalOverview) modalOverview.textContent = project.overview;
    if (modalRole) modalRole.textContent = project.role;

    if (modalImage) {
      modalImage.src = project.image;
      modalImage.alt = '';
    }

    if (modalHighlights) {
      modalHighlights.textContent = '';
      project.highlights.forEach((highlight) => {
        const li = document.createElement('li');
        li.textContent = highlight;
        modalHighlights.appendChild(li);
      });
    }

    if (modalTech) {
      modalTech.textContent = '';
      project.tech.forEach((item) => {
        const li = document.createElement('li');
        li.textContent = item;
        modalTech.appendChild(li);
      });
    }

    if (modalLive) modalLive.href = project.live;
    if (modalSource) modalSource.href = project.source;
  };

  const openProjectModal = (projectId, trigger) => {
    if (!projectModal) return;
    const project = projectData[projectId];
    if (!project) return;

    fillModal(project);
    lastModalTrigger = trigger || null;

    if (typeof projectModal.showModal === 'function') {
      if (!projectModal.open) projectModal.showModal();
    } else {
      projectModal.setAttribute('open', '');
    }

    document.body.classList.add('modal-open');
    if (modalCard) modalCard.scrollTop = 0;
    if (modalClose) {
      window.setTimeout(() => modalClose.focus({ preventScroll: true }), 30);
    }
  };

  const closeProjectModal = () => {
    if (!projectModal) return;
    if (typeof projectModal.close === 'function' && projectModal.open) {
      projectModal.close();
    } else {
      projectModal.removeAttribute('open');
      document.body.classList.remove('modal-open');
    }
  };

  if (projectModal) {
    document.addEventListener('click', (event) => {
      const trigger = event.target.closest('.project-open');
      if (!trigger) return;
      openProjectModal(trigger.dataset.project, trigger);
    });

    if (modalClose) modalClose.addEventListener('click', closeProjectModal);

    // Close when the backdrop (the dialog element itself) is clicked.
    projectModal.addEventListener('click', (event) => {
      if (event.target === projectModal) closeProjectModal();
    });

    projectModal.addEventListener('close', () => {
      document.body.classList.remove('modal-open');
      if (lastModalTrigger && typeof lastModalTrigger.focus === 'function') {
        lastModalTrigger.focus({ preventScroll: true });
      }
      lastModalTrigger = null;
    });

    projectModal.addEventListener('cancel', () => {
      // Native Escape handling closes the dialog; class cleanup happens on "close".
      document.body.classList.remove('modal-open');
    });
  }

  /* ------------------------------------------------------------------------
     Project filters
     ------------------------------------------------------------------------ */
  const filterButtons = $$('.filter-btn');
  const projectCards = $$('.project-card');
  const filterStatus = $('#filter-status');
  const filterLabels = {
    all: 'all projects',
    fullstack: 'full-stack projects',
    web: 'web apps',
    ui: 'UI and open-source projects',
  };

  const applyFilter = (filter) => {
    let visibleCount = 0;
    let visibleIndex = 0;

    projectCards.forEach((card) => {
      const matches = filter === 'all' || card.dataset.category === filter;
      card.classList.toggle('is-hidden', !matches);

      if (matches) {
        // Make sure filtered-in cards are visible even if they were below the fold.
        card.classList.add('is-visible');
        if (!reduceMotion.matches && typeof card.animate === 'function') {
          card.animate(
            [
              { opacity: 0, transform: 'translateY(14px)' },
              { opacity: 1, transform: 'translateY(0)' },
            ],
            {
              duration: 380,
              delay: visibleIndex * 45,
              easing: 'cubic-bezier(0.22, 1, 0.36, 1)',
              fill: 'backwards',
            }
          );
        }
        visibleIndex += 1;
        visibleCount += 1;
      }
    });

    if (filterStatus) {
      filterStatus.textContent = `Showing ${visibleCount} ${filterLabels[filter] || 'projects'}.`;
    }
  };

  filterButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const filter = button.dataset.filter || 'all';
      filterButtons.forEach((btn) => {
        const isActive = btn === button;
        btn.classList.toggle('is-active', isActive);
        btn.setAttribute('aria-pressed', String(isActive));
      });
      applyFilter(filter);
    });
  });

  /* ------------------------------------------------------------------------
     Contact form — validate, then open the visitor's email app
     ------------------------------------------------------------------------ */
  const contactForm = $('#contact-form');
  const formStatus = $('#form-status');

  if (contactForm) {
    const fields = {
      name: {
        input: $('#name'),
        wrapper: $('#field-name'),
        error: $('#name-error'),
        validate: (value) =>
          value.trim().length >= 2 ? '' : 'Please enter your name (at least 2 characters).',
      },
      email: {
        input: $('#email'),
        wrapper: $('#field-email'),
        error: $('#email-error'),
        validate: (value) =>
          /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value.trim())
            ? ''
            : 'Please enter a valid email address, like you@company.com.',
      },
      message: {
        input: $('#message'),
        wrapper: $('#field-message'),
        error: $('#message-error'),
        validate: (value) => {
          const trimmed = value.trim();
          if (trimmed.length === 0) return 'Please write a short message.';
          if (trimmed.length < 10) return 'Tell me a little more — at least 10 characters.';
          return '';
        },
      },
    };

    const setFieldState = (field, message) => {
      const hasError = Boolean(message);
      if (field.wrapper) field.wrapper.classList.toggle('has-error', hasError);
      if (field.error) field.error.textContent = message;
      if (field.input) {
        if (hasError) {
          field.input.setAttribute('aria-invalid', 'true');
        } else {
          field.input.removeAttribute('aria-invalid');
        }
      }
    };

    const validateField = (field) => {
      const message = field.validate(field.input ? field.input.value : '');
      setFieldState(field, message);
      return message;
    };

    Object.values(fields).forEach((field) => {
      if (!field.input) return;
      field.input.addEventListener('blur', () => {
        if (field.input.value.trim() !== '' || (field.wrapper && field.wrapper.classList.contains('has-error'))) {
          validateField(field);
        }
      });
      field.input.addEventListener('input', () => {
        if (field.wrapper && field.wrapper.classList.contains('has-error')) {
          validateField(field);
        }
        if (formStatus) {
          formStatus.textContent = '';
          formStatus.classList.remove('is-error');
        }
      });
    });

    contactForm.addEventListener('submit', (event) => {
      event.preventDefault();

      let firstInvalid = null;
      Object.values(fields).forEach((field) => {
        const message = validateField(field);
        if (message && !firstInvalid) firstInvalid = field.input;
      });

      if (firstInvalid) {
        if (formStatus) {
          formStatus.textContent = 'Please fix the highlighted fields and try again.';
          formStatus.classList.add('is-error');
        }
        firstInvalid.focus();
        return;
      }

      const name = fields.name.input.value.trim();
      const email = fields.email.input.value.trim();
      const message = fields.message.input.value.trim();
      const to = contactForm.dataset.email || 'you@example.com';
      const subject = `Portfolio enquiry from ${name}`;
      const body = `Hi Alex,\n\n${message}\n\n— ${name}\n${email}`;
      const mailto = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

      if (formStatus) {
        formStatus.textContent = 'Opening your email app with the message ready to send…';
        formStatus.classList.remove('is-error');
      }
      window.location.href = mailto;
    });
  }

  /* ------------------------------------------------------------------------
     Copy email + toast
     ------------------------------------------------------------------------ */
  const toast = $('#toast');
  let toastTimer = null;

  const showToast = (message, duration = 2600) => {
    if (!toast) return;
    toast.textContent = message;
    toast.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), duration);
  };

  const copyText = async (text) => {
    if (navigator.clipboard && window.isSecureContext) {
      try {
        await navigator.clipboard.writeText(text);
        return true;
      } catch (error) {
        /* Fall through to the legacy method below. */
      }
    }

    try {
      const helper = document.createElement('textarea');
      helper.value = text;
      helper.setAttribute('readonly', '');
      helper.style.position = 'fixed';
      helper.style.top = '0';
      helper.style.left = '-9999px';
      helper.style.opacity = '0';
      document.body.appendChild(helper);
      helper.focus();
      helper.select();
      const succeeded = document.execCommand('copy');
      helper.remove();
      return succeeded;
    } catch (error) {
      return false;
    }
  };

  const copyEmailBtn = $('#copy-email');
  if (copyEmailBtn) {
    const label = $('span', copyEmailBtn);
    let resetTimer = null;

    copyEmailBtn.addEventListener('click', async () => {
      const email = copyEmailBtn.dataset.email || 'you@example.com';
      const copied = await copyText(email);

      if (copied) {
        copyEmailBtn.classList.add('is-copied');
        if (label) label.textContent = 'Copied!';
        showToast('Email address copied to clipboard');
        window.clearTimeout(resetTimer);
        resetTimer = window.setTimeout(() => {
          copyEmailBtn.classList.remove('is-copied');
          if (label) label.textContent = 'Copy email';
        }, 2200);
      } else {
        showToast(`Couldn't copy automatically — email: ${email}`, 3600);
      }
    });
  }
})();
