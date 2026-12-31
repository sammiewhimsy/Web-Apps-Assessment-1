import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";

export function readConfig() {
  let env;
  try {
    // Read the file next to this module, even from a different folder.
    const file = new URL(".env", import.meta.url);
    env = parseEnv(readFileSync(file, "utf8"));
  } catch (error) {
    if (error.code === "ENOENT") {
      throw new Error("Create server/.env from server/.env.example.");
    }
    throw new Error("Cannot read server/.env. Save it as UTF-8 text.");
  }

  const uri = env.MONGODB_URI?.trim();
  if (!uri) {
    throw new Error("Add MONGODB_URI= on its own line in server/.env.");
  }
  if (uri.includes("REPLACE_WITH_") || /[<>]/.test(uri)) {
    throw new Error("Replace the URI placeholder and remove the brackets.");
  }
  if (!/^mongodb(?:\+srv)?:\/\/[^\s]+$/.test(uri)) {
    throw new Error("Use a mongodb:// or mongodb+srv:// URI on one line.");
  }

  const port = Number(env.PORT ?? 5000);
  if (!Number.isInteger(port) || port < 1 || port > 65535) {
    throw new Error("Set PORT=5000 in server/.env.");
  }
  return { uri, port };
}
