import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "../../../utils/mongodb";
import { requireUser, authErrorResponse } from "../../../utils/requireUser";

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function serialize(request) {
  return { ...request, _id: request._id.toString(), id: request._id.toString() };
}

function itemTitleFor(listing) {
  if (listing.type === "calculator") {
    return [listing.brand, listing.model].filter(Boolean).join(" ") || "Calculator";
  }
  return listing.title || "Book";
}

// POST: create a rental request for a listing. Renter comes from the token;
// owner, item details and price come from the stored listing.
export async function POST(req) {
  try {
    const user = requireUser(req);
    const body = await req.json();
    const { itemId, startDate, message, renterName } = body;
    const weeks = Number(body.weeks);

    if (!itemId || !ObjectId.isValid(itemId)) {
      return NextResponse.json({ success: false, error: "Invalid item id" }, { status: 400 });
    }
    if (!Number.isInteger(weeks) || weeks < 1 || weeks > 12) {
      return NextResponse.json({ success: false, error: "Weeks must be a whole number from 1 to 12" }, { status: 400 });
    }
    if (typeof startDate !== "string" || !DATE_PATTERN.test(startDate) || isNaN(new Date(startDate))) {
      return NextResponse.json({ success: false, error: "Invalid pickup date" }, { status: 400 });
    }

    const client = await clientPromise;
    const db = client.db("portalplus");

    const listing = await db.collection("listings").findOne({ _id: new ObjectId(itemId) });
    if (!listing) {
      return NextResponse.json({ success: false, error: "Item not found" }, { status: 404 });
    }
    if (String(listing.userId) === user.userId) {
      return NextResponse.json({ success: false, error: "You cannot rent your own item" }, { status: 400 });
    }

    const end = new Date(startDate);
    end.setDate(end.getDate() + weeks * 7);
    const weeklyPrice = Number(listing.rentPrice) || 0;

    const request = {
      itemId: listing._id.toString(),
      itemTitle: itemTitleFor(listing),
      itemType: listing.type === "calculator" ? "calculator" : "book",
      ownerId: String(listing.userId),
      ownerName: listing.userName || "",
      ownerEmail: listing.userEmail || "",
      renterId: user.userId,
      renterName: typeof renterName === "string" && renterName.trim() ? renterName.trim().slice(0, 100) : "Student",
      renterEmail: user.email,
      weeks,
      startDate,
      endDate: end.toISOString().split("T")[0],
      weeklyPrice,
      totalPrice: weeks * weeklyPrice,
      message: typeof message === "string" ? message.slice(0, 1000) : "",
      location: listing.location || "",
      status: "pending",
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const result = await db.collection("rental_requests").insertOne(request);
    return NextResponse.json({ success: true, request: serialize({ ...request, _id: result.insertedId }) }, { status: 201 });
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    console.error("Rental request POST error:", error);
    return NextResponse.json({ success: false, error: "Could not create request" }, { status: 500 });
  }
}

// GET ?as=owner  -> requests for the logged-in user's items (incoming)
// GET ?as=renter -> requests the logged-in user has made (mine)
export async function GET(req) {
  try {
    const user = requireUser(req);
    const as = new URL(req.url).searchParams.get("as");
    if (as !== "owner" && as !== "renter") {
      return NextResponse.json({ success: false, error: 'Use ?as=owner or ?as=renter' }, { status: 400 });
    }

    const client = await clientPromise;
    const db = client.db("portalplus");
    const query = as === "owner" ? { ownerId: user.userId } : { renterId: user.userId };
    const requests = await db.collection("rental_requests").find(query).sort({ createdAt: -1 }).toArray();

    return NextResponse.json({ success: true, requests: requests.map(serialize) });
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    console.error("Rental request GET error:", error);
    return NextResponse.json({ success: false, error: "Could not load requests" }, { status: 500 });
  }
}
