import "dotenv/config";
import mongoose from "mongoose";
import fs from "node:fs/promises";
import path from "node:path";

async function exportDatabase() {
    const uri = process.env.MONGODB_URI;

    if (!uri) {
        throw new Error("Database configuration missing");
    }

    await mongoose.connect(uri);

    const database = mongoose.connection.db;

    if (!database) {
        throw new Error("Database unavailable");
    }

    const collections = [
        "users",
        "categories",
        "incidents",
        "notifications"
    ];

    const records: Record<string, unknown[]> = {};

    for (const name of collections) {
        records[name] = await database
            .collection(name)
            .find({})
            .toArray();

        console.log(`${name}: ${records[name].length} records`);
    }

    const directory = path.resolve(
        __dirname,
        "../../database"
    );

    await fs.mkdir(directory, {
        recursive: true
    });

    await fs.writeFile(
        path.join(directory, "demo-data.json"),
        mongoose.mongo.BSON.EJSON.stringify(
            records,
            null,
            2,
            { relaxed: false }
        ),
        "utf8"
    );

    console.log("Database exported successfully");
}

exportDatabase()
    .catch(error => {
        console.error(error);
        process.exitCode = 1;
    })
    .finally(async () => {
        await mongoose.disconnect();
    });