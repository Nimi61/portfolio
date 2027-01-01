// Turns content.yaml into the website. You should not need to edit this file.
import { readFileSync, writeFileSync, existsSync, rmSync, cpSync, mkdirSync } from "node:fs";
import { parse } from "yaml";
import { build } from "esbuild";
import { pictures } from "./pictures.js";

const c = parse(readFileSync("content.yaml", "utf8"));
const stop = (message) => { console.error(`\ncontent.yaml: ${message}\n`); process.exit(1); };
if (!c?.name) stop('"name" is missing.');

const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (m) => `&#${m.charCodeAt(0)};`);
const url = (v, field) => {
  if (!v) return "";
  if (!/^https:\/\/\S+$/.test(v)) stop(`"${field}" must be a full address starting with https://`);
  return esc(v);
};
const heading = (key, usual) => esc(c.headings?.[key] || usual);
const when = (test, html) => (test ? html : "");
const list = (v) => (Array.isArray(v) ? v.filter(Boolean) : []);


const photo = ["photo.jpg", "photo.png"].find((f) => existsSync(`files/${f}`));
const cv = existsSync("files/cv.pdf");
const email = esc(c.email);
const site = url(c.website, "website").replace(/\/$/, "");

const links = [
  when(cv, `<a href="/cv.pdf" download>Download CV</a>`),
  ...[["github", "GitHub"], ["linkedin", "LinkedIn"], ["x", "X"], ["tryhackme", "TryHackMe"]]
    .map(([key, label]) => when(c[key], `<a href="${url(c[key], key)}">${label}</a>`)),
  when(email, `<a href="mailto:${email}">Email</a>`),
].filter(Boolean).map((a) => `<li>${a}</li>`).join("");

// Pictures you upload to the files folder.
const pictureFiles = new Set();
const upload = (name) => {
  if (!/^[\w.-]+\.(png|jpe?g|webp)$/i.test(name ?? "") || !existsSync(`files/${name}`)) stop(`the picture "${name}" is not in the files folder. Check the spelling, and use only letters, numbers, dots and dashes.`);
  pictureFiles.add(name);
  return `/${esc(name)}`;
};

// Width and height of a PNG or JPEG in the files folder.
const sizeOf = (name) => {
  const d = readFileSync(`files/${name}`);
  if (d.readUInt32BE(0) === 0x89504e47) return [d.readUInt32BE(16), d.readUInt32BE(20)];
  for (let i = 2; i < d.length - 9; i += 2 + d.readUInt16BE(i + 2)) {
    if (d[i] === 0xff && d[i + 1] >= 0xc0 && d[i + 1] <= 0xc3) return [d.readUInt16BE(i + 7), d.readUInt16BE(i + 5)];
  }
  return stop(`could not read the size of ${name}. Use a PNG or JPEG screenshot.`);
};

const tapDemo = (p) => {
  if (!p.phone_screen) stop(`the tap demo for "${p.name}" needs a phone_screen picture.`);
  const before = upload(p.phone_screen), after = p.phone_screen_after ? upload(p.phone_screen_after) : "";
  const [w, h] = sizeOf(p.phone_screen);
  return `<div class="tap" id="tap" data-device="${w},${h}" data-button="${after ? list(p.phone_button).map(Number).join(",") : ""}" hidden>
    <div class="tap-text"><h4>${after ? "Pair the phone yourself" : "Tap the phone from the desktop"}</h4>
      <p>${after ? "Press the green button in the desktop window. The click is sent to the phone, using" : "Tap the picture in the desktop window. It lands on the phone, using"} the same calculation as the Python program, rewritten in JavaScript.</p>
      <label>Window width <input type="range" id="tap-width" min="200" max="340" value="300"></label>
      <p id="tap-status" class="tap-status" role="status">Waiting for a click.</p>
      <p id="tap-steps" class="meta"></p></div>
    <div class="tap-3d" data-model="devices" tabindex="0" role="button" aria-label="A desktop window and a phone in 3D. Press Enter to send a tap."></div>
    <div class="tap-screens">
      <figure><div id="tap-window" tabindex="0" role="button" aria-label="Desktop window. Press Enter to send a tap."><img src="${before}" alt="" draggable="false"></div><figcaption>Desktop window</figcaption></figure>
      <figure><div id="tap-phone"><img src="${before}" alt="">${when(after, `<img id="tap-after" src="${after}" alt="" hidden>`)}<i id="tap-dot" hidden></i></div><figcaption>Phone</figcaption></figure>
    </div>
  </div>`;
};

const demos = {
  tap: tapDemo,
  headers: () => `<div class="headers"><button type="button" class="button" id="headers-check">Check this site's security headers</button><ul id="headers-list" aria-live="polite"></ul></div>`,
};
const demoOf = (p) => {
  if (!p.demo) return "";
  if (!demos[p.demo]) stop(`demo "${p.demo}" does not exist. Use one of: ${Object.keys(demos).join(", ")}`);
  return demos[p.demo](p);
};

// Projects with screenshots get a large section. The rest are cards.
const hasImages = (p) => list(p.images).length > 0;
const features = list(c.projects).filter(hasImages).map((p) => `<article class="feature">
  <div class="feature-text">
    <h3>${esc(p.name)}</h3>
    ${when(p.status, `<p class="meta">${esc(p.status)}</p>`)}
    <p class="feature-lead">${esc(p.summary)}</p>
    ${when(list(p.details).length, `<ul>${list(p.details).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`)}
    ${when(p.link, `<p><a class="button" href="${url(p.link, "link")}">View the code</a></p>`)}
  </div>
  <div class="shots" tabindex="0" role="region" aria-label="Screenshots of ${esc(p.name)}">${list(p.images).map((x) => `<figure><img src="${upload(x.file)}" alt="${esc(x.caption)}" loading="lazy"><figcaption>${esc(x.caption)}</figcaption></figure>`).join("")}</div>
  ${demoOf(p)}
</article>`).join("");

const cards = list(c.projects).filter((p) => !hasImages(p));
const projects = cards.map((p, i) => {
  const more = list(p.details);
  if (p.picture && !pictures[p.picture]) stop(`picture "${p.picture}" does not exist. Use one of: ${Object.keys(pictures).join(", ")}`);
  const body = `${when(p.picture, `<div class="picture" data-model="${esc(p.picture)}">${pictures[p.picture]}</div>`)}
    <div class="card-text"><h3 id="t${i}">${esc(p.name)}</h3>${when(p.status, `<p class="meta">${esc(p.status)}</p>`)}<p>${esc(p.summary)}</p></div>`;
  return `<article class="card">${body}
  <button type="button" class="open" data-open="p${i}" aria-haspopup="dialog"><span class="sr">About ${esc(p.name)}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg></button>
</article>
<dialog id="p${i}" aria-labelledby="d${i}">
  ${when(p.picture, `<div class="picture">${pictures[p.picture]}</div>`)}
  <div class="sheet">
    <h3 id="d${i}">${esc(p.name)}</h3>
    ${when(p.status, `<p class="meta">${esc(p.status)}</p>`)}
    <p>${esc(p.summary)}</p>
    ${when(more.length, `<ul>${more.map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`)}
    ${demoOf(p)}
    <div class="actions">${when(p.link, `<a class="button" href="${url(p.link, "link")}">View the code</a>`)}<form method="dialog"><button class="button plain">Close</button></form></div>
  </div>
</dialog>`;
}).join("");

const entries = (items) => list(items).map((j) => `<li class="step">
  <h3>${esc([j.role, j.place].filter(Boolean).join(", "))}</h3>
  ${when(j.dates, `<p class="meta">${esc(j.dates)}</p>`)}
  ${when(list(j.points).length, `<ul>${list(j.points).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`)}
</li>`).join("");
const awards = (items, shape) => list(items).map((x) => (typeof x === "string" ? { name: x } : x)).map((x) => {
  return `<li>
  ${x.badge ? `<div class="badge"><img src="${upload(x.badge)}" alt="" width="360" height="360"></div>` : ""}
  <div><h3>${esc(x.name)}</h3>
  ${when(x.issuer || x.date, `<p class="meta">${esc([x.issuer, x.date].filter(Boolean).join(", "))}</p>`)}
  ${when(x.note, `<p>${esc(x.note)}</p>`)}
  ${when(x.link, `<p><a href="${url(x.link, "link")}">Check this certificate</a></p>`)}</div>
</li>`;
}).join("");
const certs = awards(c.certifications, "plaque");
const achievements = awards(c.achievements, "coin");
const skills = list(c.skills).map((s) => `<div data-core-row><dt>${esc(s.group)}</dt><dd>${list(s.items).map(esc).join(", ")}</dd>${when(s.where, `<dd class="meta">${esc(s.where)}</dd>`)}</div>`).join("");
const path = entries(c.experience) + entries(c.training) + entries(c.education);

// The 3D block needs a place to sit in the opening and in the demo.
const layers = list(c.layers);
if (layers.length && (layers.length < 3 || layers.length > 6)) stop('"layers" needs 3 to 6 names, or none to turn the 3D block off.');
const stage = (label) => when(layers.length, `<div class="stage" data-stage data-layers="${esc(JSON.stringify(layers))}" role="img" aria-label="${label}"><img class="poster" src="/block.png" alt=""></div>`);
const pipeline = when(layers.length, `<figure class="pipeline" role="img" aria-label="The TRYME detection pipeline: ${esc(layers.join(" to "))}.">
  <ol>${layers.map((l, i) => `<li><span class="pn">${i + 1}</span><span class="pl">${esc(l)}</span></li>`).join("")}</ol>
  <figcaption>${esc(c.layers_caption)}</figcaption>
</figure>`);

const demo = when(c.demo, `<section id="demo" class="demo" hidden>
<div class="demo-text">
  <h2>${heading("demo", "Set off an alert")}</h2>
  <p>Fail five logins in ten seconds. The panel reacts the way a simple SIEM rule would.</p>
</div>
  <div class="stage" data-shield role="img" aria-label="A shield that takes an amber hit each time a login fails, flashes when the alarm trips, and turns green when the source is blocked."></div>
  <div class="panel">
    <ol id="demo-log" role="log" aria-live="off" aria-label="Made-up activity log"></ol>
    <div class="panel-foot"><p id="demo-status" role="status"></p><button type="button" id="demo-button" class="button">Fail a login</button></div>
    <p class="panel-note">Made-up data. Nothing you do here is recorded or sent.</p>
  </div>
</section>`);

const user = (String(c.github ?? "").match(/^https:\/\/github\.com\/([\w-]+)\/?$/) ?? [])[1];
const github = when(user, `<section id="github" data-user="${user}" hidden><h2>More on GitHub</h2><div id="github-list" class="more"></div></section>`);

const updated = new Date().toLocaleDateString("en-GB", { month: "long", year: "numeric", timeZone: "UTC" });

// First word on one line, the rest on the next, always in the order written in content.yaml.
const [firstWord, ...otherWords] = String(c.name).trim().split(/\s+/);
const nameLines = [firstWord, otherWords.join(" ")].filter(Boolean).map((line) => `<span>${esc(line)}</span>`).join(" ");

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(c.name)}, ${esc(c.role)}</title>
<meta name="description" content="${esc(c.intro)}">
<meta property="og:title" content="${esc(c.name)}">
<meta property="og:description" content="${esc(c.intro)}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<link rel="stylesheet" href="/style.css">
<script src="/theme.js"></script>
<script src="/page.js" type="module"></script>
<script src="/projects.js" type="module"></script>
${when(email, `<script src="/copy.js" type="module"></script>`)}
${when(demo, `<script src="/demo.js" type="module"></script>`)}
${when(user, `<script src="/github.js" type="module"></script>`)}
</head>
<body>
<nav aria-label="Main">
  <ul>
    <li><a href="#top">Home</a></li>
    ${when(features || projects, `<li><a href="#projects">Projects</a></li>`)}
    ${when(skills, `<li><a href="#skills">Skills</a></li>`)}
    ${when(path, `<li><a href="#path">Path</a></li>`)}
    ${when(email, `<li><a href="#contact">Contact</a></li>`)}
  </ul>
  <button type="button" id="theme" aria-label="Switch between light and dark"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 1 0 16z"/></svg></button>
</nav>
<header id="top"${when(!layers.length, ` class="flat"`)}>
  <div class="intro">
    <h1>${nameLines}</h1>
    <div class="who">
      ${when(photo, `<img src="/${photo}" alt="${esc(c.name)}" width="960" height="1200" fetchpriority="high">`)}
      <div>
        <p class="role">${esc(c.role)}</p>
        <p class="lead">${esc(c.intro)}</p>
        ${when(links, `<ul class="links">${links}</ul>`)}
      </div>
    </div>
  </div>
  ${pipeline}
</header>
<main>
${when(c.now, `<section class="now"><h2>${heading("now", "Working on now")}</h2><p>${esc(c.now)}</p></section>`)}
${demo}
${when(features || projects, `<section id="projects"><h2>${heading("projects", "Projects")}</h2>${features}${when(projects, `<div class="grid">${projects}</div>`)}</section>`)}
${github}
${when(skills, `<section id="skills"><h2>${heading("skills", "Skills, and where I used them")}</h2><div class="core-log"><dl class="skills">${skills}</dl></div></section>`)}
${when(path, `<section id="path"><h2>${heading("path", "Path so far")}</h2><ol class="steps">${path}</ol></section>`)}
${when(certs || achievements, `<section id="certifications"><h2>${heading("certificates", "Certificates and badges")}</h2>${when(certs, `<ul class="certs">${certs}</ul>`)}${when(achievements, `<ul class="certs small">${achievements}</ul>`)}</section>`)}
</main>
<footer id="contact">
  ${when(email, `<h2>${heading("contact", "Hiring for a security team?")}</h2>
  <p><a class="address" href="mailto:${email}">${email}</a></p>
  <p class="copy"><button type="button" class="button" id="copy" data-email="${email}">Copy email</button><span id="copied" role="status"></span></p>`)}
  <p class="meta">Updated ${updated}</p>
</footer>
</body>
</html>
`.replace(/^\s*\n/gm, "");

rmSync("public", { recursive: true, force: true });
cpSync("site", "public", { recursive: true });
if (photo) cpSync(`files/${photo}`, `public/${photo}`);
for (const name of pictureFiles) cpSync(`files/${name}`, `public/${name}`);
if (cv) cpSync("files/cv.pdf", "public/cv.pdf");
writeFileSync("public/index.html", html);
if (layers.length) await build({ entryPoints: ["src/scene.js"], outfile: "public/scene.js", bundle: true, minify: true, format: "esm", target: "es2022", legalComments: "none" });

// Security contact file. The expiry date renews every time the site is rebuilt.
if (email) {
  mkdirSync("public/.well-known", { recursive: true });
  const expires = new Date(Date.now() + 360 * 864e5).toISOString();
  writeFileSync("public/.well-known/security.txt",
    `Contact: mailto:${c.email}\nExpires: ${expires}\nPreferred-Languages: en\n${when(site, `Canonical: ${site}/.well-known/security.txt\n`)}`);
}

console.log("Website built.");
const missing = [!photo && "files/photo.jpg", !cv && "files/cv.pdf", !email && "email", !c.github && "github"].filter(Boolean);
if (missing.length) console.log(`Not added yet, so hidden on the site: ${missing.join(", ")}`);
