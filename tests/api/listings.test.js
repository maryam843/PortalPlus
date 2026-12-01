import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { startTestDb, tokenFor, makeRequest, params } from "../helpers.js";

let mongod, listings, listing, client;
const OWNER = "507f1f77bcf86cd799439011";
const OTHER = "507f1f77bcf86cd799439012";

beforeAll(async () => {
  mongod = await startTestDb();
  listings = await import("../../app/api/listings/route.js");
  listing = await import("../../app/api/listings/[id]/route.js");
  client = await (await import("../../utils/mongodb.js")).default;
});

afterAll(async () => {
  await client?.close();
  await mongod?.stop();
});

async function createListing(token, body = { type: "book", title: "Test Book", rentPrice: 10 }) {
  const res = await listings.POST(makeRequest("/api/listings", { method: "POST", token, body }));
  return { res, data: await res.json() };
}

describe("POST /api/listings", () => {
  it("rejects a request without a token", async () => {
    const { res } = await createListing(undefined);
    expect(res.status).toBe(401);
  });

  it("rejects an invalid token", async () => {
    const { res } = await createListing("not-a-real-token");
    expect(res.status).toBe(401);
  });

  it("takes userId from the token, not the body", async () => {
    const { res, data } = await createListing(tokenFor(OWNER), {
      type: "book", title: "Owned Book", rentPrice: 10, userId: OTHER, userEmail: "spoof@example.com",
    });
    expect(res.status).toBe(200);
    const stored = await client.db("portalplus").collection("listings").findOne({ title: "Owned Book" });
    expect(String(stored._id)).toBe(String(data.id));
    expect(stored.userId).toBe(OWNER);
    expect(stored.userEmail).toBe(`${OWNER}@example.com`);
  });
});

describe("PUT and DELETE /api/listings/[id]", () => {
  let id;

  beforeAll(async () => {
    const { data } = await createListing(tokenFor(OWNER), { type: "book", title: "Editable", rentPrice: 5 });
    id = String(data.id);
  });

  it("rejects an edit without a token", async () => {
    const res = await listing.PUT(makeRequest(`/api/listings/${id}`, { method: "PUT", body: { title: "X" } }), params(id));
    expect(res.status).toBe(401);
  });

  it("rejects an edit by someone who is not the owner", async () => {
    const res = await listing.PUT(
      makeRequest(`/api/listings/${id}`, { method: "PUT", token: tokenFor(OTHER), body: { title: "Hijacked" } }),
      params(id)
    );
    expect(res.status).toBe(403);
    const stored = await client.db("portalplus").collection("listings").findOne({ title: "Editable" });
    expect(stored).not.toBeNull();
  });

  it("lets the owner edit, but not change the owner", async () => {
    const res = await listing.PUT(
      makeRequest(`/api/listings/${id}`, { method: "PUT", token: tokenFor(OWNER), body: { title: "Edited", userId: OTHER } }),
      params(id)
    );
    expect(res.status).toBe(200);
    const stored = await client.db("portalplus").collection("listings").findOne({ title: "Edited" });
    expect(stored.userId).toBe(OWNER);
  });

  it("returns 404 for a missing listing and 400 for a bad id", async () => {
    const missing = "507f1f77bcf86cd799439099";
    const res404 = await listing.PUT(
      makeRequest(`/api/listings/${missing}`, { method: "PUT", token: tokenFor(OWNER), body: { title: "Y" } }),
      params(missing)
    );
    expect(res404.status).toBe(404);
    const res400 = await listing.DELETE(makeRequest("/api/listings/bad", { method: "DELETE", token: tokenFor(OWNER) }), params("bad"));
    expect(res400.status).toBe(400);
  });

  it("rejects a delete without a token or by someone else", async () => {
    const noToken = await listing.DELETE(makeRequest(`/api/listings/${id}`, { method: "DELETE" }), params(id));
    expect(noToken.status).toBe(401);
    const other = await listing.DELETE(makeRequest(`/api/listings/${id}`, { method: "DELETE", token: tokenFor(OTHER) }), params(id));
    expect(other.status).toBe(403);
  });

  it("lets the owner delete", async () => {
    const res = await listing.DELETE(makeRequest(`/api/listings/${id}`, { method: "DELETE", token: tokenFor(OWNER) }), params(id));
    expect(res.status).toBe(200);
    const count = await client.db("portalplus").collection("listings").countDocuments({ title: "Edited" });
    expect(count).toBe(0);
  });
});
