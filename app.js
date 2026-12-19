// Логіка сайту: прості функції без звернення до сторінки (document) і до бази даних.
// Кожна функція отримує дані як параметри й повертає результат.

// Пошук рослин за назвою (без урахування регістру)
function searchPlants(plants, query) {
  const q = String(query || "").trim().toLowerCase();
  return plants.filter((p) => p.name.toLowerCase().includes(q));
}

// Додавання рослини: повертає новий масив. Якщо в запису немає id, створюється тимчасовий
function addPlant(plants, plant) {
  const id = plant.id || "tmp-" + Date.now() + "-" + plants.length;
  return [...plants, { ...plant, id }];
}

// Видалення рослини за id: повертає новий масив без неї
function removePlant(plants, id) {
  return plants.filter((p) => p.id !== id);
}

// Підсумок: кількість рослин і загальна вартість у гривнях
function summarize(plants) {
  return { count: plants.length, total: plants.reduce((sum, p) => sum + p.price, 0) };
}

// Перевірка запису: назва непорожня й до 50 символів, ціна — число більше нуля
function validatePlant(plant) {
  if (typeof plant.name !== "string" || plant.name.trim() === "") {
    return { ok: false, error: "Назва не може бути порожньою" };
  }
  if (plant.name.length > 50) return { ok: false, error: "Назва: не довше 50 символів" };
  if (typeof plant.price !== "number" || !(plant.price > 0)) {
    return { ok: false, error: "Ціна: число більше нуля" };
  }
  return { ok: true, error: "" };
}

// Каталог: пошук + фільтр за категорією + сортування за ціною
function filterAndSort(plants, { query = "", category = "all", sort = "default" } = {}) {
  const result = searchPlants(plants, query).filter((p) => category === "all" || p.category === category);
  if (sort === "asc") result.sort((a, b) => a.price - b.price);
  if (sort === "desc") result.sort((a, b) => b.price - a.price);
  return result;
}

// ---------- Кошик ----------
// Кошик — масив позицій { plantId, qty }

// Додає одну штуку рослини (до 99 на позицію); повертає новий масив
function addToCart(cart, plantId) {
  const line = cart.find((l) => l.plantId === plantId);
  if (!line) return [...cart, { plantId, qty: 1 }];
  return cart.map((l) => (l.plantId === plantId ? { ...l, qty: Math.min(99, l.qty + 1) } : l));
}

// Змінює кількість на delta; якщо стало менше 1 — позицію прибираємо
function changeQty(cart, plantId, delta) {
  return cart
    .map((l) => (l.plantId === plantId ? { ...l, qty: Math.min(99, l.qty + delta) } : l))
    .filter((l) => l.qty >= 1);
}

// Прибирає позицію з кошика
function removeFromCart(cart, plantId) {
  return cart.filter((l) => l.plantId !== plantId);
}

// Рядки кошика з назвою й ціною зі списку рослин (рослини, яких уже немає, пропускаємо)
function cartLines(cart, plants) {
  const lines = [];
  for (const l of cart) {
    const p = plants.find((x) => x.id === l.plantId);
    if (p) lines.push({ plantId: p.id, name: p.name, emoji: p.emoji, price: p.price, qty: l.qty, sum: p.price * l.qty });
  }
  return lines;
}

// Підсумок кошика: кількість штук і загальна сума
function cartSummary(cart, plants) {
  const lines = cartLines(cart, plants);
  return { count: lines.reduce((s, l) => s + l.qty, 0), total: lines.reduce((s, l) => s + l.sum, 0) };
}