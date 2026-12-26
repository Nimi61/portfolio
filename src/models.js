// The smaller 3D models: devices, project cards, skill core and medals.
import { Mesh, Group, BoxGeometry, SphereGeometry, CylinderGeometry, CircleGeometry, TorusGeometry, TubeGeometry, PlaneGeometry, IcosahedronGeometry, EdgesGeometry, LineSegments, LineBasicMaterial, QuadraticBezierCurve3, Vector2, Vector3, Raycaster, OrthographicCamera, MeshBasicMaterial, DoubleSide } from "three";
import { room, frame, rock, matte, roundedSlab, shieldGeometry, picture, drag, damp, clamp, lerp, calm, AMBER, MINT, OFF, ROCK } from "./kit.js";
import { slab, surface } from "./block.js";

const add = (parent, geometry, material, x = 0, y = 0, z = 0) => {
  const mesh = new Mesh(geometry, material);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
};

// Desktop window and phone. A tap on the window flies across and lands on the phone.
export function devices(el) {
  const { scene, body, camera } = room();
  const [img, after] = document.querySelectorAll("#tap-phone img"), slider = document.getElementById("tap-width");
  const [DW, DH] = document.getElementById("tap").dataset.device.split(",").map(Number);
  const HIGH = 3, LABEL_H = 400, LABEL_W = 300, unit = HIGH / LABEL_H;

  const win = new Group();
  win.position.set(-0.95, 0, 0);
  win.rotation.y = 0.28;
  const back = add(win, new BoxGeometry(1, HIGH + 0.1, 0.16), matte("#dfe6e1"), 0, 0, -0.09);
  const bar = add(win, new BoxGeometry(1, 0.26, 0.2), matte("#3f8f6d"), 0, HIGH / 2 + 0.17, -0.07);
  const dots = ["#ff8a6b", "#f5b955", "#8fd9b4"].map((c) => add(win, new SphereGeometry(0.05, 14, 10), matte(c), 0, HIGH / 2 + 0.17, 0.05));
  const pane = add(win, new PlaneGeometry(1, HIGH), new MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }), 0, 0, 0.012);
  const mirror = picture(img, 1, 1);
  mirror.position.z = 0.008;
  win.add(mirror);
  const mirrorAfter = after && picture(after, 1, 1);
  if (mirrorAfter) { mirrorAfter.position.z = 0.01; mirrorAfter.visible = false; win.add(mirrorAfter); }

  const phone = new Group();
  const PH = 2.06, PW = (PH * DW) / DH;
  phone.position.set(1.6, -0.12, 0.35);
  phone.rotation.y = -0.38;
  add(phone, roundedSlab(PW + 0.16, PH + 0.22, 0.14, 0.17), matte("#24382f", { roughness: 0.35, metalness: 0.3 }));
  const glass = picture(img, PW, PH);
  glass.position.z = 0.1;
  phone.add(glass);
  const glassAfter = after && picture(after, PW, PH);
  if (glassAfter) { glassAfter.position.z = 0.102; glassAfter.visible = false; phone.add(glassAfter); }
  document.addEventListener("phone-changed", ({ detail }) => { if (after) mirrorAfter.visible = glassAfter.visible = detail; });
  const mark = add(phone, new SphereGeometry(0.07, 20, 14), matte("#ff5a36", { emissive: "#ff5a36", emissiveIntensity: 0.5 }), 0, 0, 0.13);
  const ring = add(phone, new TorusGeometry(0.1, 0.018, 10, 36), new MeshBasicMaterial({ color: "#ffffff", transparent: true }), 0, 0, 0.12);
  mark.visible = ring.visible = false;
  body.add(win, phone);
  const flyer = add(body, new SphereGeometry(0.075, 18, 12), matte(AMBER, { emissive: AMBER, emissiveIntensity: 0.6 }));
  flyer.visible = false;

  // Screens glow by themselves, so they ignore the room light.
  for (const m of [mirror, mirrorAfter, glass, glassAfter]) if (m) m.material = new MeshBasicMaterial({ map: m.material.map });

  let labelW = LABEL_W, picW = 225, picH = 400;
  const layout = () => {
    labelW = Math.round((LABEL_W * slider.value) / slider.max);
    const scale = Math.min(labelW / DW, LABEL_H / DH);
    picW = Math.round(DW * scale);
    picH = Math.round(DH * scale);
    back.scale.x = bar.scale.x = labelW * unit + 0.1;
    pane.scale.x = labelW * unit;
    mirror.scale.set(picW * unit, picH * unit, 1);
    mirrorAfter?.scale.copy(mirror.scale);
    dots.forEach((d, i) => { d.position.x = -(labelW * unit) / 2 + 0.1 + i * 0.16; });
    mark.visible = ring.visible = false;
  };
  slider.addEventListener("input", layout);
  layout();

  const ray = new Raycaster(), from = new Vector3(), to = new Vector3();
  let path = null, tube = null, time = 1, target = null;
  const send = (x, y) => document.dispatchEvent(new CustomEvent("window-click", { detail: [x, y, labelW, LABEL_H, picW, picH] }));
  const hand = drag(el, (e) => {
    const box = el.getBoundingClientRect();
    ray.setFromCamera(new Vector2(((e.clientX - box.left) / box.width) * 2 - 1, 1 - ((e.clientY - box.top) / box.height) * 2), camera);
    const hit = ray.intersectObject(pane)[0];
    if (hit) send(hit.uv.x * labelW, (1 - hit.uv.y) * LABEL_H);
  });
  el.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    e.preventDefault();
    const b = document.getElementById("tap").dataset.button.split(",").map(Number);
    send(labelW / 2, (LABEL_H - picH) / 2 + picH * (b.length === 4 ? (b[1] + b[3] / 2) / DH : 0.5));
  });
  document.addEventListener("tapped", ({ detail: spot }) => {
    mark.visible = ring.visible = flyer.visible = false;
    if (tube) { body.remove(tube); tube.geometry.dispose(); tube = null; }
    if (!spot) { time = 1; return; }
    const u = spot[0] / DW - 0.5, v = 0.5 - spot[1] / DH;
    target = [u * PW, v * PH];
    body.updateMatrixWorld(true);
    from.set(u * picW * unit, v * picH * unit, 0.03);
    body.worldToLocal(win.localToWorld(from));
    to.set(target[0], target[1], 0.13);
    body.worldToLocal(phone.localToWorld(to));
    path = new QuadraticBezierCurve3(from.clone(), from.clone().lerp(to, 0.5).add(new Vector3(0, 0.5, 1.3)), to.clone());
    tube = add(body, new TubeGeometry(path, 40, 0.014, 6), new MeshBasicMaterial({ color: AMBER, transparent: true, opacity: 0.8 }));
    time = calm ? 1 : 0;
    if (calm) land();
  });
  const land = () => {
    flyer.visible = false;
    mark.position.set(target[0], target[1], 0.13);
    ring.position.set(target[0], target[1], 0.12);
    mark.visible = ring.visible = true;
  };

  let swing = 0, lean = 0;
  return {
    el, scene, camera,
    update(dt, now, scroll, box) {
      hand.glide(dt);
      hand.turn = clamp(hand.held ? hand.turn : damp(hand.turn, 0, 1.4, dt), -0.9, 0.9);
      swing = damp(swing, clamp((box.top + box.height / 2) / innerHeight - 0.5, -0.6, 0.6), 5, dt);
      if (!calm) lean = 0.07 * Math.sin(now / 1900);
      body.rotation.set(calm ? 0 : swing * 0.45, hand.turn + lean, 0);
      phone.position.y = -0.12 + (calm ? 0 : 0.05 * Math.sin(now / 900));
      if (time < 1) {
        time = Math.min(1, time + dt * 2.2);
        flyer.visible = true;
        path.getPoint(time * time * (3 - 2 * time), flyer.position);
        if (time === 1) land();
      }
      if (ring.visible) {
        const beat = calm ? 0.3 : (now / 900) % 1;
        ring.scale.setScalar(0.8 + beat * 1.6);
        ring.material.opacity = 1 - beat;
      }
      frame(camera, box, 2.4, 2.05, 0.1);
    },
  };
}

// A gate that lets ordinary events through and throws the odd one out.
function siem(body) {
  const gate = add(body, new TorusGeometry(0.85, 0.13, 18, 60), matte("#3f8f6d"));
  gate.rotation.y = Math.PI / 2;
  const inner = add(body, new TorusGeometry(0.6, 0.035, 12, 50), matte(AMBER, { emissive: AMBER, emissiveIntensity: 0 }));
  inner.rotation.y = Math.PI / 2;
  const beads = Array.from({ length: 30 }, (_, i) => ({
    odd: i % 10 === 4, lane: ((i * 7) % 5) - 2, depth: ((i * 3) % 5) - 2, at: i / 30,
    mesh: add(body, new SphereGeometry(i % 10 === 4 ? 0.13 : 0.085, 16, 12), i % 10 === 4 ? matte(AMBER, { emissive: AMBER, emissiveIntensity: 0.4 }) : matte("#8fd9b4")),
  }));
  let flash = 0;
  return {
    size: [2.9, 1.35],
    move(dt) {
      flash = Math.max(0, flash - dt * 1.8);
      for (const b of beads) {
        const before = b.at;
        b.at = (b.at + (calm ? 0 : dt * 0.13)) % 1;
        if (b.odd && before < 0.5 && b.at >= 0.5) flash = 1;
        const x = lerp(-2.7, 2.7, b.at), near = Math.min(1, Math.abs(x) / 2.2), out = x > 0 && b.odd ? x : 0;
        b.mesh.position.set(b.odd && x > 0 ? x * 0.55 : x, b.lane * 0.42 * near * near + out * 1.5 - out * out * 0.45, b.depth * 0.3 * near * near + out * 0.5);
        b.mesh.scale.setScalar(clamp(Math.min(b.at, 1 - b.at) * 14, 0.001, 1));
      }
      inner.material.emissiveIntensity = flash;
      inner.scale.setScalar(1 + flash * 0.12);
    },
  };
}

// Forty sampling points in the ground: 36 dug wells and 4 deeper boreholes. A diagram, not a map.
function samples(body) {
  const top = surface(1);
  add(body, slab(top, () => 0, 4.6, 2.1, 0.16), rock("#8fd9b4"), 0, 0.55, 0);
  add(body, new BoxGeometry(4.6, 0.95, 2.1), matte("#b99a6b", { transparent: true, opacity: 0.32, depthWrite: false }), 0, 0, 0);
  add(body, new BoxGeometry(4.6, 0.3, 2.1), matte("#4fb3c8", { transparent: true, opacity: 0.6, depthWrite: false }), 0, -0.62, 0);
  const wells = Array.from({ length: 40 }, (_, i) => {
    const deep = i >= 36, x = ((i % 10) - 4.5) * 0.45, z = (Math.floor(i / 10) - 1.5) * 0.5, long = deep ? 1.75 : 1.3;
    const mesh = add(body, new CylinderGeometry(0.065, 0.065, long, 14), matte(deep ? AMBER : "#eef6f1"), x, 0, z);
    return { mesh, y: 0.74 + top(x, z) - long / 2 + (deep ? 0.1 : 0), i };
  });
  return { size: [2.95, 1.95], lift: 0.5, move(dt, now) { for (const w of wells) w.mesh.position.y = w.y + (calm ? 0 : 0.07 * Math.max(0, Math.sin(now / 700 - w.i * 0.35))); } };
}

// Panes of a web page with a padlock in front.
function windowPanes(body) {
  const colours = ["#27594a", "#3f8f6d", "#8fd9b4"];
  const panes = colours.map((c) => add(body, roundedSlab(3.3, 2, 0.07, 0.14), matte(c, { transparent: true, opacity: 0.88 })));
  const front = panes[2];
  for (const [w, y] of [[1.2, 0.35], [1.5, 0.05], [0.9, -0.25]]) add(front, new BoxGeometry(w, 0.08, 0.05), matte("#12261f"), -1.35 + w / 2, y, 0.08);
  add(front, new BoxGeometry(3.1, 0.04, 0.05), matte("#12261f"), 0, 0.7, 0.08);
  const lock = new Group();
  add(lock, roundedSlab(0.72, 0.58, 0.24, 0.09), matte(AMBER));
  add(lock, new TorusGeometry(0.23, 0.06, 12, 30, Math.PI), matte("#eef6f1", { metalness: 0.4, roughness: 0.3 }), 0, 0.3, 0);
  add(lock, new SphereGeometry(0.08, 14, 10), matte("#12261f"), 0, 0, 0.13);
  body.add(lock);
  return {
    size: [2.35, 1.75],
    move(dt, now) {
      const breath = calm ? 0.5 : 0.5 + 0.12 * Math.sin(now / 1100);
      panes.forEach((p, i) => p.position.set((i - 1) * 0.12, (1 - i) * 0.1, (i - 1) * breath));
      lock.position.set(0.95, -0.2, breath + 0.45);
      lock.rotation.y = calm ? 0 : 0.4 * Math.sin(now / 1300);
    },
  };
}

// A phone on its own, for a project that has no screenshots.
function phoneOnly(body) {
  add(body, roundedSlab(1.3, 2.4, 0.16, 0.2), matte("#24382f", { metalness: 0.3 }));
  add(body, roundedSlab(1.12, 2.14, 0.02, 0.12), matte("#8fd9b4"), 0, 0, 0.1);
  const dot = add(body, new SphereGeometry(0.12, 18, 12), matte(AMBER), 0.2, -0.3, 0.16);
  return { size: [1.6, 1.45], move(dt, now) { dot.scale.setScalar(calm ? 1 : 1 + 0.25 * Math.sin(now / 400)); } };
}

// A spinning wireframe solid with an orbiting node: stands for the hand-built 3D site.
function web3d(body) {
  const wire = new LineSegments(new EdgesGeometry(new IcosahedronGeometry(1.15, 0)), new LineBasicMaterial({ color: "#8fd9b4" }));
  body.add(wire);
  const coreMesh = add(body, new IcosahedronGeometry(0.6, 0), matte("#3f8f6d", { emissive: "#3f8f6d", emissiveIntensity: 0.3 }));
  const node = add(body, new SphereGeometry(0.11, 16, 12), matte(AMBER, { emissive: AMBER, emissiveIntensity: 0.55 }));
  return {
    size: [1.75, 1.6],
    move(dt, now) {
      const spin = calm ? 0 : now / 3200;
      wire.rotation.set(Math.sin(now / 4200) * 0.3, spin, 0);
      coreMesh.rotation.copy(wire.rotation);
      const a = calm ? 0.6 : now / 950;
      node.position.set(Math.cos(a) * 1.35, Math.sin(now / 1600) * 0.45, Math.sin(a) * 1.35);
    },
  };
}

const shapes = { siem, samples, window: windowPanes, phone: phoneOnly, web: web3d };

export function card(el) {
  const { scene, body, camera } = room();
  const model = shapes[el.dataset.model](body);
  const home = el.dataset.model === "siem" ? 0.95 : el.dataset.model === "samples" ? 0.35 : -0.5;
  const face = el.closest(".card");
  let wantX = 0, wantY = 0, x = 0, y = 0;
  face?.addEventListener("pointermove", (e) => {
    const box = face.getBoundingClientRect();
    wantY = ((e.clientX - box.left) / box.width - 0.5) * 1.3;
    wantX = ((e.clientY - box.top) / box.height - 0.5) * 0.5;
  });
  face?.addEventListener("pointerleave", () => { wantX = wantY = 0; });
  return {
    el, scene, camera,
    update(dt, now, scroll, box) {
      const pass = calm ? 0 : clamp((box.top + box.height / 2) / innerHeight - 0.5, -0.7, 0.7);
      x = damp(x, wantX + pass * 0.5, 6, dt);
      y = damp(y, wantY + pass * 1.5, 6, dt);
      body.rotation.set(x, home + y + (calm ? 0 : 0.12 * Math.sin(now / 1700)), 0);
      model.move(dt, now);
      frame(camera, box, model.size[0], model.size[1], model.lift ?? 0.25);
    },
  };
}

// Skills drawn as a drilled core: one length of rock beside each row.
export function core(el) {
  const { scene, body } = room();
  const camera = new OrthographicCamera(0, 1, 0, 1, -2000, 2000);
  const rows = [...document.querySelectorAll("[data-core-row]")];
  const parts = rows.map((_, i) => {
    const mesh = add(body, new CylinderGeometry(1, 1, 1, 48, 1), rock(ROCK[i % ROCK.length], 4));
    return { mesh, out: 0, turn: i * 1.3 };
  });
  let over = -1;
  rows.forEach((row, i) => {
    row.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") over = i; });
    row.addEventListener("pointerleave", () => { over = -1; });
  });
  const TILT = 0.2;
  return {
    el, scene, camera,
    update(dt, now, scroll, box) {
      Object.assign(camera, { left: 0, right: box.width, top: 0, bottom: -box.height });
      camera.updateProjectionMatrix();
      const spots = rows.map((row) => row.getBoundingClientRect());
      const middle = innerHeight * 0.45;
      const near = spots.reduce((best, r, i) => (Math.abs(r.top + r.height / 2 - middle) < Math.abs(spots[best].top + spots[best].height / 2 - middle) ? i : best), 0);
      const chosen = over >= 0 ? over : near;
      const radius = box.width * 0.33;
      parts.forEach((part, i) => {
        const r = spots[i], on = i === chosen;
        part.out = calm ? Number(on) : damp(part.out, Number(on), 7, dt);
        part.turn += (calm ? 0 : dt * (0.15 + part.out * 0.9)) + scroll * 0.004;
        part.mesh.scale.set(radius, (r.height - 16) / Math.cos(TILT), radius);
        part.mesh.position.set(radius * 1.12 + part.out * radius * 0.42, -(r.top - box.pageTop + r.height / 2), 0);
        part.mesh.rotation.set(TILT, part.turn, 0, "XYZ");
        rows[i].dataset.on = String(on);
      });
    },
  };
}

// Badges as medals. Tap or drag to spin them.
export function medal(el) {
  const { scene, body, camera } = room();
  const img = el.querySelector("img"), round = el.dataset.model === "coin";
  if (round) {
    const edge = add(body, new CylinderGeometry(1, 1, 0.2, 72, 1, true), matte("#6cbf4a", { metalness: 0.25, roughness: 0.4, side: DoubleSide }));
    edge.rotation.x = Math.PI / 2;
  } else add(body, roundedSlab(1.92, 1.92, 0.2, 0.2), matte("#5aa83a", { metalness: 0.2, roughness: 0.4 }));
  for (const side of [1, -1]) {
    const face = picture(img, 2, 2);
    if (round) { face.geometry.dispose(); face.geometry = new CircleGeometry(1, 72); }
    face.position.z = side * (round ? 0.1 : 0.125);
    if (side < 0) face.rotation.y = Math.PI;
    body.add(face);
  }
  const hand = drag(el, () => { spin += Math.PI * 2; });
  let spin = calm ? 0 : Math.PI * 2, angle = 0, seen = false;
  return {
    el, scene, camera,
    update(dt, now, scroll, box) {
      if (!seen && !calm) { seen = true; angle = -Math.PI * 2; spin = 0; }
      hand.glide(dt);
      angle = damp(angle, spin, 3, dt);
      hand.turn = hand.held ? hand.turn : damp(hand.turn, Math.round(hand.turn / (Math.PI * 2)) * Math.PI * 2, 2, dt);
      const pass = calm ? 0 : clamp((box.top + box.height / 2) / innerHeight - 0.5, -0.6, 0.6);
      body.rotation.set(pass * 0.7, angle + hand.turn + (calm ? 0 : 0.35 * Math.sin(now / 1500 + box.left / 90)), 0);
      frame(camera, box, 1.18, 1.18, 0.05);
    },
  };
}

// Demo shield: takes an amber hit per failed login, flashes on alert, seals green when blocked.
export function shield(el) {
  const { scene, body, camera } = room(true);
  add(body, shieldGeometry(2.5, 2.9, 0.3), matte("#27594a", { metalness: 0.2, roughness: 0.65 }));
  const faceM = matte("#3f8f6d", { metalness: 0.25, roughness: 0.5 });
  const front = add(body, shieldGeometry(2.08, 2.42, 0.34), faceM, 0, 0, 0.03);
  front.castShadow = true;
  const marks = [-2, -1, 0, 1, 2].map((i) => {
    const m = add(body, new SphereGeometry(0.16, 18, 12), matte(AMBER, { emissive: AMBER, emissiveIntensity: 0.6 }), i * 0.42, 0.35, 0.23);
    m.visible = false;
    return m;
  });
  const tick = new Group();
  const tm = matte(MINT, { emissive: MINT, emissiveIntensity: 0.55 });
  add(tick, roundedSlab(0.5, 0.17, 0.1, 0.07), tm, -0.22, -0.12, 0).rotation.z = Math.PI / 4;
  add(tick, roundedSlab(0.98, 0.17, 0.1, 0.07), tm, 0.16, 0.06, 0).rotation.z = -Math.PI / 4;
  tick.position.set(0, -0.05, 0.27);
  tick.visible = false;
  body.add(tick);

  let state = "watching", failures = 0;
  document.addEventListener("demo", ({ detail }) => { ({ state, failures } = detail); });

  return {
    el, scene, camera,
    update(dt, now, scroll, box) {
      const blocked = state === "blocked";
      marks.forEach((m, i) => {
        const on = !blocked && i < failures;
        m.visible = on;
        m.scale.setScalar(on ? (calm ? 1 : Math.min(1, m.scale.x + dt * 6)) : 0.001);
      });
      tick.visible = blocked;
      const glow = state === "alert" ? AMBER : blocked ? MINT : OFF;
      faceM.emissive.lerp(glow, calm ? 1 : 1 - Math.exp(-dt * 6));
      faceM.emissiveIntensity = state === "alert" && !calm ? 0.4 + 0.25 * Math.sin(now / 110) : 0.45;
      const shake = state === "alert" && !calm ? 0.05 * Math.sin(now / 42) : 0;
      body.rotation.set(shake * 0.5, (calm ? 0 : 0.16 * Math.sin(now / 2200)) + shake, shake);
      body.scale.setScalar(blocked && !calm ? 1 + 0.03 * Math.sin(now / 320) : 1);
      frame(camera, box, 1.7, 1.95, 0.12);
    },
  };
}
