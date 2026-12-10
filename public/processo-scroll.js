(() => {
  'use strict';
  function init() {
    const root = document.querySelector('#experiencia.xp-story');
    if (!root) return;
    const steps = [...root.querySelectorAll('.xp-step')];
    const bars = [...root.querySelectorAll('.xp-meter i')];
    const shell = root.querySelector('.xp-shell');
    const wrap = root.querySelector('.xp-wrap');
    const query = matchMedia('(min-width:769px) and (min-height:640px) and (prefers-reduced-motion:no-preference)');
    let frame = 0;
    let pinned = false;
    let current = -1;
    function paint() {
      frame = 0;
      let next = 0;
      if (pinned) {
        const box = root.getBoundingClientRect();
        const travel = Math.max(1, box.height - shell.offsetHeight);
        next = Math.min(3, Math.max(0, Math.floor(-box.top * 4 / travel)));
      } else {
        steps.forEach((step, i) => {
          if (step.getBoundingClientRect().top <= innerHeight * .55) next = i;
        });
      }
      if (current === next) return;
      current = next;
      steps.forEach((step, i) => {
        step.classList.toggle('xp-current', i === next);
        if (i === next) step.setAttribute('aria-current', 'step');
        else step.removeAttribute('aria-current');
      });
      bars.forEach((bar, i) => bar.classList.toggle('xp-lit', i <= next));
    }
    function queue() {
      if (!frame) frame = requestAnimationFrame(paint);
    }
    function fit() {
      pinned = query.matches;
      root.classList.toggle('xp-pinned', pinned);
      if (pinned) {
        const style = getComputedStyle(shell);
        const space = shell.clientHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom);
        const tallest = Math.max(wrap.offsetHeight, ...steps.map(step => step.querySelector('.xp-board').offsetHeight));
        if (tallest > space) {
          pinned = false;
          root.classList.remove('xp-pinned');
        }
      }
      queue();
    }
    addEventListener('scroll', queue, {passive:true});
    addEventListener('resize', fit, {passive:true});
    addEventListener('pageshow', fit);
    query.addEventListener('change', fit);
    if (document.fonts) document.fonts.ready.then(fit);
    fit();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init, {once:true});
  else init();
})();
