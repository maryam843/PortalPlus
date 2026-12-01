// import { NextResponse } from "next/server";
// import clientPromise from "../../../lib/mongodb";
// import { ObjectId } from "mongodb";

// // ✅ DELETE LISTING (with user verification)
// export async function DELETE(req, { params }) {
//   try {
//     // Get userId from request body
//     const body = await req.json();
//     const { userId } = body;

//     if (!userId) {
//       return NextResponse.json({
//         error: "User ID required. Please login first."
//       }, { status: 401 });
//     }

//     const client = await clientPromise;
//     const db = client.db("portalplus");

//     const id = params.id;

//     // ✅ Only delete if listing belongs to this user
//     const result = await db.collection("listings").deleteOne({
//       _id: new ObjectId(id),
//       userId: userId,  // ✅ Verify ownership
//     });

//     if (result.deletedCount === 0) {
//       return NextResponse.json({
//         error: "Listing not found or you don't have permission to delete it"
//       }, { status: 404 });
//     }

//     return NextResponse.json({ success: true, message: "Deleted successfully" });
//   } catch (error) {
//     console.error("DELETE error:", error);
//     return NextResponse.json({ error: "Delete failed" }, { status: 500 });
//   }
// }

// // ✅ UPDATE LISTING (with user verification)
// export async function PUT(req, { params }) {
//   try {
//     const body = await req.json();
//     const { userId, ...updatedData } = body;

//     if (!userId) {
//       return NextResponse.json({
//         error: "User ID required. Please login first."
//       }, { status: 401 });
//     }

//     const client = await clientPromise;
//     const db = client.db("portalplus");

//     const id = params.id;

//     // Remove fields that shouldn't be updated
//     delete updatedData._id;
//     delete updatedData.createdAt;
//     delete updatedData.userId;
//     delete updatedData.userEmail;
//     delete updatedData.userName;

//     // ✅ Only update if listing belongs to this user
//     const result = await db.collection("listings").updateOne(
//       {
//         _id: new ObjectId(id),
//         userId: userId  // ✅ Verify ownership
//       },
//       { $set: { ...updatedData, updatedAt: new Date() } }
//     );

//     if (result.matchedCount === 0) {
//       return NextResponse.json({
//         error: "Listing not found or you don't have permission to edit it"
//       }, { status: 404 });
//     }

//     return NextResponse.json({ success: true, message: "Updated successfully" });
//   } catch (error) {
//     console.error("PUT error:", error);
//     return NextResponse.json({ error: "Update failed" }, { status: 500 });
//   }
// }
import { NextResponse } from "next/server";
import clientPromise from "../../../../utils/mongodb";
import { ObjectId } from "mongodb";
import { requireUser, authErrorResponse } from "../../../../utils/requireUser";

// Loads the listing and checks that the logged-in user owns it.
// Returns { listing } or { response } with a 400, 403 or 404 error.
async function findOwnedListing(db, id, userId) {
  if (!ObjectId.isValid(id)) {
    return { response: NextResponse.json({ error: "Invalid listing id" }, { status: 400 }) };
  }
  const listing = await db.collection("listings").findOne({ _id: new ObjectId(id) });
  if (!listing) {
    return { response: NextResponse.json({ error: "Listing not found" }, { status: 404 }) };
  }
  if (String(listing.userId) !== userId) {
    return { response: NextResponse.json({ error: "Only the owner can change this listing" }, { status: 403 }) };
  }
  return { listing };
}

// ✅ DELETE LISTING (owner only)
export async function DELETE(req, { params }) {
  try {
    const user = requireUser(req);
    const { id } = await params;

    const client = await clientPromise;
    const db = client.db("portalplus");

    const { response } = await findOwnedListing(db, id, user.userId);
    if (response) return response;

    await db.collection("listings").deleteOne({ _id: new ObjectId(id), userId: user.userId });
    return NextResponse.json({ success: true });
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    console.error("DELETE error:", error);
    return NextResponse.json({ error: "Delete failed" }, { status: 500 });
  }
}

// ✅ UPDATE LISTING (owner only)
export async function PUT(req, { params }) {
  try {
    const user = requireUser(req);
    const { id } = await params;
    const body = await req.json();

    const client = await clientPromise;
    const db = client.db("portalplus");

    const { response } = await findOwnedListing(db, id, user.userId);
    if (response) return response;

    // Remove fields that shouldn't be updated
    const updatedData = { ...body };
    delete updatedData._id;
    delete updatedData.createdAt;
    delete updatedData.updatedAt;
    delete updatedData.userId;
    delete updatedData.userEmail;
    delete updatedData.userName;

    await db.collection("listings").updateOne(
      { _id: new ObjectId(id), userId: user.userId },
      { $set: { ...updatedData, updatedAt: new Date() } }
    );

    return NextResponse.json({ success: true, message: "Updated successfully" });
  } catch (error) {
    const authResponse = authErrorResponse(error);
    if (authResponse) return authResponse;
    console.error("PUT error:", error);
    return NextResponse.json({ error: "Update failed" }, { status: 500 });
  }
}
export async function GET(req, { params }) {
  try {
    const client = await clientPromise;
    const db = client.db("portalplus");
    const item = await db.collection("listings").findOne({ _id: new ObjectId((await params).id) });
    if (!item) return NextResponse.json({ error: "Not found" }, { status: 404 });
    return NextResponse.json({ ...item, _id: item._id.toString() });
  } catch (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}