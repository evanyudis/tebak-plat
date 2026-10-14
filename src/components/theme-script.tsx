/**
 * Inline script that runs before React hydration to prevent flash of wrong theme.
 * Reads the color-mode from localStorage and applies data-theme + .dark class immediately.
 */
export function ThemeScript() {
  const script = `
(function() {
  try {
    var mode = localStorage.getItem('color-mode');
    var isDark;
    if (mode === 'dark') {
      isDark = true;
    } else if (mode === 'light') {
      isDark = false;
    } else {
      isDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    }
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    if (isDark) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  } catch(e) {}
})();
`;

  return <script dangerouslySetInnerHTML={{ __html: script }} />;
}
