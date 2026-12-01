/**
 * utils/leaderboard.js
 * Uses your existing MongoDB API instead of Firestore.
 */

import { authHeaders } from "./authHeaders";

// Writes the logged-in user's entry. The server takes the user id from the login token.
// Returns true when the entry was saved.
export async function writeLeaderboardEntry({
  displayName, ecoPoints, tierName, levelsCompleted, badgeCount
}) {
  try {
    const res = await fetch("/api/leaderboard", {
      method: "POST",
      headers: authHeaders({ "Content-Type": "application/json" }),
      body: JSON.stringify({ displayName, ecoPoints, tierName, levelsCompleted, badgeCount }),
    });
    const data = await res.json();
    return res.ok && data.success === true;
  } catch (e) {
    console.warn("Leaderboard write failed:", e);
    return false;
  }
}

// Removes the logged-in user's entry (opt out).
export async function removeLeaderboardEntry() {
  try {
    const res = await fetch("/api/leaderboard", { method: "DELETE", headers: authHeaders() });
    return res.ok;
  } catch (e) {
    console.warn("Leaderboard remove failed:", e);
    return false;
  }
}

export async function fetchLeaderboard(topN = 20) {
  try {
    const res  = await fetch(`/api/leaderboard?limit=${topN}`);
    const data = await res.json();
    return data.success ? data.entries : [];
  } catch (e) {
    console.warn("Leaderboard fetch failed:", e);
    return [];
  }
}