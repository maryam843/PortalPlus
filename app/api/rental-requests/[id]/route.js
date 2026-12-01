import { NextResponse } from "next/server";
import { ObjectId } from "mongodb";
import clientPromise from "../../../../utils/mongodb";
import { requireUser, authErrorResponse } from "../../../../utils/requireUser";

async function loadRequest(id) {
  if (!ObjectId.isValid(id)) {
    return { response: NextResponse.json({ success: false, error: "Invalid request id" }, { status: 400 }) };
  }
  const client = await clientPromise;
  const collection = client.db("portalplus").collection("rental_requests");
  const request = await collection.findOne({ _id: new ObjectId(id) });
  if (!request) {
    return { response: NextResponse.json({ success: false, error: "Request not found" }, { status: 404 }) };
  }
  return { request, collection };
}

// PATCH { status: "approved" | "declined" }: only the item owner, only while pending.
export async function PATCH(req, { params }) {
  try {
    const user = requireUser(req);
    const { id } = await params;
    const { status } = await req.json();

    if (status !== "approved" && status !== "declined") {
      return NextResponse.json({ success: false, error: 'Status must be "approved" or "declined"' }, { status: 400 });
    }

    const { request, collection, response } = await loadRequest(id);
    if (response) return response;
    if (request.ownerId !== user.userId) {
      return NextResponse.json({ success: false, error: "Only the item owner can answer this request" }, { status: 403 });
    }
    if (request.status !== "pending") {
      return NextResponse.json({ success: false, error: "This request has already been answered" }, { status: 409 });
    }

    await collection.updateOne(
      { _id: request._id, status: "pending" },
      { $set: { status, updatedAt: new Date() } }
    );
    return NextResponse.json({ success: true, status });
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    console.error("Rental request PATCH error:", error);
    return NextResponse.json({ success: false, error: "Could not update request" }, { status: 500 });
  }
}

// DELETE: the renter cancels their own request while it is still pending.
export async function DELETE(req, { params }) {
  try {
    const user = requireUser(req);
    const { id } = await params;

    const { request, collection, response } = await loadRequest(id);
    if (response) return response;
    if (request.renterId !== user.userId) {
      return NextResponse.json({ success: false, error: "Only the renter can cancel this request" }, { status: 403 });
    }
    if (request.status !== "pending") {
      return NextResponse.json({ success: false, error: "Only pending requests can be cancelled" }, { status: 409 });
    }

    await collection.deleteOne({ _id: request._id, status: "pending" });
    return NextResponse.json({ success: true });
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    console.error("Rental request DELETE error:", error);
    return NextResponse.json({ success: false, error: "Could not cancel request" }, { status: 500 });
  }
}
