(() => {
  // Runs before the first paint. GitHub Pages may answer over http; move to https when that is the published address.
  const canonical = document.querySelector('link[rel=canonical]');
  if (location.protocol === 'http:' && canonical && new URL(canonical.href).origin === `https://${location.host}`) {
    location.replace(location.href.replace(/^http:/, 'https:'));
  }
  try {
    const theme = localStorage.getItem('peeklets:theme');
    if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;
  } catch { /* storage blocked */ }
})();
