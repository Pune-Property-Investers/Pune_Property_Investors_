import { logEnvStatus } from "./config/env.js";
import app from "./app.js";
import { connectDB } from "./config/db.js";

const rawPort = process.env.PORT || 5000;
const isNamedPipeOrSocket = isNaN(Number(rawPort));

const startServer = async () => {
    logEnvStatus();

    try {
        await connectDB();
    } catch (err) {
        console.error(`❌ Fatal startup error: ${err.message}`);
        process.exit(1);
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
