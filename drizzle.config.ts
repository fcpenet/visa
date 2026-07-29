import type { Config } from "drizzle-kit";
import { config as loadEnv } from "dotenv";

loadEnv({ path: ".env.local" });

const url = process.env.TURSO_DATABASE_URL || "file:./local.db";

const config: Config = url.startsWith("file:")
  ? {
      schema: "./lib/db/schema.ts",
      out: "./drizzle/migrations",
      dialect: "sqlite",
      dbCredentials: { url },
    }
  : {
      schema: "./lib/db/schema.ts",
      out: "./drizzle/migrations",
      dialect: "turso",
      dbCredentials: { url, authToken: process.env.TURSO_AUTH_TOKEN! },
    };

export default config;
