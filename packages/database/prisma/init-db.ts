import { Client } from "pg";
import * as dotenv from "dotenv";

dotenv.config();

async function initDatabase() {
  const databaseUrl = process.env.DATABASE_URL;

  if (!databaseUrl) {
    console.error("DATABASE_URL is not defined in environment variables.");
    process.exit(1);
  }

  // Парсим connection string, чтобы достать имя базы и подключиться к системной базе
  const url = new URL(databaseUrl);
  const dbName = url.pathname.replace(/^\//, "");

  // Подключаемся к стандартной системной базе (например, 'postgres'), чтобы иметь возможность создать новую
  url.pathname = "/postgres";

  const client = new Client({
    connectionString: url.toString(),
  });

  try {
    await client.connect();

    // Проверяем, существует ли база данных
    const res = await client.query(
      `SELECT 1 FROM pg_database WHERE datname = $1`,
      [dbName],
    );

    if (res.rowCount === 0) {
      console.log(`Database "${dbName}" does not exist. Creating...`);
      // Команды CREATE DATABASE нельзя выполнять через параметры ($1), поэтому экранируем имя через двойные кавычки для безопасности
      const safeDbName = dbName.replace(/"/g, '""');
      await client.query(`CREATE DATABASE "${safeDbName}"`);
      console.log(`Database "${dbName}" created successfully!`);
    } else {
      console.log(`Database "${dbName}" already exists.`);
    }
  } catch (error) {
    console.error("Error initializing database:", error);
    process.exit(1);
  } finally {
    await client.end();
  }
}

initDatabase();
