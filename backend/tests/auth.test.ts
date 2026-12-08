import "dotenv/config";
import { test, before, after } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import { Server } from "node:http";
import { AddressInfo } from "node:net";
import mongoose from "mongoose";
import app from "../src/app";
import User from "../src/models/user.model";

let server: Server;
let baseUrl: string;

const databaseName = `campusdesk_auth_test_${randomUUID()}`;

before(async () => {
    assert.ok(process.env.MONGODB_URI);

    await mongoose.connect(process.env.MONGODB_URI, {
        dbName: databaseName
    });

    await User.init();

    server = app.listen(0, "127.0.0.1");
    await once(server, "listening");

    const address = server.address() as AddressInfo;

    baseUrl = `http://127.0.0.1:${address.port}/api/auth`;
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
    body?: object,
    token?: string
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

test("User registration, login and profile management", async () => {
    const account = {
        fullName: "Test Student",
        email: "student@example.com",
        password: "Testing123!",
        department: "Computer Science"
    };

    const registration = await request(
        "/register",
        "POST",
        account
    );

    assert.equal(registration.status, 201);
    assert.equal(registration.data.user.role, "user");
    assert.ok(registration.data.token);
    assert.equal(registration.data.user.password, undefined);

    const storedUser = await User.findOne({
        email: account.email
    }).select("+password");

    assert.ok(storedUser);
    assert.notEqual(storedUser.password, account.password);

    const duplicate = await request(
        "/register",
        "POST",
        account
    );

    assert.equal(duplicate.status, 409);

    const login = await request("/login", "POST", {
        email: account.email,
        password: account.password
    });

    assert.equal(login.status, 200);
    assert.ok(login.data.token);

    const profile = await request(
        "/profile",
        "GET",
        undefined,
        login.data.token
    );

    assert.equal(profile.status, 200);
    assert.equal(profile.data.user.email, account.email);

    const update = await request(
        "/profile",
        "PATCH",
        { department: "Engineering" },
        login.data.token
    );

    assert.equal(update.status, 200);
    assert.equal(update.data.user.department, "Engineering");

    const invalidLogin = await request("/login", "POST", {
        email: account.email,
        password: "WrongPassword123!"
    });

    assert.equal(invalidLogin.status, 401);
});

test("Invalid registration is rejected", async () => {
    const result = await request("/register", "POST", {
        fullName: "",
        email: "invalid-email",
        password: "123"
    });

    assert.equal(result.status, 400);
});

test("Profile requires authentication", async () => {
    const result = await request("/profile", "GET");

    assert.equal(result.status, 401);
});

test("Invalid authentication token is rejected", async () => {
    const result = await request(
        "/profile",
        "GET",
        undefined,
        "invalid-token"
    );

    assert.equal(result.status, 401);
});