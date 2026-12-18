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