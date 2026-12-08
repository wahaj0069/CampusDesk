import "dotenv/config";
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { Server } from "node:http";
import { AddressInfo } from "node:net";
import { performance } from "node:perf_hooks";
import mongoose, { Types } from "mongoose";
import bcrypt from "bcryptjs";
import app from "../src/app";
import User from "../src/models/user.model";
import Category from "../src/models/category.model";
import Incident from "../src/models/incident.model";
import { generateToken } from "../src/utils/token";

interface ExplainResult {
    executionStats: {
        nReturned: number;
        totalDocsExamined: number;
        executionTimeMillis: number;
    };
}

let server: Server;
let baseUrl: string;
let userToken: string;
let adminToken: string;
let userId: Types.ObjectId;

const databaseName = `campusdesk_perf_${randomUUID()}`;
const recordCount = 1000;

before(async () => {
    assert.ok(process.env.MONGODB_URI);

    await mongoose.connect(process.env.MONGODB_URI, {
        dbName: databaseName
    });

    await Promise.all([
        User.init(),
        Category.init(),
        Incident.init()
    ]);

    const password = await bcrypt.hash("Testing123!", 12);

    const user = await User.create({
        fullName: "Performance Student",
        email: "student@example.com",
        password,
        role: "user"
    });

    const other = await User.create({
        fullName: "Another Student",
        email: "other@example.com",
        password,
        role: "user"
    });

    const admin = await User.create({
        fullName: "Performance Administrator",
        email: "admin@example.com",
        password,
        role: "admin"
    });

    const category = await Category.create({
        name: "Performance Testing"
    });

    userId = new Types.ObjectId(user.id);

    userToken = generateToken(user.id);
    adminToken = generateToken(admin.id);

    const priorities = [
        "Low",
        "Medium",
        "High",
        "Critical"
    ] as const;

    const records = Array.from(
        { length: recordCount },
        (_, index) => {
            const createdAt = new Date(
                Date.now() - index * 60000
            );

            return {
                ticketNumber: `INC-PERF-${index + 1}`,
                title: `Campus technical issue ${index + 1}`,
                description: "Sample incident generated for database performance testing.",
                category: category._id,
                priority: priorities[index % priorities.length],
                status: "Open",
                reportedBy: index % 10 === 0
                    ? user._id
                    : other._id,
                location: "Campus Building",
                createdAt,
                updatedAt: createdAt
            };
        }
    );

    const started = performance.now();

    await Incident.insertMany(records);

    const elapsed = performance.now() - started;

    console.log(
        `Inserted ${recordCount} records in ${elapsed.toFixed(2)} ms`
    );

    server = app.listen(0, "127.0.0.1");
    await once(server, "listening");

    const address = server.address() as AddressInfo;

    baseUrl = `http://127.0.0.1:${address.port}/api`;
});

after(async () => {
    try {
        if (server) {
            await new Promise<void>(resolve => {
                server.close(() => resolve());
            });
        }

        if (mongoose.connection.name === databaseName) {
            await mongoose.connection.dropDatabase();
        }
    } finally {
        await mongoose.disconnect();
    }
});

async function request(path: string, token: string) {
    const started = performance.now();

    const response = await fetch(`${baseUrl}${path}`, {
        headers: {
            Authorization: `Bearer ${token}`
        }
    });

    const data = await response.json() as any;

    const elapsed = performance.now() - started;

    return {
        status: response.status,
        data,
        elapsed
    };
}

test("Database index reduces examined documents", async () => {
    const indexed = await Incident.find({
        reportedBy: userId
    })
        .sort({ createdAt: -1 })
        .limit(20)
        .hint({ reportedBy: 1, createdAt: -1 })
        .explain("executionStats") as unknown as ExplainResult;

    const unindexed = await Incident.find({
        reportedBy: userId
    })
        .sort({ createdAt: -1 })
        .limit(20)
        .hint({ $natural: 1 })
        .explain("executionStats") as unknown as ExplainResult;

    const indexedStats = indexed.executionStats;
    const unindexedStats = unindexed.executionStats;

    assert.ok(indexedStats);
    assert.ok(unindexedStats);

    assert.equal(indexedStats.nReturned, 20);
    assert.equal(unindexedStats.nReturned, 20);

    assert.ok(
        indexedStats.totalDocsExamined <
        unindexedStats.totalDocsExamined
    );

    console.log(
        `Indexed query examined ${indexedStats.totalDocsExamined} documents`
    );

    console.log(
        `Unindexed query examined ${unindexedStats.totalDocsExamined} documents`
    );

    console.log(
        `Indexed execution time: ${indexedStats.executionTimeMillis} ms`
    );

    console.log(
        `Unindexed execution time: ${unindexedStats.executionTimeMillis} ms`
    );
});

test("Pagination limits the number of returned records", async () => {
    const result = await request(
        "/incidents?page=1&limit=20",
        adminToken
    );

    assert.equal(result.status, 200);
    assert.equal(result.data.incidents.length, 20);
    assert.equal(result.data.pagination.total, recordCount);
    assert.equal(result.data.pagination.totalPages, 50);

    console.log(
        `Paginated API response: ${result.elapsed.toFixed(2)} ms`
    );
});

test("Consecutive pages do not contain duplicate records", async () => {
    const first = await request(
        "/incidents?page=1&limit=20",
        adminToken
    );

    const second = await request(
        "/incidents?page=2&limit=20",
        adminToken
    );

    assert.equal(first.status, 200);
    assert.equal(second.status, 200);

    const firstIds = new Set(
        first.data.incidents.map(
            (incident: { _id: string }) => incident._id
        )
    );

    assert.equal(second.data.incidents.length, 20);

    assert.ok(
        second.data.incidents.every(
            (incident: { _id: string }) =>
                !firstIds.has(incident._id)
        )
    );
});

test("User queries return only their own incidents", async () => {
    const result = await request(
        "/incidents?page=1&limit=20",
        userToken
    );

    assert.equal(result.status, 200);
    assert.equal(result.data.pagination.total, 100);

    assert.ok(
        result.data.incidents.every(
            (incident: {
                reportedBy: { _id: string }
            }) =>
                incident.reportedBy._id === userId.toString()
        )
    );
});

test("Dashboard processes all sample incidents", async () => {
    const result = await request(
        "/dashboard",
        adminToken
    );

    assert.equal(result.status, 200);
    assert.equal(result.data.summary.total, recordCount);
    assert.equal(result.data.summary.open, recordCount);

    console.log(
        `Administrator dashboard response: ${result.elapsed.toFixed(2)} ms`
    );
});

test("User dashboard statistics remain restricted", async () => {
    const result = await request(
        "/dashboard",
        userToken
    );

    assert.equal(result.status, 200);
    assert.equal(result.data.summary.total, 100);
    assert.equal(result.data.workload.length, 0);
});

test("Excessive pagination limits are rejected", async () => {
    const result = await request(
        "/incidents?page=1&limit=1000",
        adminToken
    );

    assert.equal(result.status, 400);
});