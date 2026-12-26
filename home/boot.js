// First thing on the home page, before anything is drawn. Everyone gets this page at the plain
// root now, signed in or not (web/nginx.conf.template), but the app lives at that address too:
// its screens are /#/home, /#/workout…, and the installed app starts at the root. So an address
// that names a screen of the app, or a start from the Home Screen icon, goes on to the app
// (/?app: any query string makes nginx serve the app), keeping the screen it asked for.
(function () {
  var mode = function (m) { try { return matchMedia('(display-mode: ' + m + ')').matches } catch (e) { return false } }
  var installed = navigator.standalone === true || mode('standalone') || mode('fullscreen') || mode('minimal-ui')
  var screenOfApp = /^#\//.test(location.hash)
  if ((installed || screenOfApp) && !/^\/welcome\//.test(location.pathname)) location.replace(location.pathname + '?app' + location.hash)
})()
