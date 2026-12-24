// The click calculation from geometry.py in Android QR Kali Lab, in JavaScript.
export function mapClick(clickX, clickY, labelW, labelH, pixmapW, pixmapH, deviceW, deviceH) {
  if (Math.min(labelW, labelH, pixmapW, pixmapH, deviceW, deviceH) <= 0) return null;
  const localX = clickX - Math.max((labelW - pixmapW) / 2, 0);
  const localY = clickY - Math.max((labelH - pixmapH) / 2, 0);
  if (!(localX >= 0 && localX < pixmapW && localY >= 0 && localY < pixmapH)) return null;
  return [
    Math.min(Math.trunc((localX / pixmapW) * deviceW), deviceW - 1),
    Math.min(Math.trunc((localY / pixmapH) * deviceH), deviceH - 1),
  ];
}
