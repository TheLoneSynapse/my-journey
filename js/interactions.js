import { initCommandScene } from './scene-3d.js';

const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const hasFinePointer = window.matchMedia('(pointer: fine)').matches;

/* --------------------------------------------------------------------------
   1. Persistent 3D Scene + Scroll Workflow Rail
   -------------------------------------------------------------------------- */
let sceneHandle = null;
const canvas = document.getElementById('command-canvas');
const railFill = document.querySelector('.workflow-rail-fill');

if (canvas) {
  initCommandScene(canvas).then((handle) => {
    sceneHandle = handle;
    updateScrollProgress();
  });
}

function updateScrollProgress() {
  const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
  const progress = maxScroll > 0 ? Math.max(0, Math.min(1, window.scrollY / maxScroll)) : 0;
  if (sceneHandle) sceneHandle.setScrollProgress(progress);
  if (railFill) railFill.style.height = `${(progress * 100).toFixed(1)}%`;
}

window.addEventListener('scroll', updateScrollProgress, { passive: true });
window.addEventListener('resize', updateScrollProgress, { passive: true });

/* --------------------------------------------------------------------------
   2. Project Cards — Pointer-Responsive 3D Tilt & Specular Lighting
   -------------------------------------------------------------------------- */
if (hasFinePointer && !prefersReducedMotion) {
  const MAX_TILT = 4.5;
  const cards = document.querySelectorAll('.work-grid .card');

  cards.forEach((card) => {
    card.addEventListener('pointermove', (e) => {
      const rect = card.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width;
      const y = (e.clientY - rect.top) / rect.height;

      const rotateY = (x - 0.5) * (MAX_TILT * 2);
      const rotateX = (0.5 - y) * (MAX_TILT * 2);

      card.style.setProperty('--px', `${(x * 100).toFixed(1)}%`);
      card.style.setProperty('--py', `${(y * 100).toFixed(1)}%`);
      card.style.transform = `perspective(1100px) rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg) translateY(-4px)`;
    });

    card.addEventListener('pointerleave', () => {
      card.style.transform = '';
    });
  });
}

/* --------------------------------------------------------------------------
   3. Skills — Interactive Technology Constellation
   -------------------------------------------------------------------------- */
// Relationships derived directly from the portfolio's existing project stacks
const SKILL_RELATIONS = {
  Python: ['FastAPI', 'Pydantic', 'Pytest', 'Hindsight', 'Diffusers', 'Kubernetes', 'YAML'],
  TypeScript: ['React', 'Vite', 'Tailwind CSS', 'Node.js', 'Express', 'MCP', 'Gemini', 'Vitest', 'AssemblyAI'],
  JavaScript: ['HTML', 'CSS', 'Node.js', 'Fastify', 'Docker'],
  HTML: ['CSS', 'JavaScript'],
  CSS: ['HTML', 'JavaScript', 'Tailwind CSS'],
  YAML: ['Kubernetes', 'Docker', 'Python'],
  FastAPI: ['Python', 'Pydantic', 'Pytest'],
  Pydantic: ['Python', 'FastAPI'],
  React: ['TypeScript', 'Vite', 'Tailwind CSS', 'Express', 'AssemblyAI'],
  'Node.js': ['TypeScript', 'JavaScript', 'Express', 'Fastify', 'Docker', 'MCP', 'Vitest'],
  Fastify: ['JavaScript', 'Node.js', 'Docker', 'AI-agent security'],
  Docker: ['Fastify', 'Node.js', 'Kubernetes', 'YAML', 'AI-agent security'],
  Kubernetes: ['Python', 'YAML', 'Docker', 'Hindsight'],
  Hindsight: ['Python', 'Kubernetes', 'Agentic workflows'],
  'AI-agent security': ['Prompt-injection testing', 'Agentic workflows', 'Chaos & reliability testing', 'Docker', 'Fastify'],
  'Prompt-injection testing': ['AI-agent security', 'Agentic workflows'],
  MCP: ['TypeScript', 'Node.js', 'Gemini', 'Agentic workflows'],
  Diffusers: ['Python'],
};

function initSkillConstellation() {
  const wrap = document.querySelector('.constellation-wrap');
  const svg = document.querySelector('.constellation-lines');
  const clusters = [...document.querySelectorAll('.skill-cluster')];
  const allChips = [...document.querySelectorAll('.skill-cluster .chips li')];
  if (!wrap || !svg || clusters.length < 2) return;

  function drawLines() {
    if (window.innerWidth <= 720) {
      svg.innerHTML = '';
      return;
    }
    const wrapRect = wrap.getBoundingClientRect();
    const anchors = clusters.map((c) => {
      const dot = c.querySelector('.cluster-node') || c;
      const r = dot.getBoundingClientRect();
      return {
        x: r.left - wrapRect.left + r.width / 2,
        y: r.top - wrapRect.top + r.height / 2,
        key: c.dataset.cluster || '',
      };
    });

    const pairs = [[0, 1], [1, 2], [0, 2]];
    svg.innerHTML = pairs
      .filter(([a, b]) => anchors[a] && anchors[b])
      .map(([a, b]) => {
        const p1 = anchors[a];
        const p2 = anchors[b];
        return `<line class="constellation-line" data-pair="${p1.key}-${p2.key}" x1="${p1.x.toFixed(1)}" y1="${p1.y.toFixed(1)}" x2="${p2.x.toFixed(1)}" y2="${p2.y.toFixed(1)}" />`;
      })
      .join('');
  }

  drawLines();
  window.addEventListener('resize', drawLines, { passive: true });

  clusters.forEach((cluster) => {
    const key = cluster.dataset.cluster || '';
    const activate = () => {
      cluster.classList.add('is-highlighted');
      svg.querySelectorAll('.constellation-line').forEach((line) => {
        if ((line.dataset.pair || '').includes(key)) line.classList.add('active');
      });
    };
    const deactivate = () => {
      cluster.classList.remove('is-highlighted');
      svg.querySelectorAll('.constellation-line').forEach((line) => line.classList.remove('active'));
    };

    cluster.addEventListener('mouseenter', activate);
    cluster.addEventListener('mouseleave', deactivate);
    cluster.addEventListener('focusin', activate);
    cluster.addEventListener('focusout', deactivate);
  });

  // Contextual chip cross-highlighting
  allChips.forEach((chip) => {
    chip.setAttribute('tabindex', '0');
    const name = chip.textContent.trim();
    const related = SKILL_RELATIONS[name] || [];

    const highlightRelated = () => {
      if (!related.length) return;
      allChips.forEach((other) => {
        if (related.includes(other.textContent.trim())) {
          other.classList.add('is-related');
        }
      });
    };
    const clearRelated = () => {
      allChips.forEach((other) => other.classList.remove('is-related'));
    };

    chip.addEventListener('mouseenter', highlightRelated);
    chip.addEventListener('mouseleave', clearRelated);
    chip.addEventListener('focus', highlightRelated);
    chip.addEventListener('blur', clearRelated);
  });
}

initSkillConstellation();

/* --------------------------------------------------------------------------
   4. Navigation, Dropdown, Scroll Spy & Reveal
   -------------------------------------------------------------------------- */
const touchBtn = document.getElementById('touchBtn');
const touchMenu = document.getElementById('touchMenu');

if (touchBtn && touchMenu) {
  const closeTouch = (focusRing) => {
    touchMenu.hidden = true;
    touchBtn.setAttribute('aria-expanded', 'false');
    if (focusRing) touchBtn.focus();
  };

  touchBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    const open = touchMenu.hidden;
    touchMenu.hidden = !open;
    touchBtn.setAttribute('aria-expanded', String(open));

    if (open) {
      const buttonBottom = touchBtn.getBoundingClientRect().bottom;
      const spaceBelow = window.innerHeight - buttonBottom;
      touchMenu.classList.toggle('drop-up', spaceBelow < touchMenu.offsetHeight + 24);
      touchMenu.classList.remove('align-right');
      if (touchMenu.getBoundingClientRect().right > window.innerWidth - 12) {
        touchMenu.classList.add('align-right');
      }
    }
  });

  document.addEventListener('click', (e) => {
    if (touchMenu.hidden) return;
    if (e.target instanceof Element && e.target.closest('.dropdown')) return;
    closeTouch(false);
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !touchMenu.hidden) closeTouch(true);
  });

  touchMenu.addEventListener('click', (e) => {
    if (e.target.closest('a')) closeTouch(false);
  });
}

const toggle = document.getElementById('navToggle');
const nav = document.getElementById('nav');

if (toggle && nav) {
  const closeNav = () => {
    nav.classList.remove('open');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.setAttribute('aria-label', 'Menu');
  };

  toggle.addEventListener('click', () => {
    const open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Menu');
  });

  nav.addEventListener('click', (e) => {
    if (e.target.tagName === 'A') closeNav();
  });

  document.addEventListener('click', (e) => {
    if (!nav.classList.contains('open')) return;
    if (e.target.closest('.nav-toggle') || nav.contains(e.target)) return;
    closeNav();
  });
}

const header = document.querySelector('.site-header');
if (header) {
  const onScroll = () => header.classList.toggle('scrolled', window.scrollY > 12);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });
}

const revealItems = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window && !prefersReducedMotion) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('in');
        io.unobserve(entry.target);
      }
    });
  }, { threshold: 0.08, rootMargin: '0px 0px -30px' });
  revealItems.forEach((el) => io.observe(el));
} else {
  revealItems.forEach((el) => el.classList.add('in'));
}

const navLinks = [...document.querySelectorAll('.nav a[href^="#"]')];
const indicator = document.querySelector('.nav-indicator');
const sections = navLinks
  .map((a) => document.querySelector(a.getAttribute('href')))
  .filter(Boolean);

function moveIndicator(activeLink) {
  if (!indicator || !nav || window.innerWidth <= 720) return;
  if (!activeLink || activeLink.classList.contains('nav-cta')) {
    indicator.style.opacity = '0';
    return;
  }
  const navRect = nav.getBoundingClientRect();
  const linkRect = activeLink.getBoundingClientRect();
  indicator.style.width = `${linkRect.width}px`;
  indicator.style.transform = `translate(${(linkRect.left - navRect.left).toFixed(1)}px, -50%)`;
  indicator.style.opacity = '1';
}

if ('IntersectionObserver' in window && sections.length) {
  const spy = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      const targetHref = `#${entry.target.id}`;
      let active = null;
      navLinks.forEach((a) => {
        const isMatch = a.getAttribute('href') === targetHref;
        a.classList.toggle('active', isMatch);
        if (isMatch) active = a;
      });
      moveIndicator(active);
    });
  }, { rootMargin: '-40% 0px -52%' });
  sections.forEach((s) => spy.observe(s));
  window.addEventListener('resize', () => {
    const active = navLinks.find((a) => a.classList.contains('active'));
    moveIndicator(active);
  }, { passive: true });
}

const yearEl = document.getElementById('year');
if (yearEl) {
  yearEl.textContent = new Date().getFullYear();
}
