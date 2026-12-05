// Runs before first paint (loaded in <head> without defer) so the page never flashes
// the wrong theme. Saved choice wins; otherwise follow the system setting.
// Kept as a file (not inline) so the Content-Security-Policy can stay strict.
(function () {
  var theme;
  try {
    theme = localStorage.getItem("az-theme");
  } catch {
    // Storage blocked (private mode): fall back to the system setting.
  }
  if (theme !== "light" && theme !== "dark") {
    theme = matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }
  document.documentElement.dataset.theme = theme;
})();
