import { mapClick } from "/geometry.js";

// Tap demo: a click in the window becomes a tap on the phone.
const tap = document.getElementById("tap");
if (tap) {
  const [win, phone, dot, status, steps, slider] = ["tap-window", "tap-phone", "tap-dot", "tap-status", "tap-steps", "tap-width"].map((id) => document.getElementById(id));
  const picture = win.querySelector("img");
  const [DEVICE_W, DEVICE_H] = tap.dataset.device.split(",").map(Number);
  const button = tap.dataset.button ? tap.dataset.button.split(",").map(Number) : null;
  const [screen, after] = phone.querySelectorAll("img");
  const shots = [screen.src, after?.src];
  let timer = 0;
  // The phone page answers only when the tap lands on its button.
  const answer = (paired) => {
    if (!after) return;
    picture.src = shots[Number(paired)];
    screen.hidden = paired;
    after.hidden = !paired;
    document.dispatchEvent(new CustomEvent("phone-changed", { detail: paired }));
    if (paired) status.textContent = "The phone is paired.";
  };
  tap.hidden = false;
  const full = win.offsetWidth;

  const layout = () => {
    win.style.width = `${Math.round((full * slider.value) / slider.max)}px`;
    const scale = Math.min(win.clientWidth / DEVICE_W, win.clientHeight / DEVICE_H);
    picture.style.width = `${Math.round(DEVICE_W * scale)}px`;
    picture.style.height = `${Math.round(DEVICE_H * scale)}px`;
  };
  const press = (x, y, labelW = win.clientWidth, labelH = win.clientHeight, picW = picture.offsetWidth, picH = picture.offsetHeight) => {
    const spot = mapClick(x, y, labelW, labelH, picW, picH, DEVICE_W, DEVICE_H);
    document.dispatchEvent(new CustomEvent("tapped", { detail: spot }));
    dot.hidden = true;
    clearTimeout(timer);
    answer(false);
    if (!spot) {
      status.textContent = "Click inside the mirrored screen to tap.";
      steps.textContent = "That click landed on the empty space, so nothing is sent.";
      return;
    }
    const side = Math.round((labelW - picW) / 2), above = Math.round((labelH - picH) / 2);
    const space = side >= above ? `${side} pixels of space at the side` : `${above} pixels of space at the top`;
    const command = `adb shell input tap ${spot[0]} ${spot[1]}`;
    status.textContent = command;
    const [bx, by, bw, bh] = button ?? [];
    if (button && spot[0] >= bx && spot[0] < bx + bw && spot[1] >= by && spot[1] < by + bh) timer = setTimeout(() => answer(true), 700);
    steps.textContent = `Sent ${command}. Clicked at ${Math.round(x)}, ${Math.round(y)}. Removed ${space}, then scaled up to ${DEVICE_W} x ${DEVICE_H}.`;
    dot.style.left = `${(spot[0] / DEVICE_W) * 100}%`;
    dot.style.top = `${(spot[1] / DEVICE_H) * 100}%`;
    requestAnimationFrame(() => { dot.hidden = false; });
  };

  slider.value = slider.max;
  slider.addEventListener("input", () => { layout(); dot.hidden = true; });
  win.addEventListener("click", (e) => {
    const box = win.getBoundingClientRect();
    press(e.clientX - box.left - win.clientLeft, e.clientY - box.top - win.clientTop);
  });
  win.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    press(win.clientWidth / 2, win.clientHeight * (button ? (button[1] + button[3] / 2) / DEVICE_H : 0.5));
  });
  layout();
  // The 3D window sends its clicks here.
  document.addEventListener("window-click", ({ detail }) => press(...detail));
}

// Header check: reads what the server really sent with this page.
const check = document.getElementById("headers-check");
check?.addEventListener("click", async () => {
  const list = document.getElementById("headers-list");
  const row = (name, result, missing) => {
    const item = document.createElement("li");
    const label = document.createElement("b");
    label.textContent = result;
    item.append(name, label);
    if (missing) item.className = "missing";
    return item;
  };
  try {
    const response = await fetch("/", { method: "HEAD", cache: "no-store" });
    if (!response.ok) throw new Error(response.status);
    const names = ["Content-Security-Policy", "Strict-Transport-Security", "X-Frame-Options", "X-Content-Type-Options", "Referrer-Policy", "Permissions-Policy"];
    list.replaceChildren(...names.map((n) => (response.headers.has(n) ? row(n, "On") : row(n, "Missing", true))));
  } catch {
    list.replaceChildren(row("The check works only on the live site.", ""));
  }
});
