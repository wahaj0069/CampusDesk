import jwt from "jsonwebtoken";

function getSecret(): string {
    const secret = process.env.JWT_SECRET;

    if (!secret || secret.length < 32) {
        throw new Error("Invalid JWT secret configuration");
    }

    return secret;
}

export function generateToken(userId: string): string {
    return jwt.sign({}, getSecret(), {
        subject: userId,
        algorithm: "HS256",
        expiresIn: "8h",
        issuer: "campusdesk",
        audience: "campusdesk-api"
    });
}

export function verifyToken(token: string): string {
    const payload = jwt.verify(token, getSecret(), {
        algorithms: ["HS256"],
        issuer: "campusdesk",
        audience: "campusdesk-api"
    });

    if (
        typeof payload === "string" ||
        !payload.sub ||
        !/^[a-fA-F0-9]{24}$/.test(payload.sub)
    ) {
        throw new Error("Invalid authentication token");
    }

    return payload.sub;
}