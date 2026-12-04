const $ = id => document.getElementById(id);
const cover = b => b.cover || (b.isbn ? `https://covers.openlibrary.org/b/isbn/${b.isbn}-L.jpg?default=false` : fallback(b.title));
const fallback = t => "data:image/svg+xml;utf8," + encodeURIComponent(
  `<svg xmlns='http://www.w3.org/2000/svg' width='300' height='450'><rect width='100%' height='100%' fill='#334155'/><text x='150' y='225' fill='#e2e8f0' font-size='20' text-anchor='middle' font-family='sans-serif'>${t.replace(/[<&>]/g,'')}</text></svg>`);
const stars = r => "★".repeat(Math.round(r)) + "☆".repeat(5 - Math.round(r)) + ` ${r.toFixed(1)}`;
let books = [], view = "books";

function img(b, cls) {
  const el = document.createElement("img");
  el.className = cls; el.alt = `Cover of ${b.title}`; el.loading = "lazy";
  el.src = cover(b); el.onerror = () => { el.onerror = null; el.src = fallback(b.title); };
  return el;
}

function render() {
  const q = $("search").value.toLowerCase(), g = $("genre").value, s = $("sort").value;
  const filtered = books.filter(b => (!g || b.genre === g) && (b.title + b.author).toLowerCase().includes(q));
  const list = [...filtered].sort((a, b) => s === "title" ? a.title.localeCompare(b.title) : s === "year" ? b.year - a.year : b.rating - a.rating);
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
  t.children[0].textContent = b.genre; t.children[1].textContent = b.year;
  s.textContent = stars(b.rating); ab.textContent = b.about;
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
