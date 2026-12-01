import jwt from "jsonwebtoken";
import { MongoMemoryServer } from "mongodb-memory-server";

export const JWT_SECRET = "test-only-secret";

// Starts an in-memory MongoDB and sets the env vars the routes read at import time.
export async function startTestDb() {
  const mongod = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongod.getUri("portalplus");
  process.env.JWT_SECRET = JWT_SECRET;
  return mongod;
}

export function tokenFor(userId, email = `${userId}@example.com`) {
  return jwt.sign({ userId, email, role: "user" }, JWT_SECRET, { expiresIn: "1h" });
}

export function makeRequest(url, { method = "GET", token, body } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Bearer ${token}`;
  return new Request(`http://localhost${url}`, {
    method,
    headers,
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export const params = (id) => ({ params: Promise.resolve({ id }) });
