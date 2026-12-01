import { describe, it, expect, beforeAll, afterAll } from "vitest";
import mongoose from "mongoose";
import { startTestDb, tokenFor, makeRequest } from "../helpers.js";

let mongod, leaderboard;
const USER_A = "507f1f77bcf86cd799439021";
const USER_B = "507f1f77bcf86cd799439022";

beforeAll(async () => {
  mongod = await startTestDb();
  leaderboard = await import("../../app/api/leaderboard/route.js");
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod?.stop();
});

const entry = (overrides = {}) => ({ displayName: "Player", ecoPoints: 50, tierName: "Aware", levelsCompleted: 1, badgeCount: 2, ...overrides });

describe("POST /api/leaderboard", () => {
  it("rejects a request without a token", async () => {
    const res = await leaderboard.POST(makeRequest("/api/leaderboard", { method: "POST", body: entry({ uid: USER_A }) }));
    expect(res.status).toBe(401);
  });

  it("takes uid from the token and ignores uid in the body", async () => {
    const res = await leaderboard.POST(
      makeRequest("/api/leaderboard", { method: "POST", token: tokenFor(USER_A), body: entry({ uid: USER_B, displayName: "Alice" }) })
    );
    expect(res.status).toBe(200);
    const docs = await mongoose.connection.db.collection("leaderboards").find({}).toArray();
    expect(docs).toHaveLength(1);
    expect(docs[0].uid).toBe(USER_A);
    expect(docs[0].displayName).toBe("Alice");
  });

  it("updates the same entry on a second write", async () => {
    await leaderboard.POST(makeRequest("/api/leaderboard", { method: "POST", token: tokenFor(USER_A), body: entry({ displayName: "Alice", ecoPoints: 90 }) }));
    const docs = await mongoose.connection.db.collection("leaderboards").find({ uid: USER_A }).toArray();
    expect(docs).toHaveLength(1);
    expect(docs[0].ecoPoints).toBe(90);
  });
});

describe("DELETE /api/leaderboard", () => {
  it("only removes the caller's own entry", async () => {
    await leaderboard.POST(makeRequest("/api/leaderboard", { method: "POST", token: tokenFor(USER_B), body: entry({ displayName: "Bob" }) }));
    const noToken = await leaderboard.DELETE(makeRequest("/api/leaderboard", { method: "DELETE" }));
    expect(noToken.status).toBe(401);

    const res = await leaderboard.DELETE(makeRequest("/api/leaderboard", { method: "DELETE", token: tokenFor(USER_B) }));
    expect(res.status).toBe(200);
    const uids = (await mongoose.connection.db.collection("leaderboards").find({}).toArray()).map((d) => d.uid);
    expect(uids).toEqual([USER_A]);
  });
});
