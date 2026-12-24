// The block of rock layers. Each slab is one layer of TRYME.
import { Mesh, BufferGeometry, Float32BufferAttribute, SphereGeometry, InstancedMesh, Object3D, Vector3 } from "three";
import { room, frame, rock, matte, drag, damp, clamp, degToRad, calm, AMBER, MINT, OFF, ROCK } from "./kit.js";

const SIZE = 3.2, THICK = 0.46, STEPS = 44;

export const surface = (i) => (x, z) => {
  const strength = i === 0 ? 0.3 : 0.1;
  return strength * (Math.sin(x * 1.5 + i * 2.1) * Math.cos(z * 1.3 - i) + 0.5 * Math.sin(x * 2.7 - z * 2.2 + i));
};

export function slab(top, bottom, width = SIZE, depth = SIZE, thick = THICK) {
  const points = [], faces = [];
  const ax = (n) => (n / STEPS - 0.5) * width, az = (n) => (n / STEPS - 0.5) * depth;
  const patch = (cols, rows, point, flip) => {
    const start = points.length / 3;
    for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) points.push(...point(c, r));
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
      const a = start + r * (cols + 1) + c, b = a + 1, d = a + cols + 1, e = d + 1;
      faces.push(...(flip ? [a, b, d, b, e, d] : [a, d, b, b, d, e]));
    }
  };
  const up = (x, z) => thick / 2 + top(x, z), down = (x, z) => -thick / 2 + bottom(x, z);
  const w = width / 2, d = depth / 2;
  patch(STEPS, STEPS, (c, r) => [ax(c), up(ax(c), az(r)), az(r)]);
  patch(STEPS, STEPS, (c, r) => [ax(c), down(ax(c), az(r)), az(r)], true);
  patch(STEPS, 1, (c, r) => [ax(c), (r ? down : up)(ax(c), d), d]);
  patch(STEPS, 1, (c, r) => [ax(c), (r ? down : up)(ax(c), -d), -d], true);
  patch(STEPS, 1, (c, r) => [w, (r ? down : up)(w, az(c)), az(c)], true);
  patch(STEPS, 1, (c, r) => [-w, (r ? down : up)(-w, az(c)), az(c)]);
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(points, 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  return geometry;
}

export function block(stages, labelBox) {
  const names = JSON.parse(stages[0].dataset.layers), count = names.length;
  const { scene, body, camera } = room(true);
  const slabs = names.map((_, i) => {
    const mesh = new Mesh(slab(surface(i), surface(i + 1)), rock(ROCK[i % ROCK.length]));
    mesh.castShadow = mesh.receiveShadow = true;
    body.add(mesh);
    return mesh;
  });

  // Everyday log events: small beads falling through every layer.
  const BEADS = calm ? 0 : 60;
  const beads = new InstancedMesh(new SphereGeometry(0.05, 10, 8), matte("#cfeadd"), Math.max(BEADS, 1));
  beads.count = BEADS;
  beads.frustumCulled = false;
  body.add(beads);
  const spot = () => (Math.random() - 0.5) * SIZE * 0.86;
  const falling = Array.from({ length: BEADS }, () => ({ x: spot(), z: spot(), y: Math.random() * 6 - 3, speed: 0.5 + Math.random() * 0.5 }));
  const helper = new Object3D();

  // Failed logins: amber balls that the second layer catches, on the side facing the visitor.
  const CATCHER = Math.min(1, count - 1);
  const balls = [0, 28, -28, 54, -54].map((degrees) => {
    const ball = new Mesh(new SphereGeometry(0.17, 24, 16), matte(AMBER, { emissive: AMBER, emissiveIntensity: 0.35 }));
    ball.castShadow = true;
    ball.visible = false;
    body.add(ball);
    return { ball, angle: degToRad(degrees), y: 4, speed: 0, size: 1 };
  });

  let state = "watching", failures = 0;
  document.addEventListener("demo", ({ detail }) => { ({ state, failures } = detail); });

  const hands = stages.map((s) => drag(s));
  const point = new Vector3();
  const tall = (count * THICK + (count - 1) * 0.5) / 2 + 1.3;
  let gap = calm ? 0.3 : 1.2, turn = 0.7;

  const labelSets = stages.map(() => names.map((name) => {
    const label = document.createElement("span");
    label.textContent = name;
    labelBox.append(label);
    return label;
  }));

  function update(dt, now, scroll) {
    for (const hand of hands) {
      hand.glide(dt);
      turn += hand.turn;
      hand.turn = 0;
    }
    if (!hands.some((h) => h.held)) turn += (calm ? 0 : dt * 0.16) + scroll * 0.0022;
    body.rotation.y = turn;

    // The layers open a little more as the first screen scrolls away.
    const open = calm ? 0 : clamp(scrollY / innerHeight, 0, 1) * 0.16;
    const wanted = state === "alert" ? 0.54 : state === "blocked" ? 0.05 : 0.32 + open;
    gap = calm ? wanted : damp(gap, wanted, 4, dt);
    const pitch = THICK + gap;
    slabs.forEach((mesh, i) => {
      mesh.position.y = ((count - 1) / 2 - i) * pitch;
      const glow = state === "alert" && i === CATCHER ? AMBER : state === "blocked" && i === count - 1 ? MINT : OFF;
      mesh.material.emissive.lerp(glow, calm ? 1 : 1 - Math.exp(-dt * 6));
      mesh.material.emissiveIntensity = glow === AMBER && !calm ? 0.55 + 0.2 * Math.sin(now / 160) : 0.5;
    });

    const ceiling = Math.min((count * pitch) / 2 + 0.9, tall * 0.96);
    falling.forEach((bead, i) => {
      if (state !== "blocked") bead.y -= bead.speed * dt;
      if (bead.y < -ceiling) Object.assign(bead, { x: spot(), z: spot(), y: ceiling });
      helper.position.set(bead.x, bead.y, bead.z);
      helper.scale.setScalar(clamp((ceiling - Math.abs(bead.y)) * 3, 0, 1));
      helper.updateMatrix();
      beads.setMatrixAt(i, helper.matrix);
    });
    beads.instanceMatrix.needsUpdate = true;

    balls.forEach((b, i) => {
      const on = state !== "blocked" && i < failures;
      const x = 1.4 * Math.sin(b.angle - turn), z = 1.4 * Math.cos(b.angle - turn);
      if (on && !b.ball.visible) Object.assign(b, { y: ceiling, speed: 0, size: 1 });
      if (on) {
        const rest = slabs[CATCHER].position.y + THICK / 2 + surface(CATCHER)(x, z) + 0.17;
        b.speed += dt * 14;
        b.y -= b.speed * dt;
        if (b.y < rest || calm) { b.y = rest; b.speed = b.speed > 1.5 ? -b.speed * 0.3 : 0; }
        b.ball.visible = true;
      } else if (b.ball.visible) {
        b.size -= dt * 5;
        if (b.size <= 0 || calm) b.ball.visible = false;
      }
      b.ball.position.set(x, b.y, z);
      b.ball.scale.setScalar(Math.max(b.size, 0.01));
    });
  }

  let first = null;
  return stages.map((el, n) => ({
    el, scene, camera, labels: labelSets[n], shadows: true,
    update(dt, now, scroll, box, stamp) {
      if (first !== stamp) { first = stamp; update(dt, now, scroll); }
      // The camera climbs as the block moves up the screen.
      const rise = calm ? 0.45 : 0.45 + 0.4 * clamp(0.5 - (box.top + box.height / 2) / innerHeight, -0.4, 0.8);
      const reach = frame(camera, box, 3.15, tall, rise);
      const unit = box.height / 2 / reach;
      box.left -= Math.min(box.width * 0.14, 90);
      let floor = -Infinity;
      labelSets[n].forEach((label, i) => {
        point.copy(slabs[i].position).project(camera);
        const size = (label.tall ??= label.offsetHeight);
        const y = Math.max(box.top + ((1 - point.y) / 2) * box.height - size / 2, floor);
        floor = y + size + 5;
        label.style.transform = `translate(${box.left + box.width / 2 + 2.35 * unit}px, ${y}px)`;
        label.dataset.on = String((state === "alert" && i === CATCHER) || (state === "blocked" && i === count - 1));
      });
    },
  }));
}
