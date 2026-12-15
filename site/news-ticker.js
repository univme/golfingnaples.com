(() => {
  const section = document.querySelector('.newswire');
  if (!section) return;
  const link = section.querySelector('[data-news-link]');
  const src = section.querySelector('[data-news-source]');
  const time = section.querySelector('time');
  const count = section.querySelector('[data-news-count]');
  const controls = section.querySelector('.newswire-controls');
  const teaser = document.querySelector('[data-news-teaser]');
  const play = section.querySelector('[data-news-play]');
  const status = section.querySelector('[data-news-status]');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const domains = new Map([['GOLF.com', new Set(['golf.com','www.golf.com'])],['GoEuroGolf',new Set(['goeurogolf.com','www.goeurogolf.com'])]]);
  let items = [], index = 0, paused = reduced.matches, visible = false;
  const dateFormat = new Intl.DateTimeFormat('en-US', {timeZone:'America/New_York', month:'short', day:'numeric'});
  function valid(item) {
    try {
      const url = new URL(item.url), when = Date.parse(item.published), now = Date.now();
      return typeof item.title === 'string' && item.title.trim() && item.title.length <= 220 &&
        Number.isFinite(when) && now - 7*864e5 <= when && when <= now+30e4 &&
        url.protocol === 'https:' && !url.username && !url.password && !url.port &&
        domains.get(item.source)?.has(url.hostname);
    } catch { return false; }
  }
  function render(announce = false) {
    const item = items[index];
    link.href = item.url;
    link.textContent = item.title;
    link.title = item.title;
    src.textContent = item.source;
    time.hidden = false;
    time.dateTime = item.published;
    time.textContent = dateFormat.format(new Date(item.published));
    count.textContent = String(index + 1).padStart(2,'0') + ' / ' + String(items.length).padStart(2,'0');
    if (announce) status.textContent = 'Headline ' + (index+1) + ' of ' + items.length + ': ' + item.title;
  }
  function shift(by, announce) { index = (index + by + items.length) % items.length; render(announce); }
  function setPaused(value) {
    paused = value;
    play.textContent = paused ? 'Play' : 'Pause';
    play.setAttribute('aria-label', paused ? 'Play headline rotation' : 'Pause headline rotation');
  }
  fetch('/api/golf_news', {signal: AbortSignal.timeout(9000)}).then(r => {
    if (!r.ok) throw new Error('News unavailable');
    return r.json();
  }).then(payload => {
    items = Array.isArray(payload.items) ? payload.items.filter(valid).slice(0,8) : [];
    if (!items.length) return;
    if (teaser) teaser.textContent = items[0].title;
    render();
    if (items.length === 1) return;
    controls.hidden = false;
    count.hidden = false;
    setPaused(paused);
    section.querySelector('[data-news-prev]').addEventListener('click', () => { setPaused(true); shift(-1, true); });
    section.querySelector('[data-news-next]').addEventListener('click', () => { setPaused(true); shift(1, true); });
    play.addEventListener('click', () => setPaused(!paused));
    reduced.addEventListener?.('change', event => { if (event.matches) setPaused(true); });
    if ('IntersectionObserver' in window) new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }, {threshold:.25}).observe(section);
    setInterval(() => {
      if (!paused && visible && !document.hidden && !section.matches(':hover') && !section.contains(document.activeElement)) shift(1, false);
    }, 10000);
  }).catch(() => { /* Keep the direct publisher fallback usable. */ });
})();
