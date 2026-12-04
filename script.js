const $ = id => document.getElementById(id);
const cover = b => b.cover || (b.isbn ? `https://covers.openlibrary.org/b/isbn/${b.isbn}-L.jpg?default=false` : fallback(b));
const esc = t => String(t).replace(/[<>&"']/g, "");
const wrap = (t, n) => { const out = []; let cur = ""; for (const w of t.split(/\s+/)) { if ((cur + " " + w).trim().length > n) { out.push(cur); cur = w; } else cur = (cur + " " + w).trim(); } if (cur) out.push(cur); return out.slice(0, 5); };
const fallback = b => {
  let h = 0; for (const c of b.title + b.author) h = (h * 31 + c.charCodeAt(0)) % 360;
  const lines = wrap(esc(b.title), 14).map((l, i) => `<tspan x='150' dy='${i ? 34 : 0}'>${l}</tspan>`).join("");
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='300' height='450'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='hsl(${h},55%,38%)'/><stop offset='1' stop-color='hsl(${(h + 50) % 360},60%,22%)'/></linearGradient></defs><rect width='300' height='450' fill='url(#g)'/><rect x='14' y='14' width='272' height='422' fill='none' stroke='#fff' stroke-opacity='.45' stroke-width='2'/><text x='150' y='150' fill='#fff' font-size='28' font-weight='bold' text-anchor='middle' font-family='Georgia,serif'>${lines}</text><line x1='90' y1='350' x2='210' y2='350' stroke='#fff' stroke-opacity='.6'/><text x='150' y='385' fill='#fff' fill-opacity='.9' font-size='17' text-anchor='middle' font-family='sans-serif'>${esc(b.author).slice(0, 28)}</text></svg>`;
  return "data:image/svg+xml;utf8," + encodeURIComponent(svg);
};
const stars = r => r == null ? "" : "★".repeat(Math.round(r)) + "☆".repeat(5 - Math.round(r)) + ` ${r.toFixed(1)}`;
let books = [], view = "books";

function img(b, cls) {
  const el = document.createElement("img");
  el.className = cls; el.alt = `Cover of ${b.title}`; el.loading = "lazy";
  el.src = cover(b); el.onerror = () => { el.onerror = null; el.src = fallback(b); };
  return el;
}

function render() {
  const q = $("search").value.toLowerCase(), g = $("genre").value, s = $("sort").value;
  const filtered = books.filter(b => (!g || b.genre === g) && (b.title + b.author).toLowerCase().includes(q));
  const list = [...filtered].sort((a, b) => s === "title" ? a.title.localeCompare(b.title) : s === "year" ? (b.year || 0) - (a.year || 0) : (b.rating || 0) - (a.rating || 0));
  const grid = $("grid"); grid.replaceChildren();
  if (view === "authors") return renderAuthors(list, grid);
  $("count").textContent = `${list.length} book${list.length === 1 ? "" : "s"}`;
  grid.className = "grid";
  list.forEach(b => grid.append(makeCard(b)));
}

function makeCard(b) {
  {
    const c = document.createElement("button"); c.className = "card";
    c.append(img(b, "cover"));
    const info = document.createElement("div"); info.className = "info";
    info.innerHTML = "<h3></h3><p></p><div class='stars'></div>";
    info.children[0].textContent = b.title; info.children[1].textContent = b.author; info.children[2].textContent = stars(b.rating);
    c.append(info); c.onclick = () => openModal(b); return c;
  }
}

function renderAuthors(list, grid) {
  const by = new Map();
  list.forEach(b => by.set(b.author, [...(by.get(b.author) || []), b]));
  const authors = [...by.keys()].sort((a, b) => a.localeCompare(b));
  $("count").textContent = `${authors.length} author${authors.length === 1 ? "" : "s"} · ${list.length} books`;
  grid.className = "";
  authors.forEach(name => {
    const sec = document.createElement("section"); sec.className = "author-block"; sec.dataset.author = name;
    const head = document.createElement("div"); head.className = "author-head";
    const h = document.createElement("h2"); h.textContent = name;
    const n = document.createElement("span"); n.textContent = `${by.get(name).length} book${by.get(name).length === 1 ? "" : "s"}`;
    head.append(h, n);
    const g = document.createElement("div"); g.className = "grid";
    by.get(name).forEach(b => g.append(makeCard(b)));
    sec.append(head, g); grid.append(sec);
  });
}

function setView(v, author) {
  view = v;
  $("tab-books").classList.toggle("active", v === "books");
  $("tab-authors").classList.toggle("active", v === "authors");
  render();
  if (author) {
    const el = [...document.querySelectorAll(".author-block")].find(e => e.dataset.author === author);
    if (el) { el.scrollIntoView({ behavior: "smooth" }); el.classList.add("flash"); }
  }
}

function openModal(b) {
  const body = $("modal-body"); body.replaceChildren();
  const wrap = document.createElement("div"); wrap.className = "modal-body-flex";
  const txt = document.createElement("div");
  txt.innerHTML = "<h2></h2><p><strong></strong></p><p><span class='tag'></span> <span class='yr'></span></p><p class='stars'></p><p class='about'></p>";
  const [h, a, t, s, ab] = txt.children;
  h.textContent = b.title;
  const link = document.createElement("button"); link.className = "author-link"; link.textContent = b.author;
  link.title = "See all books by this author";
  link.onclick = () => { $("search").value = ""; $("genre").value = ""; closeModal(); setView("authors", b.author); };
  a.firstChild.textContent = "by "; a.firstChild.append(link);
  t.children[0].textContent = b.genre || ""; t.children[1].textContent = b.year || "";
  s.textContent = stars(b.rating); ab.textContent = b.about || "";
  wrap.append(img(b, ""), txt); body.append(wrap);
  $("modal").hidden = false; $("close").focus();
}
const closeModal = () => $("modal").hidden = true;

fetch("books.json").then(r => r.json()).then(data => {
  books = data;
  [...new Set(books.map(b => b.genre))].sort().forEach(g => $("genre").add(new Option(g, g)));
  render();
});
["search", "genre", "sort"].forEach(id => $(id).addEventListener("input", render));
$("tab-books").onclick = () => setView("books");
$("tab-authors").onclick = () => setView("authors");
$("close").onclick = closeModal;
$("modal").onclick = e => { if (e.target.id === "modal") closeModal(); };
document.addEventListener("keydown", e => { if (e.key === "Escape") closeModal(); });
