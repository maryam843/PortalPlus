import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { startTestDb, tokenFor, makeRequest, params } from "../helpers.js";

let mongod, requests, requestById, client, itemId;
const OWNER = "507f1f77bcf86cd799439031";
const RENTER = "507f1f77bcf86cd799439032";
const STRANGER = "507f1f77bcf86cd799439033";

beforeAll(async () => {
  mongod = await startTestDb();
  requests = await import("../../app/api/rental-requests/route.js");
  requestById = await import("../../app/api/rental-requests/[id]/route.js");
  client = await (await import("../../utils/mongodb.js")).default;
  const result = await client.db("portalplus").collection("listings").insertOne({
    type: "calculator", brand: "Casio", model: "FX-991", rentPrice: 15, location: "Library",
    userId: OWNER, userEmail: "owner@example.com", userName: "Olivia",
  });
  itemId = String(result.insertedId);
});

afterAll(async () => {
  await client?.close();
  await mongod?.stop();
});

const create = (token, body) =>
  requests.POST(makeRequest("/api/rental-requests", { method: "POST", token, body }));
const validBody = (overrides = {}) => ({ itemId, weeks: 2, startDate: "2030-01-10", message: "Hi", renterName: "Rami", ...overrides });
const list = (token, as) => requests.GET(makeRequest(`/api/rental-requests?as=${as}`, { token }));
const answer = (token, id, status) =>
  requestById.PATCH(makeRequest(`/api/rental-requests/${id}`, { method: "PATCH", token, body: { status } }), params(id));
const cancel = (token, id) =>
  requestById.DELETE(makeRequest(`/api/rental-requests/${id}`, { method: "DELETE", token }), params(id));

describe("POST /api/rental-requests", () => {
  it("rejects a request without a token", async () => {
    expect((await create(undefined, validBody())).status).toBe(401);
  });

  it("rejects bad input and renting your own item", async () => {
    expect((await create(tokenFor(RENTER), validBody({ weeks: 0 }))).status).toBe(400);
    expect((await create(tokenFor(RENTER), validBody({ weeks: 13 }))).status).toBe(400);
    expect((await create(tokenFor(RENTER), validBody({ startDate: "soon" }))).status).toBe(400);
    expect((await create(tokenFor(RENTER), validBody({ itemId: "bad" }))).status).toBe(400);
    expect((await create(tokenFor(RENTER), validBody({ itemId: "507f1f77bcf86cd799439099" }))).status).toBe(404);
    expect((await create(tokenFor(OWNER), validBody())).status).toBe(400);
  });

  it("stores the request with renter from the token and owner and price from the listing", async () => {
    const res = await create(tokenFor(RENTER), validBody({ ownerId: STRANGER, renterId: STRANGER, totalPrice: 1 }));
    expect(res.status).toBe(201);
    const { request } = await res.json();
    expect(request).toMatchObject({
      renterId: RENTER,
      renterEmail: `${RENTER}@example.com`,
      ownerId: OWNER,
      itemTitle: "Casio FX-991",
      itemType: "calculator",
      weeks: 2,
      weeklyPrice: 15,
      totalPrice: 30,
      endDate: "2030-01-24",
      status: "pending",
    });
  });
});

describe("GET /api/rental-requests", () => {
  it("lists incoming requests for the owner and own requests for the renter only", async () => {
    const incoming = await (await list(tokenFor(OWNER), "owner")).json();
    expect(incoming.requests).toHaveLength(1);
    const mine = await (await list(tokenFor(RENTER), "renter")).json();
    expect(mine.requests).toHaveLength(1);
    const strangerIncoming = await (await list(tokenFor(STRANGER), "owner")).json();
    const strangerMine = await (await list(tokenFor(STRANGER), "renter")).json();
    expect(strangerIncoming.requests).toHaveLength(0);
    expect(strangerMine.requests).toHaveLength(0);
  });

  it("requires a token and a valid ?as value", async () => {
    expect((await list(undefined, "owner")).status).toBe(401);
    expect((await list(tokenFor(OWNER), "everyone")).status).toBe(400);
  });
});

describe("PATCH and DELETE /api/rental-requests/[id]", () => {
  it("only the owner can approve or decline, once", async () => {
    const { request } = await (await create(tokenFor(RENTER), validBody())).json();
    expect((await answer(tokenFor(RENTER), request.id, "approved")).status).toBe(403);
    expect((await answer(tokenFor(STRANGER), request.id, "approved")).status).toBe(403);
    expect((await answer(tokenFor(OWNER), request.id, "maybe")).status).toBe(400);
    expect((await answer(undefined, request.id, "approved")).status).toBe(401);

    const ok = await answer(tokenFor(OWNER), request.id, "approved");
    expect(ok.status).toBe(200);
    expect((await answer(tokenFor(OWNER), request.id, "declined")).status).toBe(409);

    // An approved request can no longer be cancelled
    expect((await cancel(tokenFor(RENTER), request.id)).status).toBe(409);
  });

  it("the owner can decline a pending request", async () => {
    const { request } = await (await create(tokenFor(RENTER), validBody())).json();
    expect((await answer(tokenFor(OWNER), request.id, "declined")).status).toBe(200);
    const stored = await client.db("portalplus").collection("rental_requests").findOne({ status: "declined" });
    expect(String(stored._id)).toBe(request.id);
  });

  it("only the renter can cancel a pending request", async () => {
    const { request } = await (await create(tokenFor(RENTER), validBody())).json();
    expect((await cancel(tokenFor(OWNER), request.id)).status).toBe(403);
    expect((await cancel(tokenFor(STRANGER), request.id)).status).toBe(403);
    expect((await cancel(tokenFor(RENTER), request.id)).status).toBe(200);
    expect((await cancel(tokenFor(RENTER), request.id)).status).toBe(404);
  });
});
