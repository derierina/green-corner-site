// Код вікна («гість»): екрани, пошук, перегляд і форма.
// Дані поки з масиву-заглушки; базу даних додамо в практичній роботі №6.
const CATEGORIES = ["Невибагливі", "Квітучі", "Декоративно-листяні"];

let plants = [
  { id: 1, name: "Монстера", category: "Декоративно-листяні", note: "Велике різьблене листя для світлої кімнати.", price: 650, emoji: "🌿" },
  { id: 2, name: "Спатифілум", category: "Квітучі", note: "Білі покривала та темне листя, любить вологий ґрунт.", price: 390, emoji: "🤍" },
  { id: 3, name: "Сансевієрія", category: "Невибагливі", note: "Пряме щільне листя, спокійно переносить рідкий полив.", price: 320, emoji: "🌱" },
  { id: 4, name: "Орхідея", category: "Квітучі", note: "Фаленопсис із витонченими квітами, любить розсіяне світло.", price: 550, emoji: "🌸" },
  { id: 5, name: "Заміокулькас", category: "Невибагливі", note: "Глянцеве листя, підходить для півтіні.", price: 480, emoji: "🍃" },
  { id: 6, name: "Фікус", category: "Декоративно-листяні", note: "Пишна крона, що прикрасить вітальню чи кабінет.", price: 520, emoji: "🌳" },
  { id: 7, name: "Каланхое", category: "Квітучі", note: "Компактний сукулент із яскравими дрібними квітами.", price: 220, emoji: "🌺" },
  { id: 8, name: "Кактус міні", category: "Невибагливі", note: "Маленький мешканець сонячного підвіконня.", price: 150, emoji: "🌵" },
];
let nextId = plants.length + 1;
let activeCategory = "all";
let currentId = null;  // запис, відкритий для перегляду
let editingId = null;  // запис у формі (null — додаємо новий)

const $ = (id) => document.getElementById(id);

// Створює елемент із текстом. textContent не виконує HTML, тому ввід користувача безпечний.
function h(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function showScreen(name) {
  for (const screen of document.querySelectorAll(".screen")) {
    screen.hidden = screen.id !== "screen-" + name;
  }
}

// ---------- Екран 1: список ----------
function renderFilters() {
  const box = $("filters");
  box.replaceChildren();
  for (const [value, label] of [["all", "Усі рослини"], ...CATEGORIES.map((c) => [c, c])]) {
    const b = h("button", "", label);
    b.type = "button";
    b.dataset.category = value;
    b.setAttribute("aria-pressed", String(value === activeCategory));
    box.append(b);
  }
}

function renderList() {
  const query = $("search").value.trim().toLowerCase();
  const sort = $("sort").value;
  const result = plants.filter((p) =>
    p.name.toLowerCase().includes(query) &&
    (activeCategory === "all" || p.category === activeCategory));
  if (sort !== "default") result.sort((a, b) => (sort === "asc" ? a.price - b.price : b.price - a.price));

  const list = $("list");
  list.replaceChildren();
  for (const p of result) {
    const card = h("div", "card");
    card.tabIndex = 0;
    card.setAttribute("role", "button");
    card.append(h("div", "arch", p.emoji), h("span", "tag", p.category), h("h3", "", p.name),
      h("p", "", p.note), h("p", "price", p.price + " грн"));
    card.addEventListener("click", () => openPlant(p.id));
    card.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openPlant(p.id); } });
    list.append(card);
  }
  $("no-results").textContent = result.length ? "" : "Нічого не знайдено. Спробуйте іншу назву або категорію.";
}

// ---------- Екран 2: перегляд ----------
function openPlant(id) {
  const p = plants.find((item) => item.id === id);
  currentId = id;
  $("v-emoji").textContent = p.emoji;
  $("v-category").textContent = p.category;
  $("v-name").textContent = p.name;
  $("v-note").textContent = p.note || "Опису поки немає.";
  $("v-price").textContent = p.price + " грн";
  showScreen("view");
}

// ---------- Екран 3: форма ----------
function openForm(id = null) {
  editingId = id;
  const p = id === null ? { name: "", category: CATEGORIES[0], price: "", emoji: "🌿", note: "" }
    : plants.find((item) => item.id === id);
  $("form-title").textContent = id === null ? "Нова рослина" : "Редагування: " + p.name;
  $("f-name").value = p.name;
  $("f-category").value = p.category;
  $("f-price").value = p.price;
  $("f-emoji").value = p.emoji;
  $("f-note").value = p.note;
  showScreen("form");
  $("f-name").focus();
}

function closeForm() {
  if (editingId === null) showScreen("list"); else openPlant(editingId);
}

$("plant-form").addEventListener("submit", (e) => {   // Enter у полі = submit
  e.preventDefault();
  const data = {
    name: $("f-name").value.trim(),
    category: $("f-category").value,
    price: Number($("f-price").value),
    emoji: $("f-emoji").value.trim() || "🌿",
    note: $("f-note").value.trim(),
  };
  if (!data.name) return;
  if (editingId === null) {
    plants.push({ id: nextId++, ...data });
    renderList();
    showScreen("list");
  } else {
    Object.assign(plants.find((p) => p.id === editingId), data);
    renderList();
    openPlant(editingId);
  }
});
$("f-note").addEventListener("keydown", (e) => {
  if (e.key === "Enter" && e.ctrlKey) $("plant-form").requestSubmit();
});

// ---------- Події ----------
$("search").addEventListener("input", renderList);
$("sort").addEventListener("change", renderList);
$("filters").addEventListener("click", (e) => {
  const b = e.target.closest("[data-category]");
  if (!b) return;
  activeCategory = b.dataset.category;
  renderFilters();
  renderList();
});
$("add-btn").addEventListener("click", () => openForm());
$("back-btn").addEventListener("click", () => showScreen("list"));
$("edit-btn").addEventListener("click", () => openForm(currentId));
$("cancel-btn").addEventListener("click", closeForm);
$("delete-btn").addEventListener("click", () => {
  if (!confirm("Видалити цю рослину?")) return;
  plants = plants.filter((p) => p.id !== currentId);
  renderList();
  showScreen("list");
});
document.addEventListener("keydown", (e) => {          // Esc закриває форму або перегляд
  if (e.key !== "Escape") return;
  if (!$("screen-form").hidden) closeForm();
  else if (!$("screen-view").hidden) showScreen("list");
});

// Перевірка зв'язку з головним процесом через міст
$("ping-btn").addEventListener("click", async () => {
  const out = $("ping-result");
  // Немає window.api: сторінку відкрито не в Electron або preload.js не завантажився
  if (!window.api || typeof window.api.ping !== "function") {
    out.textContent = "window.api не знайдено: запустіть програму через npm start і перевірте preload.js";
    return;
  }
  try {
    const answer = await window.api.ping();
    out.textContent = answer.ok ? "Зв'язок є: " + answer.data : "Помилка відповіді";
  } catch (error) {
    // Наприклад, у main.js немає ipcMain.handle('ping', ...)
    out.textContent = "Помилка виклику ping: " + error.message;
    console.error(error);
  }
});

// Запуск
for (const c of CATEGORIES) $("f-category").append(new Option(c, c));
renderFilters();
renderList();