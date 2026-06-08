'use strict';

/* ═══════════════════════════════════════════════
   DIA / DAI Scale — Main Script (Round 3)
   ═══════════════════════════════════════════════ */

// ── Language system ──────────────────────────────
let currentLang = 'es';
const langToggleBtn = document.getElementById('langToggle');

function setLanguage(lang) {
  currentLang = lang;
  document.documentElement.lang = lang;

  // Toggle button state
  if (langToggleBtn) {
    langToggleBtn.setAttribute('aria-pressed', lang === 'en' ? 'true' : 'false');
    langToggleBtn.setAttribute('aria-label',
      lang === 'es' ? 'Cambiar idioma a inglés' : 'Change language to Spanish');
    const current = langToggleBtn.querySelector('.lang-current');
    if (current) current.textContent = lang.toUpperCase();
    const other = langToggleBtn.querySelector('.lang-other');
    if (other) other.textContent = lang === 'es' ? 'EN' : 'ES';
  }

  // Swap all data-es / data-en text nodes
  document.querySelectorAll('[data-es]').forEach(el => {
    const text = el.getAttribute(`data-${lang}`);
    if (text !== null) el.textContent = text;
  });

  // Aria-labels on radio inputs in the test form
  const ariaLabels = {
    es: [
      'Completamente falso para mí',
      'Mayormente falso para mí',
      'Ni verdadero ni falso para mí',
      'Mayormente verdadero para mí',
      'Me describe perfectamente'
    ],
    en: [
      'Completely untrue for me',
      'Mostly untrue for me',
      'Neither true nor untrue for me',
      'Mostly true for me',
      'Describes me perfectly'
    ]
  };
  document.querySelectorAll('.tf-items input[type="radio"]').forEach(input => {
    const val = parseInt(input.value, 10);
    if (val >= 1 && val <= 5) {
      input.setAttribute('aria-label', ariaLabels[lang][val - 1]);
    }
  });

  updateProgressLabel();
  updateResultBandText();
}

if (langToggleBtn) {
  langToggleBtn.addEventListener('click', () => {
    setLanguage(currentLang === 'es' ? 'en' : 'es');
  });
}

// ── Mobile menu ──────────────────────────────────
const burger = document.getElementById('burger');
const mobileNav = document.getElementById('mobileNav');

if (burger && mobileNav) {
  burger.addEventListener('click', () => {
    const isOpen = burger.getAttribute('aria-expanded') === 'true';
    burger.setAttribute('aria-expanded', String(!isOpen));
    if (isOpen) {
      mobileNav.style.maxHeight = '0';
      mobileNav.style.opacity = '0';
      setTimeout(() => { mobileNav.hidden = true; }, 280);
    } else {
      mobileNav.hidden = false;
      requestAnimationFrame(() => {
        mobileNav.style.maxHeight = mobileNav.scrollHeight + 'px';
        mobileNav.style.opacity = '1';
      });
    }
  });

  mobileNav.querySelectorAll('a').forEach(link => {
    link.addEventListener('click', () => {
      burger.setAttribute('aria-expanded', 'false');
      mobileNav.style.maxHeight = '0';
      mobileNav.style.opacity = '0';
      setTimeout(() => { mobileNav.hidden = true; }, 280);
    });
  });

  // Close menu when clicking outside
  document.addEventListener('click', e => {
    if (!burger.contains(e.target) && !mobileNav.contains(e.target)) {
      if (burger.getAttribute('aria-expanded') === 'true') {
        burger.setAttribute('aria-expanded', 'false');
        mobileNav.style.maxHeight = '0';
        mobileNav.style.opacity = '0';
        setTimeout(() => { mobileNav.hidden = true; }, 280);
      }
    }
  });
}

// ── Header scroll shadow ─────────────────────────
const siteHeader = document.querySelector('.header');
window.addEventListener('scroll', () => {
  if (siteHeader) {
    siteHeader.classList.toggle('scrolled', window.scrollY > 20);
  }
}, { passive: true });

// ── Hero metric counters ─────────────────────────
function animateCounter(el) {
  const target = parseFloat(el.getAttribute('data-target'));
  const prefix = el.getAttribute('data-prefix') || '';
  const suffix = el.getAttribute('data-suffix') || '';
  const decimals = String(target).includes('.') ? String(target).split('.')[1].length : 0;
  const duration = 1800;
  const start = performance.now();

  function step(now) {
    const elapsed = now - start;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = eased * target;
    el.textContent = prefix + current.toFixed(decimals) + suffix;
    if (progress < 1) requestAnimationFrame(step);
    else el.textContent = prefix + target.toFixed(decimals) + suffix;
  }
  requestAnimationFrame(step);
}

const metricObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.querySelectorAll('.mi-val[data-target]').forEach(el => {
        animateCounter(el);
      });
      metricObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.5 });

const metricsStrip = document.querySelector('.hero-metrics');
if (metricsStrip) metricObserver.observe(metricsStrip);

// ── Scale form ───────────────────────────────────
const form         = document.getElementById('scaleForm');
const submitBtn    = document.getElementById('submitBtn');
const resetBtn     = document.getElementById('resetBtn');
const progressFill = document.getElementById('progressFill');
const progressLabel= document.getElementById('progressLabel');
const resultsPanel = document.getElementById('results');

const ITEMS = 5;
const MAX_SCORE = 25;
const CIRCUMFERENCE = 314;  // 2 * π * r=50

let lastTotal = 0;
let lastAvg   = '0.00';

function getAnswered() {
  let count = 0;
  for (let i = 1; i <= ITEMS; i++) {
    if (form && form.querySelector(`input[name="i${i}"]:checked`)) count++;
  }
  return count;
}

function updateProgressLabel() {
  if (!progressLabel) return;
  const answered = getAnswered();
  progressLabel.textContent = currentLang === 'es'
    ? `${answered} de ${ITEMS} respondidos`
    : `${answered} of ${ITEMS} answered`;

  if (progressFill) {
    const pct = (answered / ITEMS) * 100;
    progressFill.style.width = `${pct}%`;
    const bar = progressFill.closest('[role="progressbar"]');
    if (bar) bar.setAttribute('aria-valuenow', String(answered));
  }

  if (submitBtn) submitBtn.disabled = answered < ITEMS;
}

if (form) {
  form.querySelectorAll('input[type="radio"]').forEach(radio => {
    radio.addEventListener('change', () => {
      const item = radio.closest('.tf-item');
      if (item) item.classList.add('answered');
      updateProgressLabel();
    });
  });

  form.addEventListener('submit', e => {
    e.preventDefault();
    const values = [];
    for (let i = 1; i <= ITEMS; i++) {
      const checked = form.querySelector(`input[name="i${i}"]:checked`);
      if (checked) values.push(parseInt(checked.value, 10));
    }
    if (values.length < ITEMS) return;

    const total = values.reduce((a, b) => a + b, 0);
    const avg = (total / ITEMS).toFixed(2);
    lastTotal = total;
    lastAvg = avg;

    showResults(total, avg);
  });
}

function showResults(total, avg) {
  if (!resultsPanel) return;

  const scoreDisplay = document.getElementById('scoreDisplay');
  const avgDisplay   = document.getElementById('avgDisplay');
  const dialFill     = document.getElementById('dialFill');
  const resultBand   = document.getElementById('resultBand');
  const bandLabel    = document.getElementById('bandLabel');

  resultsPanel.hidden = false;
  resultsPanel.scrollIntoView({ behavior: 'smooth', block: 'nearest' });

  // Animate score counter
  if (scoreDisplay) {
    const duration = 900;
    const start = performance.now();
    function step(now) {
      const progress = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      scoreDisplay.textContent = Math.round(eased * total);
      if (progress < 1) requestAnimationFrame(step);
      else scoreDisplay.textContent = total;
    }
    requestAnimationFrame(step);
  }

  if (avgDisplay) {
    setTimeout(() => { avgDisplay.textContent = avg; }, 950);
  }

  // Animate dial
  if (dialFill) {
    const pct = total / MAX_SCORE;
    const offset = CIRCUMFERENCE * (1 - pct);
    setTimeout(() => {
      dialFill.style.strokeDashoffset = offset;
      dialFill.style.stroke = getScoreColor(total);
    }, 120);
  }

  // Set band
  const band = getBand(total);
  if (resultBand && bandLabel) {
    bandLabel.textContent = band.label;
    resultBand.style.background = band.bg;
    resultBand.style.borderColor = band.border;
    bandLabel.style.color = band.color;
  }
}

function updateResultBandText() {
  if (!resultsPanel || resultsPanel.hidden) return;
  const band = getBand(lastTotal);
  const bandLabel = document.getElementById('bandLabel');
  if (bandLabel) {
    bandLabel.textContent = band.label;
    bandLabel.style.color = band.color;
  }
}

function getScoreColor(score) {
  if (score <= 10) return '#00c9a0';
  if (score <= 17) return '#f5a623';
  return '#e8503a';
}

function getBand(score) {
  const es = { low: 'Dependencia baja', mid: 'Dependencia moderada', high: 'Dependencia alta' };
  const en = { low: 'Low dependence', mid: 'Moderate dependence', high: 'High dependence' };
  const labels = currentLang === 'es' ? es : en;

  if (score <= 10) return { label: labels.low, bg: 'rgba(0,201,160,.1)', border: 'rgba(0,201,160,.3)', color: '#00c9a0' };
  if (score <= 17) return { label: labels.mid, bg: 'rgba(245,166,35,.1)', border: 'rgba(245,166,35,.3)', color: '#f5a623' };
  return { label: labels.high, bg: 'rgba(232,80,58,.1)', border: 'rgba(232,80,58,.3)', color: '#e8503a' };
}

// Retake
const retakeBtn = document.getElementById('retakeBtn');
if (retakeBtn) {
  retakeBtn.addEventListener('click', () => {
    if (resultsPanel) resultsPanel.hidden = true;
    if (form) form.reset();
    form && form.querySelectorAll('.tf-item').forEach(el => el.classList.remove('answered'));
    if (progressFill) progressFill.style.width = '0%';
    const dialFill = document.getElementById('dialFill');
    if (dialFill) { dialFill.style.strokeDashoffset = CIRCUMFERENCE; dialFill.style.stroke = ''; }
    updateProgressLabel();
    document.getElementById('test')?.scrollIntoView({ behavior: 'smooth' });
  });
}

// Reset
if (resetBtn) {
  resetBtn.addEventListener('click', () => {
    if (resultsPanel) resultsPanel.hidden = true;
    if (form) form.reset();
    form && form.querySelectorAll('.tf-item').forEach(el => el.classList.remove('answered'));
    if (progressFill) progressFill.style.width = '0%';
    const dialFill = document.getElementById('dialFill');
    if (dialFill) { dialFill.style.strokeDashoffset = CIRCUMFERENCE; dialFill.style.stroke = ''; }
    updateProgressLabel();
  });
}

// Copy result
const copyResultBtn = document.getElementById('copyResultBtn');
if (copyResultBtn) {
  copyResultBtn.addEventListener('click', () => {
    const score = document.getElementById('scoreDisplay')?.textContent || lastTotal;
    const avg   = document.getElementById('avgDisplay')?.textContent || lastAvg;
    const band  = document.getElementById('bandLabel')?.textContent || '';
    const text = currentLang === 'es'
      ? `Escala DIA — Resultado: ${score}/25 (promedio: ${avg}) — ${band}`
      : `DAI Scale — Result: ${score}/25 (average: ${avg}) — ${band}`;
    copyToClipboard(text);
  });
}

// ── Formal document tabs ─────────────────────────
const fTabES = document.getElementById('fTabES');
const fTabEN = document.getElementById('fTabEN');
const fES    = document.getElementById('fES');
const fEN    = document.getElementById('fEN');

function setFormalTab(lang) {
  if (!fTabES || !fTabEN || !fES || !fEN) return;
  const isES = lang === 'es';
  fTabES.classList.toggle('ftab--active', isES);
  fTabEN.classList.toggle('ftab--active', !isES);
  fTabES.setAttribute('aria-selected', String(isES));
  fTabEN.setAttribute('aria-selected', String(!isES));
  fES.hidden = !isES;
  fEN.hidden = isES;
}

fTabES?.addEventListener('click', () => setFormalTab('es'));
fTabEN?.addEventListener('click', () => setFormalTab('en'));

// ── Email tabs ───────────────────────────────────
const eTabES = document.getElementById('eTabES');
const eTabEN = document.getElementById('eTabEN');
const eES    = document.getElementById('eES');
const eEN    = document.getElementById('eEN');

function setEmailTab(lang) {
  if (!eTabES || !eTabEN || !eES || !eEN) return;
  const isES = lang === 'es';
  eTabES.classList.toggle('etab--active', isES);
  eTabEN.classList.toggle('etab--active', !isES);
  eTabES.setAttribute('aria-selected', String(isES));
  eTabEN.setAttribute('aria-selected', String(!isES));
  eES.hidden = !isES;
  eEN.hidden = isES;
}

eTabES?.addEventListener('click', () => setEmailTab('es'));
eTabEN?.addEventListener('click', () => setEmailTab('en'));

// ── Copy buttons (data-copy-from) ────────────────
document.querySelectorAll('.btn-copy[data-copy-from]').forEach(btn => {
  btn.addEventListener('click', () => {
    const id = btn.getAttribute('data-copy-from');
    const el = id ? document.getElementById(id) : null;
    if (el) copyToClipboard(el.innerText.trim());
  });
});

// ── Clipboard helper ─────────────────────────────
function copyToClipboard(text) {
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text)
      .then(showToast)
      .catch(() => fallbackCopy(text));
  } else {
    fallbackCopy(text);
  }
}

function fallbackCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.cssText = 'position:fixed;left:-9999px;top:-9999px;opacity:0;';
  document.body.appendChild(ta);
  ta.focus();
  ta.select();
  try { document.execCommand('copy'); showToast(); } catch (_) {}
  document.body.removeChild(ta);
}

const toastEl = document.getElementById('toast');
let toastTimer;
function showToast() {
  if (!toastEl) return;
  toastEl.textContent = currentLang === 'es' ? '¡Copiado al portapapeles!' : 'Copied to clipboard!';
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2500);
}

// ── Scroll reveal ─────────────────────────────────
const revealTargets = document.querySelectorAll(
  '.item-quote, .pm-cell, .rs-step, .tf-item, .pu-item, .cit-card, .contact-card, .sidebar-card, .sf-box, .ch-header'
);
revealTargets.forEach((el, i) => {
  el.classList.add('fade-up');
  el.style.transitionDelay = `${(i % 6) * 55}ms`;
});

const revealObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.classList.add('visible');
      revealObserver.unobserve(entry.target);
    }
  });
}, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });

revealTargets.forEach(el => revealObserver.observe(el));

// ── Active nav link ───────────────────────────────
const sections = document.querySelectorAll('section[id]');
const navLinks  = document.querySelectorAll('.nav-link');

const navObserver = new IntersectionObserver(entries => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      navLinks.forEach(link => {
        const isActive = link.getAttribute('href') === `#${entry.target.id}`;
        link.style.color = isActive ? 'var(--amber)' : '';
      });
    }
  });
}, { rootMargin: '-60px 0px -70% 0px' });

sections.forEach(s => navObserver.observe(s));

// ── Init ──────────────────────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  setLanguage('es');
  setFormalTab('es');
  setEmailTab('es');
  updateProgressLabel();
});
