import express from "express";
import apiRoutes from "./routes/index.js";
import { applySecurity } from "./config/security.js";
import { errorHandler } from "./middlewares/errorHandler.js";
import { renderError } from "./views/responseView.js";

const app = express();

// 1. Security Headers (Helmet + CSP), CORS, and Global API Rate Limiter
applySecurity(app);

// 2. Body Parsers before routes
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 3. Request Logger
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
});

// 4. Health Check Endpoint (Root)
app.get("/health", (req, res) => {
    res.status(200).json({
        status: "ok",
        service: "ppi-backend"
    });
});

// Root Welcome Endpoint
app.get("/", (req, res) => {
    res.json({
        name: "Pune Property Investors API",
        version: "1.0.0",
        docs: "/api/health"
    });
});

// 5. API Routes
app.use("/api", apiRoutes);

// 6. 404 Handler
app.use((req, res) => {
    return renderError(res, `Route ${req.originalUrl} not found`, 404);
});

// 7. Central Error Handler
app.use(errorHandler);

export default app;
