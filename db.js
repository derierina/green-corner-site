// Уся розмова з базою MongoDB відбувається лише в цьому файлі.
const { MongoClient, ObjectId } = require('mongodb');

// ---- Налаштування ----
const URI = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017';
const DB_NAME = 'green_corner';   // назва бази
const PLANTS = 'plants';          // колекція 1: рослини
const HISTORY = 'history';        // колекція 2: історія дій
const ORDERS = 'orders';          // колекція 3: замовлення
const CATEGORIES = ['Невибагливі', 'Квітучі', 'Декоративно-листяні'];

let client = null;
let db = null;

// Підключення до бази. Виконується один раз, далі повертає готове з'єднання
async function connect() {
  if (db) return db;
  try {
    client = new MongoClient(URI, { serverSelectionTimeoutMS: 5000 });
    await client.connect();
    db = client.db(DB_NAME);
  } catch (err) {
    client = null;
    db = null;
    throw new Error('Не вдалося підключитися до MongoDB. Перевірте, що служба запущена. (' + err.message + ')');
  }
  await seed();
  return db;
}

// Тестові дані: додаються, лише якщо колекція порожня
async function seed() {
  const plants = db.collection(PLANTS);
  if ((await plants.countDocuments()) === 0) {
    const data = [
      ['Монстера', 'Декоративно-листяні', 650, '🌿', 'Велике різьблене листя для світлої кімнати.'],
      ['Спатифілум', 'Квітучі', 390, '🤍', 'Білі покривала та темне листя, любить вологий ґрунт.'],
      ['Сансевієрія', 'Невибагливі', 320, '🌱', 'Пряме щільне листя, спокійно переносить рідкий полив.'],
      ['Орхідея', 'Квітучі', 550, '🌸', 'Фаленопсис із витонченими квітами, любить розсіяне світло.'],
      ['Заміокулькас', 'Невибагливі', 480, '🍃', 'Глянцеве листя, підходить для півтіні.'],
      ['Фікус', 'Декоративно-листяні', 520, '🌳', 'Пишна крона, що прикрасить вітальню чи кабінет.'],
      ['Каланхое', 'Квітучі', 220, '🌺', 'Компактний сукулент із яскравими дрібними квітами.'],
      ['Кактус міні', 'Невибагливі', 150, '🌵', 'Маленький мешканець сонячного підвіконня.'],
      ['Алое вера', 'Невибагливі', 180, '🪴', 'Лікарська рослина для сонячного вікна.'],
      ['Хлорофітум', 'Невибагливі', 140, '🍀', 'Швидко росте й очищує повітря в кімнаті.'],
    ];
    await plants.insertMany(data.map(([name, category, price, emoji, note]) =>
      ({ name, category, price, emoji, note, created_at: new Date() })));
  }
}

// Перевірка даних із вікна. Невалідні дані = помилка українською
function cleanPlant(data) {
  if (typeof data !== 'object' || data === null) throw new Error('Некоректні дані');
  const { name, category, note = '', emoji = '🌿', price } = data;
  if (typeof name !== 'string' || name.trim() === '' || name.length > 50) {
    throw new Error('Назва: непорожній текст до 50 символів');
  }
  if (typeof category !== 'string' || !CATEGORIES.includes(category)) {
    throw new Error('Категорія: оберіть одну зі списку');
  }
  if (typeof note !== 'string' || note.length > 200) throw new Error('Опис: текст до 200 символів');
  if (typeof emoji !== 'string' || emoji.trim() === '' || emoji.length > 8) {
    throw new Error('Емодзі: короткий текст до 8 символів');
  }
  if (typeof price !== 'number' || !Number.isFinite(price) || !(price > 0)) {
    throw new Error('Ціна: число більше нуля');
  }
  // Беремо лише дозволені поля: інші, що надійшли з вікна, ігноруємо
  return { name: name.trim(), category, note: note.trim(), emoji: emoji.trim(), price };
}

// id приходить рядком; перевіряємо формат і перетворюємо на ObjectId
function toObjectId(id) {
  if (typeof id !== 'string' || !/^[0-9a-fA-F]{24}$/.test(id)) throw new Error('Некоректний id');
  return new ObjectId(id);
}

// У вікно віддаємо id як рядок
function out(doc) {
  const { _id, ...rest } = doc;
  return { id: String(_id), ...rest };
}

// ---- Колекція 1: рослини ----
async function listPlants() {
  const d = await connect();
  const docs = await d.collection(PLANTS).find({}).sort({ created_at: 1, _id: 1 }).toArray();
  return docs.map(out);
}

async function createPlant(data) {
  const d = await connect();
  const doc = { ...cleanPlant(data), created_at: new Date() };
  const res = await d.collection(PLANTS).insertOne(doc);
  return out({ _id: res.insertedId, ...doc });
}

async function updatePlant(id, data) {
  const d = await connect();
  const res = await d.collection(PLANTS).updateOne({ _id: toObjectId(id) }, { $set: cleanPlant(data) });
  if (res.matchedCount === 0) throw new Error('Запис не знайдено');
  return { id };
}

async function removePlant(id) {
  const d = await connect();
  const res = await d.collection(PLANTS).deleteOne({ _id: toObjectId(id) });
  if (res.deletedCount === 0) throw new Error('Запис не знайдено');
  return { id };
}

// ---- Колекція 2: історія дій ----
async function addHistory(action) {
  const d = await connect();
  if (typeof action !== 'string' || action.trim() === '' || action.length > 100) {
    throw new Error('Дія: непорожній текст до 100 символів');
  }
  const doc = { action: action.trim(), created_at: new Date() };
  const res = await d.collection(HISTORY).insertOne(doc);
  return out({ _id: res.insertedId, ...doc });
}

async function listHistory() {
  const d = await connect();
  const docs = await d.collection(HISTORY).find({}).sort({ created_at: -1 }).limit(50).toArray();
  return docs.map(out);
}

// ---- Колекція 3: замовлення ----
// Вікно надсилає лише id рослин і кількість. Назви та ціни беремо з бази, а не з вікна,
// щоб ціну неможливо було підмінити.
async function createOrder(items) {
  const d = await connect();
  if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
    throw new Error('Замовлення: додайте від 1 до 50 позицій');
  }
  const wanted = new Map(); // id (рядок) -> кількість
  for (const item of items) {
    if (typeof item !== 'object' || item === null) throw new Error('Некоректна позиція замовлення');
    const id = String(toObjectId(item.plantId));
    if (!Number.isInteger(item.qty) || item.qty < 1) throw new Error('Кількість: ціле число від 1 до 99');
    const qty = (wanted.get(id) || 0) + item.qty;
    if (qty > 99) throw new Error('Кількість: ціле число від 1 до 99');
    wanted.set(id, qty);
  }
  const ids = [...wanted.keys()].map((id) => new ObjectId(id));
  const plants = await d.collection(PLANTS).find({ _id: { $in: ids } }).toArray();
  if (plants.length !== ids.length) throw new Error('Деяких рослин уже немає в каталозі');
  const lines = plants.map((p) => {
    const qty = wanted.get(String(p._id));
    return { plantId: String(p._id), name: p.name, price: p.price, qty, sum: p.price * qty };
  });
  const total = lines.reduce((sum, l) => sum + l.sum, 0);
  const doc = { items: lines, total, status: 'нове', created_at: new Date() };
  const res = await d.collection(ORDERS).insertOne(doc);
  return out({ _id: res.insertedId, ...doc });
}

async function listOrders() {
  const d = await connect();
  const docs = await d.collection(ORDERS).find({}).sort({ created_at: -1 }).limit(10).toArray();
  return docs.map(out);
}

async function close() {
  if (client) await client.close();
  client = null;
  db = null;
}

module.exports = {
  connect, close,
  listPlants, createPlant, updatePlant, removePlant,
  addHistory, listHistory,
  createOrder, listOrders,
};