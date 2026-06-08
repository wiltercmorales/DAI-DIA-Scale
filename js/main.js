'use strict';

/* ===================================================
   DAI / DIA Scale — Main Script
   =================================================== */

// --- Language system ---
let currentLang = 'es';

const langToggleBtn = document.getElementById('langToggle');

function setLanguage(lang) {
  currentLang = lang;
  document.documentElement.lang = lang;
  langToggleBtn.setAttribute('aria-pressed', lang === 'en' ? 'true' : 'false');
  langToggleBtn.setAttribute('aria-label', lang === 'es' ? 'Cambiar idioma a inglés' : 'Change language to Spanish');

  document.querySelectorAll('[data-es]').forEach(el => {
    const text = el.getAttribute(`data-${lang}`);
    if (text) el.textContent = text;
  });

  // Update aria-labels on Likert radio inputs
  const labels = {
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
  document.querySelectorAll('.likert-option input[type="radio"]').forEach(input => {
    const val = parseInt(input.value, 10);
    input.setAttribute('aria-label', labels[lang][val - 1]);
  });

  // Update nav links text
  document.querySelectorAll('.nav-links a[data-es], .mobile-menu a[data-es], .footer-nav a[data-es]')
    .forEach(el => {
      const text = el.getAttribute(`data-${lang}`);
      if (text) el.textContent = text;
    });

  // Update progress label
  updateProgressLabel();
}

langToggleBtn.addEventListener('click', () => {
  setLanguage(currentLang === 'es' ? 'en' : 'es');
});

// --- Mobile menu ---
const menuToggle = document.getElementById('menuToggle');
const mobileMenu = document.getElementById('mobileMenu');

menuToggle.addEventListener('click', () => {
  const isOpen = menuToggle.getAttribute('aria-expanded') === 'true';
  menuToggle.setAttribute('aria-expanded', !isOpen);
  mobileMenu.hidden = isOpen;
});

// Close mobile menu when clicking a link
mobileMenu.querySelectorAll('a').forEach(link => {
  link.addEventListener('click', () => {
    menuToggle.setAttribute('aria-expanded', 'false');
    mobileMenu.hidden = true;
  });
});

// --- Scale form ---
const form = document.getElementById('scaleForm');
const submitBtn = document.getElementById('submitBtn');
const progressFill = document.getElementById('progressFill');
const progressLabel = document.getElementById('progressLabel');
const resultsDiv = document.getElementById('results');
const scoreDisplay = document.getElementById('scoreDisplay');
const avgDisplay = document.getElementById('avgDisplay');
const resultBand = document.getElementById('resultBand');
const bandLabel = document.getElementById('bandLabel');
const dialFill = document.getElementById('dialFill');

const ITEMS = 5;
const MAX_SCORE = 25;
// Circumference for r=50: 2*PI*50 ≈ 314.16
const CIRCUMFERENCE = 314.16;

function getAnswered() {
  let count = 0;
  for (let i = 1; i <= ITEMS; i++) {
    if (form.querySelector(`input[name="item${i}"]:checked`)) count++;
  }
  return count;
}

function updateProgressLabel() {
  const answered = getAnswered();
  const text = currentLang === 'es'
    ? `${answered} de ${ITEMS} respondidos`
    : `${answered} of ${ITEMS} answered`;
  progressLabel.textContent = text;

  const pct = (answered / ITEMS) * 100;
  progressFill.style.width = `${pct}%`;
  progressFill.closest('[role="progressbar"]').setAttribute('aria-valuenow', answered);
}

// Listen to radio changes
form.querySelectorAll('input[type="radio"]').forEach(radio => {
  radio.addEventListener('change', () => {
    const card = radio.closest('.item-card');
    card.classList.add('answered');
    updateProgressLabel();
    const answered = getAnswered();
    submitBtn.disabled = answered < ITEMS;
  });
});

// Form submission
form.addEventListener('submit', e => {
  e.preventDefault();
  const values = [];
  for (let i = 1; i <= ITEMS; i++) {
    const checked = form.querySelector(`input[name="item${i}"]:checked`);
    if (checked) values.push(parseInt(checked.value, 10));
  }

  const total = values.reduce((a, b) => a + b, 0);
  const avg = (total / ITEMS).toFixed(2);

  // Animate score
  animateScore(total, avg);

  // Show results
  resultsDiv.hidden = false;
  resultsDiv.scrollIntoView({ behavior: 'smooth', block: 'start' });
});

function animateScore(total, avg) {
  scoreDisplay.textContent = '0';
  avgDisplay.textContent = '—';

  // Animate number
  const duration = 1000;
  const start = performance.now();
  function step(now) {
    const elapsed = now - start;
    const progress = Math.min(elapsed / duration, 1);
    const eased = 1 - Math.pow(1 - progress, 3);
    const current = Math.round(eased * total);
    scoreDisplay.textContent = current;
    if (progress < 1) requestAnimationFrame(step);
    else {
      scoreDisplay.textContent = total;
      avgDisplay.textContent = avg;
    }
  }
  requestAnimationFrame(step);

  // Animate dial
  const pct = total / MAX_SCORE;
  const offset = CIRCUMFERENCE - (pct * CIRCUMFERENCE);
  setTimeout(() => {
    dialFill.style.strokeDashoffset = offset;
    // Set gradient color based on score
    dialFill.style.stroke = getScoreColor(total);
  }, 100);

  // Set band
  const band = getBand(total);
  bandLabel.textContent = band.label;
  resultBand.style.background = band.bg;
  resultBand.style.borderColor = band.border;
  bandLabel.style.color = band.color;
}

function getScoreColor(score) {
  if (score <= 10) return '#2d9c8a';
  if (score <= 17) return '#d4a843';
  return '#e05c4b';
}

function getBand(score) {
  const es = {
    low:    'Dependencia baja',
    mid:    'Dependencia moderada',
    high:   'Dependencia alta'
  };
  const en = {
    low:    'Low dependence',
    mid:    'Moderate dependence',
    high:   'High dependence'
  };
  const labels = currentLang === 'es' ? es : en;

  if (score <= 10) return {
    label: labels.low,
    bg: 'rgba(45, 156, 138, 0.12)',
    border: 'rgba(45, 156, 138, 0.3)',
    color: '#2d9c8a'
  };
  if (score <= 17) return {
    label: labels.mid,
    bg: 'rgba(212, 168, 67, 0.12)',
    border: 'rgba(212, 168, 67, 0.3)',
    color: '#d4a843'
  };
  return {
    label: labels.high,
    bg: 'rgba(224, 92, 75, 0.12)',
    border: 'rgba(224, 92, 75, 0.3)',
    color: '#e05c4b'
  };
}

// Retake button
document.getElementById('retakeBtn').addEventListener('click', () => {
  resultsDiv.hidden = true;
  form.reset();
  form.querySelectorAll('.item-card').forEach(c => c.classList.remove('answered'));
  submitBtn.disabled = true;
  progressFill.style.width = '0%';
  progressFill.closest('[role="progressbar"]').setAttribute('aria-valuenow', 0);
  updateProgressLabel();
  dialFill.style.strokeDashoffset = CIRCUMFERENCE;
  document.getElementById('test').scrollIntoView({ behavior: 'smooth' });
});

// Reset button
document.getElementById('resetBtn').addEventListener('click', () => {
  resultsDiv.hidden = true;
  form.querySelectorAll('.item-card').forEach(c => c.classList.remove('answered'));
  submitBtn.disabled = true;
  progressFill.style.width = '0%';
  progressFill.closest('[role="progressbar"]').setAttribute('aria-valuenow', 0);
  updateProgressLabel();
  dialFill.style.strokeDashoffset = CIRCUMFERENCE;
});

// Copy result
document.getElementById('copyResultBtn').addEventListener('click', () => {
  const total = parseInt(scoreDisplay.textContent, 10);
  const avg = avgDisplay.textContent;
  const band = bandLabel.textContent;
  const text = currentLang === 'es'
    ? `Escala DIA — Resultado: ${total}/25 (promedio: ${avg}) — ${band}`
    : `DAI Scale — Result: ${total}/25 (average: ${avg}) — ${band}`;
  copyToClipboard(text);
});

// --- Copy buttons ---
document.querySelectorAll('.copy-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const type = btn.dataset.copy;
    let textEl;
    // Map copy targets to their container elements
    const targets = {
      apa:      'apa-text',
      journal:  'journal-text',
      formalES: 'formalESText',
      formalEN: 'formalENText',
      emailES:  'emailESText',
      emailEN:  'emailENText',
    };
    const id = targets[type];
    if (id) {
      textEl = document.getElementById(id);
      copyToClipboard(textEl ? textEl.innerText.trim() : '');
    }
  });
});

// --- Email tabs ---
const emailTabs = document.querySelectorAll('.etab');
emailTabs.forEach(tab => {
  tab.addEventListener('click', () => {
    const target = tab.getAttribute('aria-controls');
    emailTabs.forEach(t => {
      t.classList.remove('etab--active');
      t.setAttribute('aria-selected', 'false');
    });
    tab.classList.add('etab--active');
    tab.setAttribute('aria-selected', 'true');
    document.querySelectorAll('.email-panel').forEach(panel => {
      panel.hidden = panel.id !== target;
    });
  });
});

// --- Clipboard helper ---
function copyToClipboard(text) {
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text).then(() => showToast()).catch(() => fallbackCopy(text));
  } else {
    fallbackCopy(text);
  }
}

function fallbackCopy(text) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.style.cssText = 'position:fixed;left:-9999px;top:-9999px;';
  document.body.appendChild(ta);
  ta.focus();
  ta.select();
  try { document.execCommand('copy'); showToast(); } catch {}
  document.body.removeChild(ta);
}

const toastEl = document.getElementById('toast');
let toastTimer;

function showToast() {
  const msg = currentLang === 'es' ? '¡Copiado al portapapeles!' : 'Copied to clipboard!';
  toastEl.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 2500);
}

// --- Scroll reveal ---
const revealEls = document.querySelectorAll('.section-header, .item-card, .psycho-card, .about-grid, .citation-card, .contact-card, .structure-note, .instr-card, .tip-card, .ll-item, .scoring-box, .perm-notice-big, .formal-doc, .use-item, .email-response-section');

revealEls.forEach(el => el.classList.add('reveal'));

const observer = new IntersectionObserver(
  entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.classList.add('visible');
        observer.unobserve(entry.target);
      }
    });
  },
  { threshold: 0.12, rootMargin: '0px 0px -40px 0px' }
);

revealEls.forEach(el => observer.observe(el));

// Stagger psycho cards
document.querySelectorAll('.psycho-card').forEach((card, i) => {
  card.style.transitionDelay = `${i * 60}ms`;
});

// --- Active nav link on scroll ---
const sections = document.querySelectorAll('section[id]');
const navLinks = document.querySelectorAll('.nav-links a');

const navObserver = new IntersectionObserver(
  entries => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        navLinks.forEach(link => {
          link.style.color = '';
          if (link.getAttribute('href') === `#${entry.target.id}`) {
            link.style.color = 'var(--gold)';
          }
        });
      }
    });
  },
  { rootMargin: `-${getComputedStyle(document.documentElement).getPropertyValue('--nav-h')} 0px -60% 0px` }
);

sections.forEach(s => navObserver.observe(s));

// --- Nav shadow on scroll ---
const siteHeader = document.querySelector('.site-header');
window.addEventListener('scroll', () => {
  if (window.scrollY > 20) {
    siteHeader.style.boxShadow = '0 1px 40px rgba(0,0,0,0.4)';
  } else {
    siteHeader.style.boxShadow = '';
  }
}, { passive: true });

// --- SVG gradient for dial ---
(function injectDialGradient() {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('width', '0');
  svg.setAttribute('height', '0');
  svg.style.position = 'absolute';
  svg.innerHTML = `
    <defs>
      <linearGradient id="dialGrad" x1="0%" y1="0%" x2="100%" y2="0%">
        <stop offset="0%" style="stop-color:#2d9c8a" />
        <stop offset="50%" style="stop-color:#d4a843" />
        <stop offset="100%" style="stop-color:#e05c4b" />
      </linearGradient>
    </defs>`;
  document.body.prepend(svg);
})();

// --- Init ---
updateProgressLabel();
