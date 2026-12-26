// Shared pieces for the 3D models.
import { Scene, PerspectiveCamera, HemisphereLight, DirectionalLight, MeshStandardMaterial, Mesh, Group, ExtrudeGeometry, PlaneGeometry, Shape, Texture, SRGBColorSpace, MathUtils, Color } from "three";

export const { lerp, damp, clamp, smoothstep, degToRad } = MathUtils;
export const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
export const AMBER = new Color("#ff9d2e"), MINT = new Color("#5fe0a4"), OFF = new Color("#000000");
export const ROCK = ["#8fd9b4", "#d9bd8b", "#3f8f6d", "#8a6f52", "#27594a", "#b7a07c"];

export function room(shadows = false) {
  const scene = new Scene();
  const sun = new DirectionalLight("#fff1d8", 3);
  sun.position.set(4, 8, 6);
  if (shadows) {
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    Object.assign(sun.shadow.camera, { left: -4, right: 4, top: 5, bottom: -5, near: 1, far: 22 });
    sun.shadow.normalBias = 0.04;
  }
  scene.add(new HemisphereLight("#f4fff9", "#5a6b60", 1.7), sun);
  const body = new Group();
  scene.add(body);
  return { scene, body, camera: new PerspectiveCamera(24, 1, 0.5, 80) };
}

// Point the camera so that halfW by halfH fits in the box. lift is how far it looks down.
export function frame(camera, box, halfW, halfH, lift = 0.42) {
  const aspect = box.width / box.height;
  const reach = Math.max(halfH, halfW / aspect);
  const far = reach / Math.tan(degToRad(camera.fov / 2));
  const angle = Math.atan(lift);
  camera.aspect = aspect;
  camera.position.set(0, far * Math.sin(angle), far * Math.cos(angle));
  camera.lookAt(0, 0, 0);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld(true); // Labels and taps read the camera before the next draw.
  return reach;
}

// Rock with contour lines on top and bands on the sides.
export function rock(colour, bands = 0) {
  const material = new MeshStandardMaterial({ color: colour, roughness: 0.85 });
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vSpot;\nvarying float vUp;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvSpot = position;\nvUp = normal.y;");
    shader.fragmentShader = shader.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vSpot;\nvarying float vUp;")
      .replace("#include <color_fragment>", `#include <color_fragment>
        float level = vSpot.y * 18.0;
        float edge = abs(fract(level - 0.5) - 0.5) / max(fwidth(level), 0.0001);
        diffuseColor.rgb *= 1.0 - 0.38 * (1.0 - smoothstep(0.4, 1.6, edge)) * step(0.6, vUp);
        float turn = atan(vSpot.x, vSpot.z);
        float layer = vSpot.y * ${bands.toFixed(1)} + 0.35 * sin(turn * 2.0) + 0.18 * sin(turn * 5.0 + vSpot.y * 9.0);
        diffuseColor.rgb *= 1.0 - ${bands ? "0.2" : "0.0"} * smoothstep(0.55, 0.75, fract(layer)) * (1.0 - step(0.6, vUp));`);
  };
  material.customProgramCacheKey = () => `rock${bands}`;
  return material;
}

export const matte = (color, more = {}) => new MeshStandardMaterial({ color, roughness: 0.55, ...more });

export function shieldGeometry(w, h, depth) {
  const r = 0.22, s = new Shape();
  s.moveTo(-w / 2 + r, h / 2);
  s.lineTo(w / 2 - r, h / 2);
  s.quadraticCurveTo(w / 2, h / 2, w / 2, h / 2 - r);
  s.lineTo(w / 2, -h / 8);
  s.quadraticCurveTo(w / 2, -h / 2, 0, -h / 2);
  s.quadraticCurveTo(-w / 2, -h / 2, -w / 2, -h / 8);
  s.lineTo(-w / 2, h / 2 - r);
  s.quadraticCurveTo(-w / 2, h / 2, -w / 2 + r, h / 2);
  return new ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 16 }).translate(0, 0, -depth / 2);
}

export function roundedSlab(w, h, depth, radius) {
  const x = -w / 2, y = -h / 2, r = radius, s = new Shape();
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y);
  return new ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 3, curveSegments: 10 }).translate(0, 0, -depth / 2);
}

// A picture already on the page, used as a surface.
export function picture(img, w, h, more = {}) {
  const map = new Texture(img);
  map.colorSpace = SRGBColorSpace;
  map.anisotropy = 4;
  const ready = () => { map.needsUpdate = true; };
  img.loading = "eager";
  if (img.complete && img.naturalWidth) ready(); else img.addEventListener("load", ready, { once: true });
  return new Mesh(new PlaneGeometry(w, h), new MeshStandardMaterial({ map, roughness: 0.6, transparent: true, emissive: "#ffffff", emissiveMap: map, emissiveIntensity: 0.25, ...more }));
}

// Drag sideways to turn. A short press without moving counts as a tap.
export function drag(element, onTap) {
  const hand = { turn: 0, push: 0, held: false };
  let last = 0, moved = 0;
  element.addEventListener("pointerdown", (e) => { hand.held = true; last = e.clientX; moved = 0; element.setPointerCapture(e.pointerId); });
  element.addEventListener("pointermove", (e) => {
    if (!hand.held) return;
    const step = e.clientX - last;
    last = e.clientX;
    moved += Math.abs(step);
    hand.push = step * 0.009;
    hand.turn += hand.push;
  });
  element.addEventListener("pointerup", (e) => { hand.held = false; if (moved < 6) onTap?.(e); });
  element.addEventListener("pointercancel", () => { hand.held = false; });
  hand.glide = (dt) => {
    if (hand.held) return;
    hand.turn += hand.push;
    hand.push *= Math.exp(-dt * 4);
  };
  return hand;
}
