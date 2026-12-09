(() => {
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const videos = [...document.querySelectorAll('video')];
  if (!('IntersectionObserver' in window)) return;
  const state = new Map(videos.map(video => [video, { visible: false, paused: false, manual: false }]));
  const load = video => {
    const source = video.querySelector('source');
    if (!source.hasAttribute('src')) {
      source.src = source.dataset.src;
      video.load();
    }
  };
  const sync = video => {
    const s = state.get(video);
    if (s.visible && !document.hidden && !s.paused && (!reducedMotion.matches || s.manual)) {
      load(video);
      video.play().catch(() => {});
    } else video.pause();
  };
  const nearby = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting && !reducedMotion.matches) load(target);
    }
  }, { rootMargin: '300px' });
  const visible = new IntersectionObserver(entries => {
    for (const { target, isIntersecting, intersectionRatio } of entries) {
      state.get(target).visible = isIntersecting && intersectionRatio > 0;
      sync(target);
    }
  }, { threshold: [0, 0.01] });
  for (const video of videos) {
    video.muted = true;
    const button = video.closest('figure').querySelector('button');
    const caption = video.closest('figure').querySelector('figcaption').textContent;
    button.hidden = false;
    const update = () => {
      button.textContent = video.paused ? 'Play video' : 'Pause video';
      button.setAttribute('aria-label', `${video.paused ? 'Play' : 'Pause'} ${caption}`);
    };
    video.addEventListener('play', update);
    video.addEventListener('pause', update);
    button.addEventListener('click', () => {
      const s = state.get(video);
      s.paused = !video.paused;
      s.manual = !s.paused;
      if (s.paused) video.pause();
      else { load(video); video.play().catch(update); }
    });
    nearby.observe(video);
    visible.observe(video);
  }
  reducedMotion.addEventListener('change', () => {
    for (const video of videos) {
      state.get(video).manual = false;
      if (reducedMotion.matches) {
        video.pause();
        video.querySelector('source').removeAttribute('src');
        video.load();
      } else sync(video);
    }
  });
  document.addEventListener('visibilitychange', () => videos.forEach(sync));
})();
