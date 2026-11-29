import express from "express";
import cors from "cors";
import helmet from "helmet";
import apiRoutes from "./routes/index.js";
import { errorHandler } from "./middlewares/errorHandler.js";
import { renderError } from "./views/responseView.js";

const app = express();

// 1. CORS Configuration
const allowedOrigins = [
  "https://puneproperty.ppiinfra.com",
  "https://puneproperties.ppiinfra.com",
  "http://localhost:3000",
  "http://localhost:3001"
];

if (process.env.FRONTEND_URL) {
  process.env.FRONTEND_URL.split(",").forEach(url => {
    const trimmed = url.trim();
    if (trimmed && !allowedOrigins.includes(trimmed)) {
      allowedOrigins.push(trimmed);
    }
  });
}

app.use(cors({
  origin: function (origin, callback) {
    if (!origin || allowedOrigins.includes(origin) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) {
      callback(null, true);
    } else {
      callback(new Error("CORS origin not allowed"));
    }
  },
  credentials: true,
  methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
  allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"]
}));

// 2. Helmet HTTP Security Headers
app.use(helmet({
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// 3. Body Parsers before routes
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 4. Request Logger
app.use((req, res, next) => {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
    next();
});

// 5. Health Check Endpoint (Root)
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

// 6. API Routes
app.use("/api", apiRoutes);

// 7. 404 Handler
app.use((req, res) => {
    return renderError(res, `Route ${req.originalUrl} not found`, 404);
});

// 8. Central Error Handler
app.use(errorHandler);

export default app;
