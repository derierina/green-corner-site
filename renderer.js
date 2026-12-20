// Код вікна: екрани та взаємодія з користувачем.
// Дані беремо з бази через window.api; правила й підрахунки — у app.js.
const CATEGORIES = ["Невибагливі", "Квітучі", "Декоративно-листяні"];

let plants = [];       // список із бази (кожен запис має id-рядок)
let activeCategory = "all";
let currentId = null;  // запис, відкритий для перегляду
let editingId = null;  // запис у формі (null — додаємо новий)
let cart = [];         // кошик: позиції { plantId, qty }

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

// Виклик методу window.api: повертає data або кидає помилку з текстом error
async function call(method, ...args) {
  if (!window.api || typeof window.api[method] !== "function") {
    throw new Error("Міст недоступний: запустіть програму через npm start і перезапустіть її після змін у preload.js");
  }
  const answer = await window.api[method](...args);
  if (!answer.ok) throw new Error(answer.error);
  return answer.data;
}

// Запис в історію дій (якщо не вдалося — не заважаємо основній дії)
async function logAction(text) {
  try { await call("historyCreate", text); } catch { /* ігноруємо */ }
}

// ---------- Дані ----------
async function loadPlants() {
  $("list-error").textContent = "";
  $("status").textContent = "Завантаження…";
  try {
    plants = await call("plantsList");
  } catch (error) {
    $("list-error").textContent = error.message;
  }
  $("status").textContent = "";
  renderList();
  renderCart();
  loadHistory();
  loadOrders();
}

async function loadHistory() {
  const box = $("history-list");
  box.replaceChildren();
  try {
    const items = await call("historyList");
    for (const item of items.slice(0, 5)) {
      box.append(h("li", "", new Date(item.created_at).toLocaleString("uk-UA") + " — " + item.action));
    }
    if (!items.length) box.append(h("li", "", "Поки порожньо"));
  } catch {
    box.append(h("li", "", "Історія недоступна"));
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
  const result = filterAndSort(plants, {
    query: $("search").value,
    category: activeCategory,
    sort: $("sort").value,
  });
  const sum = summarize(result);
  $("summary").textContent = `Знайдено рослин: ${sum.count} · Загальна вартість: ${sum.total} грн`;

  const list = $("list");
  list.replaceChildren();
  for (const p of result) {
    const card = h("div", "card");
    card.tabIndex = 0;
    const buy = h("button", "btn", "До кошика");
    buy.type = "button";
    buy.setAttribute("aria-label", "До кошика: " + p.name);
    buy.addEventListener("click", (e) => { e.stopPropagation(); putInCart(p.id); });
    card.append(h("div", "arch", p.emoji), h("span", "tag", p.category), h("h3", "", p.name),
      h("p", "", p.note), h("p", "price", p.price + " грн"), buy);
    card.addEventListener("click", () => openPlant(p.id));
    card.addEventListener("keydown", (e) => {
      if (e.target === card && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); openPlant(p.id); }
    });
    list.append(card);
  }
  $("no-results").textContent = result.length || $("list-error").textContent
    ? "" : "Нічого не знайдено. Спробуйте іншу назву або категорію.";
}

// ---------- Екран 2: перегляд ----------
function openPlant(id) {
  const p = plants.find((item) => item.id === id);
  if (!p) return showScreen("list");
  currentId = id;
  $("view-error").textContent = "";
  $("v-emoji").textContent = p.emoji;
  $("v-category").textContent = p.category;
  $("v-name").textContent = p.name;
  $("v-note").textContent = p.note || "Опису поки немає.";
  $("v-price").textContent = p.price + " грн";
  showScreen("view");
}

// ---------- Екран 3: форма ----------
function openForm(id = null) {
  closeCart();
  editingId = id;
  $("form-error").textContent = "";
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

$("plant-form").addEventListener("submit", async (e) => {   // Enter у полі = submit
  e.preventDefault();
  $("form-error").textContent = "";
  const data = {
    name: $("f-name").value.trim(),
    category: $("f-category").value,
    price: Number($("f-price").value),
    emoji: $("f-emoji").value.trim() || "🌿",
    note: $("f-note").value.trim(),
  };
  const check = validatePlant(data);      // швидка перевірка у вікні; головна — у db.js
  if (!check.ok) { $("form-error").textContent = check.error; return; }

  const saveButton = $("save-btn");
  saveButton.disabled = true;
  try {
    if (editingId === null) {
      await call("plantsCreate", data);
      await logAction("Додано: " + data.name);
      await loadPlants();
      showScreen("list");
    } else {
      const id = editingId;               // редагуємо за id, а не за номером у списку
      await call("plantsUpdate", id, data);
      await logAction("Змінено: " + data.name);
      await loadPlants();
      openPlant(id);
    }
  } catch (error) {
    $("form-error").textContent = error.message;
  } finally {
    saveButton.disabled = false;
  }
});
$("f-note").addEventListener("keydown", (e) => {
  if (e.key === "Enter" && e.ctrlKey) $("plant-form").requestSubmit();
});

// ---------- Кошик і замовлення (власна функція) ----------
function putInCart(plantId) {
  cart = addToCart(cart, plantId);
  $("cart-msg").textContent = "";
  renderCart();
}

function renderCart() {
  cart = cart.filter((l) => plants.some((p) => p.id === l.plantId));  // рослини, яких уже немає, прибираємо
  const lines = cartLines(cart, plants);
  const sum = cartSummary(cart, plants);
  $("cart-count").textContent = sum.count;
  const list = $("cart-items");
  list.replaceChildren();
  for (const l of lines) {
    const row = h("li", "cart__row");
    const button = (label, aria, action) => {
      const b = h("button", "qty", label);
      b.type = "button";
      b.setAttribute("aria-label", aria + ": " + l.name);
      b.addEventListener("click", action);
      return b;
    };
    row.append(
      h("span", "cart__name", l.emoji + " " + l.name),
      button("−", "Менше", () => { cart = changeQty(cart, l.plantId, -1); renderCart(); }),
      h("span", "cart__qty", String(l.qty)),
      button("+", "Більше", () => { cart = changeQty(cart, l.plantId, 1); renderCart(); }),
      h("span", "cart__sum", l.sum + " грн"),
      button("✕", "Видалити", () => { cart = removeFromCart(cart, l.plantId); renderCart(); }),
    );
    list.append(row);
  }
  $("cart-total").textContent = lines.length ? `Разом: ${sum.total} грн` : "Кошик поки порожній.";
  $("checkout-btn").disabled = lines.length === 0;
}

async function loadOrders() {
  const box = $("orders-list");
  box.replaceChildren();
  try {
    const orders = await call("ordersList");
    for (const o of orders.slice(0, 5)) {
      box.append(h("li", "", new Date(o.created_at).toLocaleString("uk-UA") + " — " + o.total + " грн, позицій: " + o.items.length));
    }
    if (!orders.length) box.append(h("li", "", "Поки немає замовлень"));
  } catch {
    box.append(h("li", "", "Замовлення недоступні"));
  }
}

function openCart() { $("cart-error").textContent = ""; $("cart").hidden = false; }
function closeCart() { $("cart").hidden = true; }

$("cart-open").addEventListener("click", openCart);
$("cart-close").addEventListener("click", closeCart);
$("to-cart-btn").addEventListener("click", () => putInCart(currentId));
$("checkout-btn").addEventListener("click", async () => {
  $("cart-error").textContent = "";
  $("cart-msg").textContent = "";
  $("checkout-btn").disabled = true;
  try {
    // У базу йдуть лише id та кількість; ціни рахує головний процес
    const order = await call("ordersCreate", cart.map(({ plantId, qty }) => ({ plantId, qty })));
    cart = [];
    renderCart();                             // кошик очищується одразу
    $("cart-msg").textContent = `Замовлення оформлено на ${order.total} грн`;
    await logAction("Замовлення на " + order.total + " грн");
    await loadOrders();
  } catch (error) {
    $("cart-error").textContent = error.message;
  } finally {
    renderCart();
  }
});

// ---------- Події ----------
$("search").addEventListener("input", renderList);
$("sort").addEventListener("change", renderList);
$("refresh-btn").addEventListener("click", loadPlants);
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
$("delete-btn").addEventListener("click", async () => {
  if (!confirm("Видалити запис?")) return;
  const plant = plants.find((p) => p.id === currentId);
  try {
    await call("plantsDelete", currentId);    // видаляємо за id
    await logAction("Видалено: " + plant.name);
    await loadPlants();
    showScreen("list");
  } catch (error) {
    $("view-error").textContent = error.message;
  }
});
document.addEventListener("keydown", (e) => {          // Esc закриває форму або перегляд
  if (e.key !== "Escape") return;
  if (!$("cart").hidden) closeCart();
  else if (!$("screen-form").hidden) closeForm();
  else if (!$("screen-view").hidden) showScreen("list");
});

// Перевірка зв'язку з головним процесом через міст
$("ping-btn").addEventListener("click", async () => {
  try {
    $("ping-result").textContent = "Зв'язок є: " + await call("ping");
  } catch (error) {
    $("ping-result").textContent = "Помилка виклику ping: " + error.message;
  }
});

// Дії з меню програми (Файл → Новий запис, Кошик) і гарячі клавіші Ctrl+N, Ctrl+B
if (window.api && window.api.onMenuAction) {
  window.api.onMenuAction((action) => {
    if (action === "new-plant" && $("screen-form").hidden) openForm();   // форма вже відкрита — нічого не робимо
    if (action === "open-cart") openCart();
  });
}

// Запуск
for (const c of CATEGORIES) $("f-category").append(new Option(c, c));
renderFilters();
loadPlants();