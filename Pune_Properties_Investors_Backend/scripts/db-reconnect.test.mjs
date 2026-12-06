import assert from "node:assert/strict";
import { test } from "node:test";

test("a query reconnects after a transient MySQL failure", async (context) => {
    process.env.NODE_ENV = "test";
    process.env.USE_IN_MEMORY_DB = "false";
    process.env.MYSQL_HOST = "database.test";
    process.env.MYSQL_USER = "test-user";
    process.env.MYSQL_DATABASE = "test-database";
    delete process.env.DATABASE_URL;

    let connectionChecks = 0;
    let failNextPropertyQuery = true;

    const fakePool = {
        on() {},
        async getConnection() {
            connectionChecks += 1;
            return {
                async query(sql) {
                    if (sql.startsWith("SELECT DATABASE()")) {
                        return [[{ db: "test-database" }], []];
                    }
                    return [[], []];
                },
                release() {},
            };
        },
        async execute(sql) {
            if (sql === "SELECT * FROM properties" && failNextPropertyQuery) {
                failNextPropertyQuery = false;
                const error = new Error("temporary database timeout");
                error.code = "ETIMEDOUT";
                throw error;
            }
            return [[], []];
        },
        async query() {
            return [[{ ok: 1 }], []];
        },
        async end() {},
    };

    context.mock.module("mysql2/promise", {
        exports: {
            default: {
                createPool() {
                    return fakePool;
                },
            },
        },
    });

    const { connectDB, isDBConnected, query } = await import("../src/config/db.js");
    await connectDB();
    assert.equal(connectionChecks, 1);

    assert.deepEqual(await query("SELECT * FROM properties"), []);
    assert.equal(connectionChecks, 2);
    assert.equal(isDBConnected(), true);
});
