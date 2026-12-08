import mongoose from "mongoose";
import fs from "node:fs/promises";
import path from "node:path";

export async function restoreDatabase() {
    const database = mongoose.connection.db;

    if (!database) {
        throw new Error("Database connection unavailable");
    }

    const collections = [
        "users",
        "categories",
        "incidents",
        "notifications"
    ];

    for (const name of collections) {
        const existing = await database
            .collection(name)
            .findOne({});

        if (existing) {
            console.log("Existing database detected. Restore skipped.");
            return;
        }
    }

    const file = path.resolve(
        __dirname,
        "../../database/demo-data.json"
    );

    const content = await fs.readFile(file, "utf8");

    const records = mongoose.mongo.BSON.EJSON.parse(content);

    for (const name of collections) {
        if (!Array.isArray(records[name])) {
            throw new Error(`Invalid database records: ${name}`);
        }
    }

    for (const name of collections) {
        const documents = records[name];

        if (documents.length > 0) {
            await database
                .collection(name)
                .insertMany(documents);
        }

        console.log(`${name}: ${documents.length} records restored`);
    }

    console.log("Database restored successfully");
}