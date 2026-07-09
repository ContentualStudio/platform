import "reflect-metadata";
import { existsSync, readFileSync } from "fs";
import { resolve } from "path";
import { DataSource } from "typeorm";
import databaseConfig from "../config/database.config";

function loadEnvFile(fileName: string) {
  const filePath = resolve(process.cwd(), fileName);

  if (!existsSync(filePath)) {
    return;
  }

  for (const line of readFileSync(filePath, "utf8").split("\n")) {
    const trimmed = line.trim();

    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }

    const separatorIndex = trimmed.indexOf("=");

    if (separatorIndex === -1) {
      continue;
    }

    const key = trimmed.slice(0, separatorIndex).trim();
    const value = trimmed.slice(separatorIndex + 1).trim();

    process.env[key] ??= value;
  }
}

loadEnvFile(".env.local");
loadEnvFile(".env");

const { database } = databaseConfig();

const dataSource = new DataSource({
  type: "postgres",
  url: database.url,
  ssl: database.ssl ? { rejectUnauthorized: false } : false,
  entities: ["src/**/*.entity.ts"],
  migrations: ["src/database/migrations/*.ts"],
  logging: database.logging,
});

export default dataSource;
