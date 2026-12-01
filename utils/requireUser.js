import jwt from "jsonwebtoken";
import { NextResponse } from "next/server";

export class AuthError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

// Reads the "Authorization: Bearer <token>" header and returns the user from a valid JWT.
// Throws AuthError (401 or 500) when the token is missing or invalid, or JWT_SECRET is not set.
export function requireUser(req) {
  const secret = process.env.JWT_SECRET;
  if (!secret) {
    console.error("JWT_SECRET is not set. Add it to .env.local.");
    throw new AuthError("Server configuration error: JWT_SECRET is not set", 500);
  }

  const header = req.headers.get("authorization") || "";
  const [scheme, token] = header.split(" ");
  if (scheme !== "Bearer" || !token) {
    throw new AuthError("Please log in first.", 401);
  }

  let payload;
  try {
    payload = jwt.verify(token, secret);
  } catch {
    throw new AuthError("Invalid or expired session. Please log in again.", 401);
  }

  if (!payload || !payload.userId) {
    throw new AuthError("Invalid session. Please log in again.", 401);
  }

  return { userId: String(payload.userId), email: payload.email || "", role: payload.role };
}

export function authErrorResponse(error) {
  if (error instanceof AuthError) {
    return NextResponse.json({ success: false, error: error.message }, { status: error.status });
  }
  return null;
}
