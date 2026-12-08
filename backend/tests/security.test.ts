import "dotenv/config";
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { Server } from "node:http";
import { AddressInfo } from "node:net";
import mongoose from "mongoose";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import app from "../src/app";
import User from "../src/models/user.model";
import Category from "../src/models/category.model";
import Incident from "../src/models/incident.model";
import Notification from "../src/models/notification.model";
import { generateToken } from "../src/utils/token";

let server: Server;
let baseUrl: string;
let userToken: string;
let otherToken: string;
let adminToken: string;
let otherUserId: string;
let incidentId: string;
let notificationId: string;

const databaseName = `campusdesk_security_${randomUUID()}`;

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
        fullName: "Security Test Student",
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
        fullName: "Security Administrator",
        email: "admin@example.com",
        password,
        role: "admin"
    });

    const category = await Category.create({
        name: "Network Support"
    });

    const incident = await Incident.create({
        ticketNumber: "INC-SECURITY-001",
        title: "Wireless network unavailable",
        description: "The student cannot access the campus wireless network.",
        category: category._id,
        priority: "High",
        reportedBy: user._id
    });

    const notification = await Notification.create({
        recipient: user._id,
        incident: incident._id,
        title: "Incident update",
        message: "Your incident has been received.",
        type: "incident"
    });

    userToken = generateToken(user.id);
    otherToken = generateToken(other.id);
    adminToken = generateToken(admin.id);

    otherUserId = other.id;
    incidentId = incident.id;
    notificationId = notification.id;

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
    token?: string,
    body?: object
) {
    const headers: Record<string, string> = {
        "Content-Type": "application/json"
    };

    if (token) {
        headers.Authorization = `Bearer ${token}`;
    }

    const response = await fetch(`${baseUrl}${path}`, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined
    });

    return {
        status: response.status,
        data: await response.json() as any
    };
}

test("Unauthenticated incident access is rejected", async () => {
    const result = await request("/incidents", "GET");

    assert.equal(result.status, 401);
});

test("Users cannot access another user's incident", async () => {
    const result = await request(
        `/incidents/${incidentId}`,
        "GET",
        otherToken
    );

    assert.equal(result.status, 404);
});

test("Users cannot access another user's incident history", async () => {
    const result = await request(
        `/incidents/${incidentId}/history`,
        "GET",
        otherToken
    );

    assert.equal(result.status, 404);
});

test("Users cannot change incident priority", async () => {
    const result = await request(
        `/incidents/${incidentId}`,
        "PATCH",
        userToken,
        { priority: "Critical" }
    );

    assert.equal(result.status, 403);
});

test("Standard users cannot access administrator functions", async () => {
    const result = await request(
        "/users",
        "GET",
        userToken
    );

    assert.equal(result.status, 403);
});

test("Administrator can retrieve user records", async () => {
    const result = await request(
        "/users",
        "GET",
        adminToken
    );

    assert.equal(result.status, 200);

    assert.ok(
        result.data.users.every(
            (user: { password?: string }) =>
                user.password === undefined
        )
    );
});

test("Registration cannot grant administrator privileges", async () => {
    const result = await request(
        "/auth/register",
        "POST",
        undefined,
        {
            fullName: "Invalid Administrator",
            email: "invalid@example.com",
            password: "Testing123!",
            role: "admin"
        }
    );

    assert.equal(result.status, 400);

    const account = await User.findOne({
        email: "invalid@example.com"
    });

    assert.equal(account, null);
});

test("Expired authentication tokens are rejected", async () => {
    assert.ok(process.env.JWT_SECRET);

    const expiredToken = jwt.sign(
        {},
        process.env.JWT_SECRET,
        {
            subject: otherUserId,
            algorithm: "HS256",
            expiresIn: -1,
            issuer: "campusdesk",
            audience: "campusdesk-api"
        }
    );

    const result = await request(
        "/auth/profile",
        "GET",
        expiredToken
    );

    assert.equal(result.status, 401);
});

test("Notifications are restricted to their recipient", async () => {
    const result = await request(
        `/notifications/${notificationId}/read`,
        "PATCH",
        otherToken
    );

    assert.equal(result.status, 404);

    const notification = await Notification.findById(
        notificationId
    );

    assert.ok(notification);
    assert.equal(notification.readAt, null);
});

test("Invalid record identifiers are rejected", async () => {
    const result = await request(
        "/incidents/invalid-id",
        "GET",
        adminToken
    );

    assert.equal(result.status, 400);
});

test("Inactive accounts cannot access protected endpoints", async () => {
    await User.findByIdAndUpdate(
        otherUserId,
        { isActive: false }
    );

    const result = await request(
        "/auth/profile",
        "GET",
        otherToken
    );

    assert.equal(result.status, 401);
});