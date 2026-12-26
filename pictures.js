// Small drawings used on the project cards.
const wells = Array.from({ length: 40 }, (_, i) => {
  const x = 40 + (i % 10) * 35.5, y = 38 + Math.floor(i / 10) * 35;
  return i < 36 ? `<circle cx="${x}" cy="${y}" r="9" class="mark"/>` : `<rect x="${x - 9}" y="${y - 9}" width="18" height="18" class="mark hot"/>`;
}).join("");

const flows = [30, 58, 86, 114, 142].map((y, i) =>
  `<path d="M10 ${y}C90 ${y} 110 86 190 86" class="flow d${i}"/>`).join("");

const draw = (body) => `<svg viewBox="0 0 400 180" aria-hidden="true">${body}</svg>`;

export const pictures = {
  siem: draw(`${flows}<path d="M210 86H384" class="flow out"/><circle cx="200" cy="86" r="26" class="solid"/><path d="m189 86 8 8 15-16" class="tick"/><circle cx="384" cy="86" r="7" class="hot"/>`),
  phone: draw(`<rect x="40" y="26" width="210" height="130" rx="8" class="line"/><path d="M40 48h210" class="line"/><rect x="118" y="60" width="54" height="86" rx="7" class="line"/><circle cx="148" cy="98" r="7" class="hot tap"/><path d="M250 91h50" class="flow out"/><rect x="300" y="22" width="78" height="138" rx="12" class="line"/><circle cx="343" cy="82" r="11" class="hot tap"/>`),
  samples: draw(wells),
  web: draw(`<path d="M200 28 262 64 262 118 200 154 138 118 138 64Z" class="line"/><path d="M200 28 200 154M138 64 262 118M262 64 138 118" class="line"/><circle cx="200" cy="91" r="24" class="solid"/><circle cx="282" cy="70" r="7" class="hot"/>`),
  window: draw(`<rect x="60" y="22" width="280" height="138" rx="10" class="line"/><path d="M60 50h280" class="line"/><path d="M84 78h96M84 100h130M84 122h72" class="line"/><rect x="254" y="92" width="50" height="40" rx="6" class="solid"/><path d="M264 92v-9a15 15 0 0 1 30 0v9" class="line"/><circle cx="279" cy="112" r="5" class="hot"/>`),
};
