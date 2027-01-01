const root = document.documentElement;
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;

// Light and dark switch. The new colours spread out from the button.
const theme = document.getElementById("theme");
theme.addEventListener("click", async () => {
  const now = root.dataset.theme ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
  const next = now === "dark" ? "light" : "dark";
  const change = () => { root.dataset.theme = next; };
  try { localStorage.setItem("theme", next); } catch { /* Not saved, still switches. */ }
  if (!document.startViewTransition || calm) return change();
  const box = theme.getBoundingClientRect();
  const x = box.left + box.width / 2, y = box.top + box.height / 2;
  const reach = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  await document.startViewTransition(change).ready;
  root.animate(
    { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${reach}px at ${x}px ${y}px)`] },
    { duration: 450, easing: "ease-out", pseudoElement: "::view-transition-new(root)" },
  );
});

// Project cards open a sheet. Tapping outside closes it.
for (const button of document.querySelectorAll("[data-open]")) {
  const dialog = document.getElementById(button.dataset.open);
  button.addEventListener("click", () => dialog.showModal());
  dialog.addEventListener("click", (event) => { if (event.target === dialog) dialog.close(); });
}

// Mark the part of the page you are in.
const links = [...document.querySelectorAll("nav a")];
const parts = links.map((a) => document.querySelector(a.hash));
const mark = () => {
  let current = 0;
  parts.forEach((part, i) => { if (part.getBoundingClientRect().top < innerHeight * 0.4) current = i; });
  if (innerHeight + scrollY >= root.scrollHeight - 4) current = parts.length - 1;
  links.forEach((a, i) => (i === current ? a.setAttribute("aria-current", "true") : a.removeAttribute("aria-current")));
};
addEventListener("scroll", mark, { passive: true });
addEventListener("resize", mark);
mark();

// The 3D models. Loaded last so the words appear first, and skipped where 3D is not supported.
if (document.querySelector("[data-stage], [data-shield], [data-model]")) {
  try {
    if (!document.createElement("canvas").getContext("webgl2")) throw new Error("No WebGL");
    await import("/scene.js");
  } catch {
    root.classList.add("no-3d");
  }
}
