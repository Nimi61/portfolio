// A small, harmless detection demo. Everything here is made up and runs only in this browser.
const demo = document.getElementById("demo");
const log = document.getElementById("demo-log");
const status = document.getElementById("demo-status");
const button = document.getElementById("demo-button");

const LIMIT = 5;
const WINDOW = 10_000;
const SOURCE = "203.0.113.24"; // reserved example address
const people = ["ada", "tunde", "zainab", "chidi", "kemi", "musa"];
const routine = ["signed in", "opened a file", "signed out", "changed a password", "joined the VPN"];
const pick = (items) => items[Math.floor(Math.random() * items.length)];

let state = "watching";
let failures = [];
let readyAt = 0;

function add(text, kind) {
  const row = document.createElement("li");
  const time = document.createElement("time");
  time.textContent = new Date().toLocaleTimeString("en-GB");
  row.append(time, text);
  if (kind) row.className = kind;
  log.append(row);
  while (log.children.length > 7) log.firstChild.remove();
}

function show() {
  demo.dataset.state = state;
  document.dispatchEvent(new CustomEvent("demo", { detail: { state, failures: failures.length } }));
  if (state === "watching") {
    status.textContent = failures.length
      ? `${failures.length} of ${LIMIT} failed logins in 10 seconds`
      : "Watching. Nothing unusual.";
    button.textContent = "Fail a login";
  } else if (state === "alert") {
    status.textContent = `Alert: possible password guessing from ${SOURCE}`;
    button.textContent = "Block this source";
  } else {
    status.textContent = "Blocked. The attacker is out and the alert is closed.";
    button.textContent = "Start again";
  }
}

button.addEventListener("click", () => {
  const now = Date.now();
  if (now < readyAt) return; // stops fast clicking from skipping past the alert
  if (state === "watching") {
    failures = [...failures.filter((t) => now - t < WINDOW), now];
    add("admin login failed", "bad");
    if (failures.length >= LIMIT) {
      state = "alert";
      readyAt = now + 900;
      add("Rule matched", "alert");
    }
  } else if (state === "alert") {
    state = "blocked";
    add(`${SOURCE} blocked`, "good");
  } else {
    state = "watching";
    failures = [];
  }
  show();
});

for (let i = 0; i < 4; i++) add(`${pick(people)} ${pick(routine)}`);
show();
demo.hidden = false;

// Routine activity keeps arriving, but only while the demo is on screen.
let visible = false;
new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; }).observe(demo);
setInterval(() => {
  if (!visible || document.hidden || state !== "watching") return;
  const before = failures.length;
  failures = failures.filter((t) => Date.now() - t < WINDOW);
  if (Math.random() < 0.45) add(`${pick(people)} ${pick(routine)}`);
  if (before !== failures.length) show();
}, 1000);
