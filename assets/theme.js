// Light/dark toggle, remembered across pages. Loaded in <head> to avoid a flash.
{
  const root = document.documentElement, KEY = 'ff:theme';
  let t = null;
  try { t = localStorage.getItem(KEY); } catch (e) {}
  if (t) root.dataset.theme = t;
  const cur = () => root.dataset.theme || (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  addEventListener('DOMContentLoaded', () => {
    const b = document.createElement('button');
    b.type = 'button'; b.id = 'theme';
    const label = () => { b.textContent = cur() === 'dark' ? 'Light theme' : 'Dark theme'; };
    b.onclick = () => {
      root.dataset.theme = cur() === 'dark' ? 'light' : 'dark';
      try { localStorage.setItem(KEY, root.dataset.theme); } catch (e) {}
      label();
    };
    label();
    document.querySelector('header .in')?.append(b);
  });
}
