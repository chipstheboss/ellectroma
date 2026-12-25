/*
 * Sets dark mode before the page is drawn, so it never flashes white. A file of
 * its own because our security policy refuses scripts written in the HTML.
 * Same rule as src/theme.ts. After a change, raise ?v= in index.html: browsers keep this file. The admin has no dark mode.
 */
(function () {
  var saved = null
  try {
    saved = localStorage.getItem('theme')
  } catch {
    // Private browsing: follow the device.
  }
  var dark = saved ? saved === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches
  if (dark && !/^\/admin(\/|$)/.test(location.pathname)) document.documentElement.classList.add('dark')
})()
