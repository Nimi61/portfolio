// Draws every 3D model on the page with one canvas that travels with the scroll.
import { WebGLRenderer, PCFShadowMap } from "three";
import { block } from "./block.js";
import { devices, card, core, medal, shield } from "./models.js";

const world = document.createElement("div");
world.className = "world";
world.setAttribute("aria-hidden", "true");
const canvas = document.createElement("canvas");
canvas.className = "scene";
const labelBox = document.createElement("div");
labelBox.className = "scene-labels";
world.append(canvas, labelBox);

const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "low-power" });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = PCFShadowMap;
renderer.autoClear = false;
renderer.setClearColor("#000000", 0);
// The canvas covers the page, so it is shown only while it has something to draw.
canvas.style.visibility = "hidden";
let lost = false;
canvas.addEventListener("webglcontextlost", () => { lost = true; canvas.style.visibility = "hidden"; document.documentElement.classList.remove("has-3d"); });
canvas.addEventListener("webglcontextrestored", () => { lost = false; });
document.body.append(world);

const all = (selector) => [...document.querySelectorAll(selector)];
const views = [
  ...(all("[data-stage]").length ? block(all("[data-stage]"), labelBox) : []),
  ...all("[data-shield]").map(shield),
  ...all("[data-model=devices]").map(devices),
  ...all(".card [data-model]").map(card),
  ...all("[data-model=core]").map(core),
  ...all("[data-model=coin], [data-model=plaque]").map(medal),
];

let width = 0, height = 0, detail = Math.min(devicePixelRatio, 1.75), slow = 0;
let last = performance.now(), lastScroll = scrollY;
const remeasure = () => { width = 0; for (const view of views) for (const label of view.labels ?? []) label.tall = undefined; };
document.fonts?.ready.then(remeasure);

function tick(now) {
  requestAnimationFrame(tick);
  if (document.hidden || lost) { last = now; return; }
  const dt = Math.min(Math.max((now - last) / 1000, 0), 0.05);
  last = now;
  const high = Math.max(innerHeight, canvas.clientHeight);
  if (width !== document.documentElement.clientWidth || height !== high) {
    width = document.documentElement.clientWidth;
    height = high;
    renderer.setPixelRatio(detail);
    renderer.setSize(width, height, false);
  }

  const scroll = scrollY - lastScroll;
  lastScroll = scrollY;
  canvas.style.transform = labelBox.style.transform = `translateY(${scrollY}px)`;

  renderer.setScissorTest(false);
  renderer.setClearColor("#000000", 0);
  renderer.clear();
  renderer.setScissorTest(true);
  let busy = false;
  for (const view of views) {
    const r = view.el.getBoundingClientRect();
    const seen = r.width > 0 && r.bottom > 0 && r.top < height;
    for (const label of view.labels ?? []) label.hidden = !seen;
    if (!seen) continue;
    busy = true;
    const box = { left: r.left, top: r.top, width: r.width, height: r.height, pageTop: r.top };
    view.update(dt, now, scroll, box, now);
    const bottom = height - box.top - box.height;
    renderer.setViewport(box.left, bottom, box.width, box.height);
    renderer.setScissor(view.labels ? 0 : box.left, bottom, view.labels ? width : box.width, box.height);
    renderer.shadowMap.enabled = Boolean(view.shadows);
    renderer.render(view.scene, view.camera);
  }
  canvas.style.visibility = busy ? "visible" : "hidden";
  document.documentElement.classList.add("has-3d");

  // On slower phones, draw with less detail instead of stuttering.
  slow = busy && dt > 0.03 ? slow + 1 : Math.max(0, slow - 0.5);
  if (slow > 40 && detail > 0.9) {
    detail = Math.max(0.9, detail * 0.8);
    slow = 0;
    width = 0;
  }
}
requestAnimationFrame(tick);
