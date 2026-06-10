import * as SQLite from 'expo-sqlite';

const db = SQLite.openDatabaseSync('galeria.db');

export async function initDB() {
  await db.execAsync(`
    CREATE TABLE IF NOT EXISTS photos (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT NOT NULL,
      image_uri TEXT NOT NULL,
      latitude REAL,
      longitude REAL,
      created_at TEXT NOT NULL
    );
  `);
}

export async function insertPhoto(title, imageUri, latitude, longitude) {
  const createdAt = new Date().toISOString();
  await db.runAsync(
    'INSERT INTO photos (title, image_uri, latitude, longitude, created_at) VALUES (?, ?, ?, ?, ?)',
    [title, imageUri, latitude, longitude, createdAt]
  );
}

export async function getAllPhotos() {
  return await db.getAllAsync('SELECT * FROM photos ORDER BY created_at DESC');
}

export async function deletePhoto(id) {
  await db.runAsync('DELETE FROM photos WHERE id = ?', [id]);
}

export async function updatePhotoTitle(id, newTitle) {
  await db.runAsync(
    'UPDATE photos SET title = ? WHERE id = ?',
    [newTitle, id]
  );
}