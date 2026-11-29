import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, "../.env") });
// Also fallback to root .env if present
dotenv.config();

import app from "./app.js";
import { connectDB } from "./config/db.js";

const rawPort = process.env.PORT || 5000;
const isNamedPipeOrSocket = isNaN(Number(rawPort));

const startServer = async () => {
    try {
        // Connect to database
        await connectDB();
    } catch (err) {
        console.warn("Database connection warning:", err.message);
    }

    if (isNamedPipeOrSocket) {
        app.listen(rawPort, () => {
            console.log(`Backend running on socket: ${rawPort}`);
        });
    } else {
        const port = Number(rawPort);
        app.listen(port, "0.0.0.0", () => {
            console.log(`Backend running on port ${port}`);
        });
    }
};

startServer();
