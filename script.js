/* ==========================================================
   script.js
   Part 1: the particle background (drawn on a <canvas>)
   Part 2: the copy buttons
   No libraries needed, this is all plain JavaScript.
   ========================================================== */

/* ---------- 1. PARTICLE BACKGROUND ---------- */
const canvas = document.getElementById('particles');
const ctx = canvas.getContext('2d');   // "ctx" is our pen for drawing on the canvas

const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');

let width = 0;
let height = 0;
let particles = [];
let color = '255, 255, 255';    // particle colour as "red, green, blue"
const mouse = { x: -9999, y: -9999 };

// White particles on the dark theme, near-black on the light theme
function updateColor() {
  color = darkQuery.matches ? '255, 255, 255' : '9, 9, 11';
  if (reduceMotion) draw();     // no animation loop running, so redraw once
}
darkQuery.addEventListener('change', updateColor);

// Make a single particle at (x, y). Pass a speed to launch it outwards.
function makeParticle(x, y, burst) {
  const angle = Math.random() * Math.PI * 2;
  const speed = burst ? 2 + Math.random() * 3 : 0.1 + Math.random() * 0.35;
  return {
    x: x,
    y: y,
    vx: Math.cos(angle) * speed,
    vy: Math.sin(angle) * speed,
    r: 1 + Math.random() * 1.6,
    extra: !!burst            // particles from clicks are "extra" and get removed later
  };
}

// Size the canvas to the screen (and make it sharp on high-resolution screens)
function resize() {
  const dpr = window.devicePixelRatio || 1;
  width = window.innerWidth;
  height = window.innerHeight;
  canvas.width = width * dpr;
  canvas.height = height * dpr;
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // More particles on bigger screens, but never too many
  const count = Math.max(35, Math.min(110, Math.round((width * height) / 14000)));
  particles = [];
  for (let i = 0; i < count; i++) {
    particles.push(makeParticle(Math.random() * width, Math.random() * height, false));
  }
  if (reduceMotion) draw();
}

// Move every particle a tiny bit
function update() {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];

    // Gently push particles away from the mouse
    const dx = p.x - mouse.x;
    const dy = p.y - mouse.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 110 && dist > 0) {
      p.vx += (dx / dist) * 0.06;
      p.vy += (dy / dist) * 0.06;
    }

    p.x += p.vx;
    p.y += p.vy;

    // Bounce off the screen edges
    if (p.x < 0 || p.x > width)  p.vx *= -1;
    if (p.y < 0 || p.y > height) p.vy *= -1;

    // Slow down fast particles (from clicks) until they drift calmly
    const speed = Math.hypot(p.vx, p.vy);
    if (speed > 0.5) { p.vx *= 0.97; p.vy *= 0.97; }
  }

  // Keep the total number sensible: drop the oldest click particles if there are too many
  while (particles.length > 220) {
    const index = particles.findIndex(function (p) { return p.extra; });
    if (index === -1) break;
    particles.splice(index, 1);
  }
}

// Draw the dots and the thin lines between dots that are close together
function draw() {
  ctx.clearRect(0, 0, width, height);

  for (let i = 0; i < particles.length; i++) {
    const a = particles[i];

    for (let j = i + 1; j < particles.length; j++) {
      const b = particles[j];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      if (dist < 120) {
        ctx.strokeStyle = 'rgba(' + color + ',' + (0.14 * (1 - dist / 120)) + ')';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(a.x, a.y);
        ctx.lineTo(b.x, b.y);
        ctx.stroke();
      }
    }

    ctx.fillStyle = 'rgba(' + color + ', 0.55)';
    ctx.beginPath();
    ctx.arc(a.x, a.y, a.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

// The animation loop: update, draw, repeat (about 60 times per second)
function loop() {
  update();
  draw();
  requestAnimationFrame(loop);
}

// Mouse and touch: track where the pointer is
window.addEventListener('pointermove', function (event) {
  mouse.x = event.clientX;
  mouse.y = event.clientY;
});
window.addEventListener('pointerleave', function () { mouse.x = mouse.y = -9999; });

// Clicking anywhere (except on links and buttons) makes a burst of new particles
// and pushes the nearby ones away.
window.addEventListener('pointerdown', function (event) {
  if (reduceMotion) return;
  if (event.target.closest('a, button')) return;

  const x = event.clientX;
  const y = event.clientY;

  particles.forEach(function (p) {
    const dx = p.x - x;
    const dy = p.y - y;
    const dist = Math.hypot(dx, dy);
    if (dist < 170 && dist > 0) {
      p.vx += (dx / dist) * 3;
      p.vy += (dy / dist) * 3;
    }
  });
  for (let i = 0; i < 10; i++) particles.push(makeParticle(x, y, true));
});

window.addEventListener('resize', resize);
updateColor();
resize();
if (!reduceMotion) loop();    // people who prefer less motion get still particles

/* ---------- 2. COPY BUTTONS (Discord ID and email) ---------- */
const toast = document.getElementById('toast');
let toastTimer;

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(function () { toast.classList.remove('show'); }, 1800);
}

// Backup way to copy, for browsers that don't support navigator.clipboard
function fallbackCopy(text) {
  const box = document.createElement('textarea');
  box.value = text;
  box.style.position = 'fixed';
  box.style.opacity = '0';
  document.body.appendChild(box);
  box.select();
  document.execCommand('copy');
  document.body.removeChild(box);
}

document.querySelectorAll('.copy-btn').forEach(function (btn) {
  btn.addEventListener('click', function () {
    const text = btn.dataset.copy;
    const done = function () { showToast(btn.dataset.name + ' copied'); };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(done, function () { fallbackCopy(text); done(); });
    } else {
      fallbackCopy(text);
      done();
    }
  });
});

/* ---------- 3. NAVBAR, ACTIVE LINK AND SCROLL REVEAL ---------- */
const nav = document.getElementById('nav');
const burger = document.getElementById('burger');
const menu = document.getElementById('menu');
const menuLinks = Array.from(menu.querySelectorAll('a'));

// The navbar gets a blurred background once you scroll down a little
function onScroll() { nav.classList.toggle('scrolled', window.scrollY > 20); }
window.addEventListener('scroll', onScroll, { passive: true });
onScroll();

// Open or close the phone menu
function setMenu(open) {
  menu.classList.toggle('open', open);
  burger.setAttribute('aria-expanded', String(open));
  burger.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  burger.querySelector('i').className = open ? 'fa-solid fa-xmark' : 'fa-solid fa-bars';
}
burger.addEventListener('click', function () { setMenu(!menu.classList.contains('open')); });
menuLinks.forEach(function (link) { link.addEventListener('click', function () { setMenu(false); }); });
document.addEventListener('keydown', function (event) { if (event.key === 'Escape') setMenu(false); });
document.addEventListener('click', function (event) { if (!nav.contains(event.target)) setMenu(false); });
window.matchMedia('(min-width: 768px)').addEventListener('change', function (event) {
  if (event.matches) setMenu(false);   // the screen got wide, so close the phone menu
});

// Highlight the link of the section you are currently reading
if ('IntersectionObserver' in window) {
  const spy = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (!entry.isIntersecting) return;
      menuLinks.forEach(function (link) {
        const active = link.getAttribute('href') === '#' + entry.target.id;
        link.classList.toggle('active', active);
        if (active) link.setAttribute('aria-current', 'true'); else link.removeAttribute('aria-current');
      });
    });
  }, { rootMargin: '-45% 0px -50% 0px' });   // watches a thin line across the middle of the screen
  menuLinks.forEach(function (link) {
    const section = document.querySelector(link.getAttribute('href'));
    if (section) spy.observe(section);
  });
}

// Fade items in as they scroll into view (items start hidden only when JavaScript is on)
const reveals = document.querySelectorAll('.reveal');
if ('IntersectionObserver' in window && !reduceMotion) {
  const reveal = new IntersectionObserver(function (entries, observer) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) { entry.target.classList.add('in'); observer.unobserve(entry.target); }
    });
  }, { threshold: 0.12 });
  reveals.forEach(function (el) { reveal.observe(el); });
} else {
  reveals.forEach(function (el) { el.classList.add('in'); });
}