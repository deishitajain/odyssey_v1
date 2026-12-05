const canonical = document.querySelector('link[rel="canonical"]')?.href;
const privacyRequested = navigator.globalPrivacyControl || navigator.doNotTrack === '1' || window.doNotTrack === '1';

if (canonical && location.protocol === 'https:' && location.origin === new URL(canonical).origin && !privacyRequested) {
  startAnalytics();
}

function startAnalytics() {
  let available = true;
  window.va ||= (...args) => { (window.vaq ??= []).push(args); };
  const script = document.createElement('script');
  script.defer = true;
  script.src = '/_vercel/insights/script.js';
  script.addEventListener('error', () => {
    available = false;
    window.vaq = [];
  });
  document.head.append(script);

  const story = document.querySelector('[data-world]');
  if (!story) return;
  const world = story.dataset.world;
  const track = (name, data) => {
    if (available) window.va('event', { name, data: { world, ...data } });
  };
  story.addEventListener('click', event => {
    const role = event.target.closest('a[data-world-role]')?.dataset.worldRole;
    if (role) track('World role click', { role });
  });

  const markers = Array.from(story.querySelectorAll('[data-world-chapter]'));
  if (!markers.length || !('IntersectionObserver' in window)) return;
  const finalMarker = markers.at(-1);
  const reached = new Set();
  const observer = new window.IntersectionObserver(entries => {
    for (const { isIntersecting, target } of entries) {
      if (!isIntersecting || reached.has(target)) continue;
      reached.add(target);
      observer.unobserve(target);
      if (target === finalMarker) track('World final chapter reached', { chapter: target.dataset.worldChapter });
      if (reached.size === markers.length) track('World all chapters reached');
    }
  }, { threshold: 1 });
  for (const marker of markers) observer.observe(marker);
}
