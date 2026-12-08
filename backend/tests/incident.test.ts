import "dotenv/config";
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { Server } from "node:http";
import { AddressInfo } from "node:net";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import app from "../src/app";
import User from "../src/models/user.model";
import Category from "../src/models/category.model";
import Incident from "../src/models/incident.model";
import Notification from "../src/models/notification.model";
import { generateToken } from "../src/utils/token";

let server: Server;
let baseUrl: string;
let userToken: string;
let adminToken: string;
let technicianToken: string;
let technicianId: string;
let categoryId: string;

const databaseName = `campusdesk_incident_test_${randomUUID()}`;

before(async () => {
    assert.ok(process.env.MONGODB_URI);

    await mongoose.connect(process.env.MONGODB_URI, {
        dbName: databaseName
    });

    await Promise.all([
        User.init(),
        Category.init(),
        Incident.init(),
        Notification.init()
    ]);

    const password = await bcrypt.hash("Testing123!", 12);

    const user = await User.create({
        fullName: "Test Student",
        email: "student@example.com",
        password,
        role: "user"
    });

    const admin = await User.create({
        fullName: "Test Administrator",
        email: "admin@example.com",
        password,
        role: "admin"
    });

    const technician = await User.create({
        fullName: "Test Technician",
        email: "technician@example.com",
        password,
        role: "technician"
    });

    const category = await Category.create({
        name: "Network Support",
        description: "Network connectivity problems"
    });

    userToken = generateToken(user.id);
    adminToken = generateToken(admin.id);
    technicianToken = generateToken(technician.id);
    technicianId = technician.id;
    categoryId = category.id;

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

async function request(
    path: string,
    method: string,
    token: string,
    body?: object
) {
    const response = await fetch(`${baseUrl}${path}`, {
        method,
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
        },
        body: body ? JSON.stringify(body) : undefined
    });

    return {
        status: response.status,
        data: await response.json() as any
    };
}

test("Complete incident lifecycle", async () => {
    const created = await request(
        "/incidents",
        "POST",
        userToken,
        {
            title: "Library network unavailable",
            description: "Unable to connect to the wireless network.",
            category: categoryId,
            priority: "High",
            location: "Main Library"
        }
    );

    assert.equal(created.status, 201);
    assert.equal(created.data.incident.status, "Open");

    const id = created.data.incident._id;

    const assigned = await request(
        `/incidents/${id}`,
        "PATCH",
        adminToken,
        {
            assignedTo: technicianId,
            status: "In Progress"
        }
    );

    assert.equal(assigned.status, 200);
    assert.equal(assigned.data.incident.status, "In Progress");

    const notification = await Notification.findOne({
        recipient: technicianId,
        incident: id,
        type: "assignment"
    });

    assert.ok(notification);

    const invalidResolution = await request(
        `/incidents/${id}`,
        "PATCH",
        technicianToken,
        { status: "Resolved" }
    );

    assert.equal(invalidResolution.status, 400);

    const resolved = await request(
        `/incidents/${id}`,
        "PATCH",
        technicianToken,
        {
            status: "Resolved",
            resolutionNote: "Restarted the wireless access point."
        }
    );

    assert.equal(resolved.status, 200);
    assert.equal(resolved.data.incident.status, "Resolved");
    assert.ok(resolved.data.incident.resolvedAt);

    const closed = await request(
        `/incidents/${id}`,
        "PATCH",
        userToken,
        { status: "Closed" }
    );

    assert.equal(closed.status, 200);
    assert.equal(closed.data.incident.status, "Closed");

    const history = await request(
        `/incidents/${id}/history`,
        "GET",
        adminToken
    );

    assert.equal(history.status, 200);
    assert.ok(history.data.history.length >= 5);

    const stored = await Incident.findById(id);

    assert.ok(stored);
    assert.equal(stored.status, "Closed");
});

test("Invalid incident submission is rejected", async () => {
    const result = await request(
        "/incidents",
        "POST",
        userToken,
        {
            title: "",
            description: "",
            category: categoryId,
            priority: "Invalid"
        }
    );

    assert.equal(result.status, 400);
});

test("Incident filtering and pagination", async () => {
    const result = await request(
        "/incidents?priority=High&page=1&limit=5",
        "GET",
        adminToken
    );

    assert.equal(result.status, 200);
    assert.equal(result.data.pagination.page, 1);
    assert.equal(result.data.pagination.limit, 5);

    assert.ok(
        result.data.incidents.every(
            (incident: { priority: string }) =>
                incident.priority === "High"
        )
    );
});