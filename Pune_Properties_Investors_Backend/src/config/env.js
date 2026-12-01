import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(__dirname, "../..");
const backendEnvPath = path.join(backendRoot, ".env");
const wrongTxtEnvPath = path.join(backendRoot, ".env.txt");

let loadedFrom = null;

// Check backendRoot/.env, cwd/.env, and persistent parent directories (e.g. Hostinger domain root)
const candidateEnvPaths = [
    backendEnvPath,
    path.resolve(process.cwd(), ".env"),
    path.resolve(backendRoot, "../.env"),
    path.resolve(backendRoot, "../../.env"),
    path.resolve(backendRoot, "../../../.env")
];

const existingEnvPath = candidateEnvPaths.find((p) => fs.existsSync(p));

if (existingEnvPath) {
    const result = dotenv.config({ path: existingEnvPath });
    if (result.error) {
        console.error(`❌ Failed to parse .env at ${existingEnvPath}: ${result.error.message}`);
    } else {
        loadedFrom = existingEnvPath;
    }
} else {
    if (fs.existsSync(wrongTxtEnvPath)) {
        console.error(`❌ Found .env.txt at ${wrongTxtEnvPath} instead of .env. Rename it to .env.`);
    } else {
        console.warn(`⚠️ No .env file found at ${backendEnvPath} (if using Hostinger Environment Variables UI, this is normal).`);
    }
}

const isSet = (name) => Object.prototype.hasOwnProperty.call(process.env, name) && process.env[name] !== undefined;
const isNonEmpty = (name) => isSet(name) && String(process.env[name]).trim() !== "";

export const logEnvStatus = () => {
    const passwordStatus = !isSet("MYSQL_PASSWORD")
        ? "missing"
        : process.env.MYSQL_PASSWORD === ""
            ? "detected (empty)"
            : "detected (set)";

    console.log("🔧 Environment configuration:", {
        envFile: loadedFrom ? "loaded" : "not found",
        NODE_ENV: isNonEmpty("NODE_ENV") ? process.env.NODE_ENV : "not set (default: development)",
        PORT: isNonEmpty("PORT") ? "detected" : "not set (default: 5000)",
        DATABASE_URL: isNonEmpty("DATABASE_URL") ? "detected (set)" : "not set",
        MYSQL_HOST: isNonEmpty("MYSQL_HOST") ? "detected" : "missing",
        MYSQL_PORT: isNonEmpty("MYSQL_PORT") ? "detected" : "missing",
        MYSQL_USER: isNonEmpty("MYSQL_USER") ? "detected" : "missing",
        MYSQL_PASSWORD: passwordStatus,
        MYSQL_DATABASE: isNonEmpty("MYSQL_DATABASE") ? "detected" : "missing",
        MYSQL_SSL: isSet("MYSQL_SSL") ? "detected" : "not set (default: false)"
    });
};

export { backendEnvPath };
