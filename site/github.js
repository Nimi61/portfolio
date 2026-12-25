// Lists public GitHub projects that are not already on the page. Stays hidden if GitHub cannot be reached.
const box = document.getElementById("github");
const list = document.getElementById("github-list");
const user = box.dataset.user;
const shown = [...document.querySelectorAll("main a[href^='https://github.com/']")].map((a) => a.href.toLowerCase());

try {
  const response = await fetch(`https://api.github.com/users/${user}/repos?sort=pushed&per_page=30`);
  if (!response.ok) throw new Error(response.status);
  const repos = (await response.json())
    .filter((r) => String(r.html_url).startsWith("https://github.com/")) // never trust a link just because an API sent it
    .filter((r) => !r.fork && !r.archived && ![user.toLowerCase(), "portfolio"].includes(r.name.toLowerCase()))
    .filter((r) => !shown.some((href) => `${href}/`.startsWith(`${r.html_url.toLowerCase()}/`)))
    .slice(0, 5);
  for (const repo of repos) {
    const item = document.createElement("article");
    const title = document.createElement("h3");
    const link = document.createElement("a");
    link.href = repo.html_url;
    link.textContent = repo.name;
    title.append(link);
    item.append(title);
    if (repo.description) {
      const text = document.createElement("p");
      text.textContent = repo.description;
      item.append(text);
    }
    list.append(item);
  }
  box.hidden = repos.length === 0;
} catch {
  // Leave the section hidden.
}
