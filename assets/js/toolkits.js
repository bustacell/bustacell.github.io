// GitHub release pages remain usable when the API is unavailable.
for (const link of document.querySelectorAll('[data-zip]')) {
  const repo = link.dataset.zip + '-ai-toolkit';
  fetch('https://api.github.com/repos/bustacell/' + repo + '/releases/latest')
    .then(response => response.ok ? response.json() : null)
    .then(release => {
      const zip = release?.assets.find(asset => asset.name.endsWith('.zip'));
      if (!zip) return;
      link.href = zip.browser_download_url;
      link.textContent = 'ZIP ' + release.tag_name + ' ↓';
      const other = document.querySelector('#start a[href$="/releases/latest"]');
      if (other) other.href = link.href;
    }).catch(() => {});
}

for (const link of document.querySelectorAll('[data-film]')) {
  link.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const player = document.createElement('iframe');
    player.src = 'https://www.youtube-nocookie.com/embed/' + link.dataset.film + '?autoplay=1';
    player.title = link.getAttribute('aria-label');
    player.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
    link.replaceWith(player);
    player.focus();
  });
}

const plans = document.querySelectorAll('[data-plan]');
for (const button of plans) {
  button.addEventListener('click', () => {
    const preview = document.querySelector('[data-preview]');
    preview.src = new URL('../' + button.dataset.plan + '.svg', preview.src);
    preview.alt = button.textContent + ' floor plan';
    document.querySelector('[data-atlas]').hash = 'map=' + button.dataset.plan.split('/')[0];
    plans.forEach(option => option.setAttribute('aria-pressed', String(option === button)));
  });
}

for (const button of document.querySelectorAll('[data-copy]')) {
  button.addEventListener('click', async () => {
    const code = document.getElementById(button.dataset.copy);
    try {
      await navigator.clipboard.writeText(code.textContent);
      button.textContent = 'Copied';
    } catch {
      window.getSelection().selectAllChildren(code);
      button.textContent = 'Select & copy';
    }
    setTimeout(() => button.textContent = 'Copy', 2000);
  });
}
