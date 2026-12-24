// Runs before the page is drawn, so a saved choice does not flash.
try {
  const saved = localStorage.getItem("theme");
  if (saved === "light" || saved === "dark") document.documentElement.dataset.theme = saved;
} catch { /* Storage can be blocked. The device setting is used instead. */ }
