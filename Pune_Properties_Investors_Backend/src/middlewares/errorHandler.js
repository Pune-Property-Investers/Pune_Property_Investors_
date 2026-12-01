import { renderError } from "../views/responseView.js";

/**
 * Centralized error-handling middleware
 * Never leaks internal database errors or stack traces in production.
 */
export const errorHandler = (err, req, res, next) => {
    const isCorsError = err?.message?.includes("CORS");
    const statusCode = isCorsError ? 403 : (err.statusCode || err.status || 500);
    const isProduction = process.env.NODE_ENV === "production";

    console.error(
        JSON.stringify({
            level: "error",
            event: "request_error",
            method: req.method,
            url: req.originalUrl,
            statusCode,
            message: err.message,
            timestamp: new Date().toISOString()
        })
    );

    if (res.headersSent) {
        return next(err);
    }

    const clientMessage =
        statusCode >= 500 && isProduction
            ? "Internal Server Error"
            : err.message || "Internal Server Error";

    return renderError(
        res,
        clientMessage,
        statusCode,
        !isProduction && process.env.NODE_ENV === "development" ? { stack: err.stack } : null
    );
};
