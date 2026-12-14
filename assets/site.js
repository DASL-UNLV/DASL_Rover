const status = document.querySelector("#bom-status");
const toolbar = document.querySelector("#bom-toolbar");
const table = document.querySelector("#bom-table");
const rows = document.querySelector("#bom-rows");
const category = document.querySelector("#bom-category");
const search = document.querySelector("#bom-search");

function parseCsv(csv) {
  const records = [];
  let row = [];
  let field = "";
  let quoted = false;

  for (let index = 0; index < csv.length; index += 1) {
    const character = csv[index];
    if (character === '"') {
      if (quoted && csv[index + 1] === '"') {
        field += '"';
        index += 1;
      } else {
        quoted = !quoted;
      }
    } else if (!quoted && character === ",") {
      row.push(field);
      field = "";
    } else if (!quoted && (character === "\r" || character === "\n")) {
      if (character === "\r" && csv[index + 1] === "\n") index += 1;
      row.push(field);
      if (row.some(Boolean)) records.push(row);
      row = [];
      field = "";
    } else {
      field += character;
    }
  }

  if (quoted) throw new Error("Unclosed CSV field");
  row.push(field);
  if (row.some(Boolean)) records.push(row);
  return records;
}

async function loadBom() {
  status.textContent = "Loading the bill of materials…";
  try {
    const response = await fetch("bom/rover-bom.csv");
    if (!response.ok) throw new Error("CSV request failed");

    const [header, ...entries] = parseCsv(await response.text());
    const columns = ["Category", "Part", "Specification", "Quantity"];
    const indexes = columns.map((name) => header?.indexOf(name) ?? -1);
    if (indexes.includes(-1)) throw new Error("Required BOM columns are missing");

    const parts = entries.map((entry) => {
      const [group, name, spec, quantity] = indexes.map((index) => entry[index] ?? "");
      return { group, name, spec, quantity };
    });

    for (const group of new Set(parts.map((part) => part.group).filter(Boolean))) {
      category.add(new Option(group, group));
    }

    function render() {
      const query = search.value.trim().toLowerCase();
      const matches = parts.filter((part) =>
        (!category.value || part.group === category.value) &&
        `${part.name} ${part.spec} ${part.group}`.toLowerCase().includes(query)
      );

      const body = document.createDocumentFragment();
      for (const part of matches) {
        const row = document.createElement("tr");
        const name = document.createElement("th");
        name.scope = "row";
        name.textContent = part.name;
        row.append(name);
        row.insertCell().textContent = part.spec;
        row.insertCell().textContent = part.group;
        const quantity = row.insertCell();
        quantity.className = "qty";
        quantity.textContent = part.quantity;
        body.append(row);
      }

      rows.replaceChildren(body);
      table.hidden = matches.length === 0;
      status.textContent = matches.length
        ? `${matches.length} of ${parts.length} parts`
        : "No parts match your filters.";
    }

    category.addEventListener("change", render);
    search.addEventListener("input", render);
    toolbar.hidden = false;
    render();
  } catch {
    status.textContent = "The parts list could not be loaded. Use the CSV download above.";
  }
}

const navLinks = [...document.querySelectorAll(".sidebar-nav a")];
const sections = navLinks.map((link) => document.querySelector(link.hash));
const topbar = document.querySelector(".topbar");
let navigationUpdate = 0;

function updateNavigation() {
  const threshold = topbar.getBoundingClientRect().bottom + 60;
  let active = 0;
  for (const [index, section] of sections.entries()) {
    if (section.getBoundingClientRect().top <= threshold) active = index;
  }
  if (window.scrollY > 0 && Math.ceil(window.scrollY + window.innerHeight) >= document.documentElement.scrollHeight) {
    active = sections.length - 1;
  }

  for (const [index, link] of navLinks.entries()) {
    if (index === active) link.setAttribute("aria-current", "location");
    else link.removeAttribute("aria-current");
  }
}

function scheduleNavigationUpdate() {
  cancelAnimationFrame(navigationUpdate);
  navigationUpdate = requestAnimationFrame(updateNavigation);
}

window.addEventListener("scroll", scheduleNavigationUpdate, { passive: true });
window.addEventListener("resize", scheduleNavigationUpdate);
window.addEventListener("hashchange", scheduleNavigationUpdate);
const viewer = document.querySelector("#viewer");
const gallery = [...document.querySelectorAll(".guide-image")];
const zoom = document.querySelector("#zoom-photo");
const photo = zoom.querySelector("img");
const caption = document.querySelector("#image-caption");
let currentPhoto = 0;

function resetZoom() {
  zoom.classList.remove("zoomed");
  zoom.setAttribute("aria-label", "Zoom in");
  zoom.parentElement.scrollTo(0, 0);
}

function showPhoto(index) {
  currentPhoto = (index + gallery.length) % gallery.length;
  const link = gallery[currentPhoto];
  photo.src = link.href;
  photo.alt = link.querySelector("img").alt;
  caption.textContent = `${currentPhoto + 1} / ${gallery.length} · ${photo.alt}`;
  resetZoom();
  if (!viewer.open) viewer.showModal();
}

gallery.forEach((link, index) => {
  link.addEventListener("click", (event) => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    showPhoto(index);
  });
});

zoom.addEventListener("click", (event) => {
  if (zoom.classList.contains("zoomed")) {
    resetZoom();
    return;
  }

  const bounds = photo.getBoundingClientRect();
  const x = event.detail ? (event.clientX - bounds.left) / bounds.width : 0.5;
  const y = event.detail ? (event.clientY - bounds.top) / bounds.height : 0.5;
  zoom.classList.add("zoomed");
  photo.style.setProperty("--zoom-width", Math.max(photo.naturalWidth, bounds.width * 1.75) + "px");
  zoom.setAttribute("aria-label", "Zoom out");
  const pane = zoom.parentElement;
  pane.scrollTo(photo.width * x - pane.clientWidth / 2, photo.height * y - pane.clientHeight / 2);
});

document.querySelector("#previous-photo").addEventListener("click", () => showPhoto(currentPhoto - 1));
document.querySelector("#next-photo").addEventListener("click", () => showPhoto(currentPhoto + 1));
document.querySelector("#close-photo").addEventListener("click", () => viewer.close());
viewer.addEventListener("keydown", (event) => {
  if (zoom.classList.contains("zoomed")) return;
  if (event.key === "ArrowLeft") showPhoto(currentPhoto - 1);
  if (event.key === "ArrowRight") showPhoto(currentPhoto + 1);
});
viewer.addEventListener("click", (event) => {
  if (event.target === viewer) viewer.close();
});

updateNavigation();
loadBom().then(() => {
  // The CSV expands the table above the guide after the initial anchor jump.
  const target = document.getElementById(location.hash.slice(1));
  if (target && sections.includes(target)) target.scrollIntoView();
  updateNavigation();
});
