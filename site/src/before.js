// Runs inside the same closure as the report script, before it.
// The report assumes it owns the window. These few lines give it a frame inside a page instead.
const stage = document.getElementById('stage'), below = document.getElementById('below'), pageTitle = document.title;
const copy = ['title', 'line', 'facts', 'period'].map(id => [document.getElementById(id), [...document.getElementById(id).childNodes]]);

// The report reads these names as if they were window sizes.
let innerWidth = stage.clientWidth, innerHeight = stage.clientHeight;
addEventListener('resize', e => { // a phone hiding its address bar resizes the window but not the stage
  if (stage.clientWidth === innerWidth && stage.clientHeight === innerHeight) return e.stopImmediatePropagation();
  innerWidth = stage.clientWidth; innerHeight = stage.clientHeight;
});

// No drawing while the cemetery is scrolled out of sight.
let onScreen = true, parked = null;
const requestAnimationFrame = f => onScreen ? window.requestAnimationFrame(f) : (parked = f);
new IntersectionObserver(([e]) => { onScreen = e.isIntersecting; if (onScreen && parked) { const f = parked; parked = null; window.requestAnimationFrame(f); } }).observe(stage);

// The wheel scrolls the page. Sideways, or with Shift, it walks the cemetery.
addEventListener('wheel', e => { if (!stage.contains(e.target) || Math.abs(e.deltaX) <= Math.abs(e.deltaY)) e.stopImmediatePropagation(); }, { capture: true, passive: true });

// The page keeps its own keys, except inside the list of stones. Left and right also work while nothing has focus.
addEventListener('keydown', e => {
  if (e.key === 'Escape' || document.getElementById('stones').contains(e.target)) return;
  const idle = e.target === document.body && scrollY < stage.clientHeight / 2;
  if (!(idle && (e.key === 'ArrowLeft' || e.key === 'ArrowRight'))) e.stopImmediatePropagation();
}, true);
