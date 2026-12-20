const FALLBACK = {
  light: { bg: '#f5f7fa', fg: '#12151a', line: '#dce1eb', accent: '#245cf5' },
  dark: { bg: '#101317', fg: '#f5f7fa', line: '#22262e', accent: '#6ca0ff' },
};

/** Theme colours for the WebGL stage, read from the CSS custom properties. */
export function readPalette() {
  const root = document.documentElement;
  const theme = root.dataset.theme === 'dark' ? 'dark' : 'light';
  const style = getComputedStyle(root);
  const read = (name) => style.getPropertyValue(`--${name}`).trim() || FALLBACK[theme][name];
  return { theme, bg: read('bg'), fg: read('fg'), line: read('line'), accent: read('accent') };
}
