/* Forest Friends. Choose on every launch, then build only the chosen world. */
(function () {
  'use strict';
  const title = document.getElementById('title'), home = document.getElementById('homeBtn');
  if (window.isSecureContext && 'serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  home.addEventListener('click', () => location.reload());
  title.addEventListener('click', e => {
    const button = e.target.closest('[data-player]');
    if (!button || title.inert) return;
    title.inert = true;
    try {
      UF.startGame(button.dataset.player);
      home.hidden = false;
    } catch (error) {
      console.error(error);
      document.getElementById('problem').hidden = false;
    }
  });
})();
