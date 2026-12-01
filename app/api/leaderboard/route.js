import { connectDB } from "../../lib/mongodb";
import mongoose from "mongoose";
import { requireUser, authErrorResponse } from "../../../utils/requireUser";

// Define schema inline — no separate model file needed
const leaderboardSchema = new mongoose.Schema({
  uid:              { type: String, required: true, unique: true },
  displayName:      { type: String, required: true },
  ecoPoints:        { type: Number, default: 0 },
  tierName:         { type: String, default: "Unaware" },
  levelsCompleted:  { type: Number, default: 0 },
  badgeCount:       { type: Number, default: 0 },
  updatedAt:        { type: Number, default: Date.now },
});

const Leaderboard = mongoose.models.Leaderboard ||
  mongoose.model("Leaderboard", leaderboardSchema);

// GET — fetch top N entries
export async function GET(req) {
  try {
    await connectDB();
    const { searchParams } = new URL(req.url);
    const topN = parseInt(searchParams.get("limit") || "20");

    const entries = await Leaderboard
      .find({})
      .sort({ ecoPoints: -1 })
      .limit(topN)
      .lean();

    return Response.json({ success: true, entries });
  } catch (err) {
    console.error("Leaderboard GET error:", err);
    return Response.json({ success: false, entries: [] });
  }
}

// POST: write or update the logged-in user's entry (uid comes from the token)
export async function POST(req) {
  try {
    const user = requireUser(req);
    await connectDB();
    const body = await req.json();
    const { displayName, ecoPoints, tierName, levelsCompleted, badgeCount } = body;
    const uid = user.userId;

    if (!displayName) {
      return Response.json({ success: false, error: "displayName required" }, { status: 400 });
    }

    await Leaderboard.findOneAndUpdate(
      { uid },
      { uid, displayName, ecoPoints, tierName, levelsCompleted, badgeCount, updatedAt: Date.now() },
      { upsert: true, new: true }
    );

    return Response.json({ success: true });
  } catch (err) {
    const authResponse = authErrorResponse(err);
    if (authResponse) return authResponse;
    console.error("Leaderboard POST error:", err);
    return Response.json({ success: false, error: err.message });
  }
}

// DELETE: remove the logged-in user's own entry (opt out)
export async function DELETE(req) {
  try {
    const user = requireUser(req);
    await connectDB();
    await Leaderboard.findOneAndDelete({ uid: user.userId });
    return Response.json({ success: true });
  } catch (err) {
    const authResponse = authErrorResponse(err);
    if (authResponse) return authResponse;
    console.error("Leaderboard DELETE error:", err);
    return Response.json({ success: false, error: err.message });
  }
}
