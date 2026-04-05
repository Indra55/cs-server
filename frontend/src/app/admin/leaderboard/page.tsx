"use client";
import { useState, useEffect } from "react";
import { api } from "../../../lib/api";

interface Partner {
  partner_id: string;
  full_name: string;
  temple_affiliation: string | null;
  city: string | null;
  quality_score: number | null;
  completed_orders: string;
  total_orders: string;
  avg_customer_rating: string;
  review_count: string;
  avg_completeness: string;
  avg_authenticity: string;
}

export default function LeaderboardPage() {
  const [partners, setPartners] = useState<Partner[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get("/features/leaderboard")
      .then(res => setPartners(res.data?.data || []))
      .catch(err => console.error("Leaderboard fetch failed:", err))
      .finally(() => setLoading(false));
  }, []);

  const getMedal = (idx: number) => {
    if (idx === 0) return "🥇";
    if (idx === 1) return "🥈";
    if (idx === 2) return "🥉";
    return `#${idx + 1}`;
  };

  return (
    <div style={{ maxWidth: 1200, margin: "0 auto" }}>
      <div style={{ marginBottom: "2rem" }}>
        <h1 style={{ fontFamily: "var(--font-serif)", fontSize: "2rem", fontWeight: 600, color: "var(--primary)", marginBottom: "0.5rem" }}>
          Pandit Leaderboard
        </h1>
        <p style={{ fontSize: "0.875rem", color: "var(--outline)" }}>
          Rankings based on completed orders, AI quality scores, and customer ratings.
        </p>
      </div>

      {loading ? (
        <p style={{ textAlign: "center", padding: "3rem", color: "var(--outline)" }}>Loading leaderboard...</p>
      ) : partners.length === 0 ? (
        <p style={{ textAlign: "center", padding: "3rem", color: "var(--outline)" }}>No partner data available yet.</p>
      ) : (
        <div style={{ background: "white", borderRadius: 16, border: "1px solid #f0ece7", overflow: "hidden" }}>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: "0.875rem" }}>
            <thead>
              <tr style={{ background: "#faf8f6", borderBottom: "2px solid #f0ece7" }}>
                <th style={{ padding: "1rem 1.25rem", textAlign: "left", fontWeight: 700, fontSize: "0.7rem", color: "var(--outline)", textTransform: "uppercase", letterSpacing: "0.05em" }}>Rank</th>
                <th style={{ padding: "1rem", textAlign: "left", fontWeight: 700, fontSize: "0.7rem", color: "var(--outline)", textTransform: "uppercase", letterSpacing: "0.05em" }}>Pandit</th>
                <th style={{ padding: "1rem", textAlign: "center", fontWeight: 700, fontSize: "0.7rem", color: "var(--outline)", textTransform: "uppercase", letterSpacing: "0.05em" }}>Completed</th>
                <th style={{ padding: "1rem", textAlign: "center", fontWeight: 700, fontSize: "0.7rem", color: "var(--outline)", textTransform: "uppercase", letterSpacing: "0.05em" }}>Rating</th>
                <th style={{ padding: "1rem", textAlign: "center", fontWeight: 700, fontSize: "0.7rem", color: "var(--outline)", textTransform: "uppercase", letterSpacing: "0.05em" }}>AI Quality</th>
                <th style={{ padding: "1rem", textAlign: "center", fontWeight: 700, fontSize: "0.7rem", color: "var(--outline)", textTransform: "uppercase", letterSpacing: "0.05em" }}>Authenticity</th>
              </tr>
            </thead>
            <tbody>
              {partners.map((p, idx) => (
                <tr key={p.partner_id} style={{ borderBottom: "1px solid #f5f3f0", transition: "background 0.15s" }}>
                  <td style={{ padding: "1rem 1.25rem", fontSize: idx < 3 ? "1.25rem" : "0.875rem", fontWeight: 600 }}>
                    {getMedal(idx)}
                  </td>
                  <td style={{ padding: "1rem" }}>
                    <div style={{ fontWeight: 600, color: "var(--primary)" }}>{p.full_name}</div>
                    <div style={{ fontSize: "0.75rem", color: "var(--outline)" }}>
                      {p.temple_affiliation || "Independent"} {p.city ? `• ${p.city}` : ""}
                    </div>
                  </td>
                  <td style={{ padding: "1rem", textAlign: "center" }}>
                    <span style={{ background: "#D1FAE5", color: "#065F46", padding: "0.2rem 0.6rem", borderRadius: 6, fontWeight: 700, fontSize: "0.8rem" }}>
                      {p.completed_orders}
                    </span>
                  </td>
                  <td style={{ padding: "1rem", textAlign: "center" }}>
                    <span style={{ color: "#F59E0B", fontWeight: 600 }}>
                      {"★".repeat(Math.round(parseFloat(p.avg_customer_rating) || 0))}
                    </span>
                    <span style={{ fontSize: "0.75rem", color: "var(--outline)", marginLeft: 4 }}>
                      ({p.review_count})
                    </span>
                  </td>
                  <td style={{ padding: "1rem", textAlign: "center" }}>
                    <span style={{
                      fontWeight: 600,
                      color: parseFloat(p.avg_completeness) >= 80 ? "#16a34a" : parseFloat(p.avg_completeness) >= 50 ? "#d97706" : "#dc2626",
                    }}>
                      {parseFloat(p.avg_completeness).toFixed(0)}%
                    </span>
                  </td>
                  <td style={{ padding: "1rem", textAlign: "center" }}>
                    <span style={{
                      fontWeight: 600,
                      color: parseFloat(p.avg_authenticity) >= 80 ? "#16a34a" : parseFloat(p.avg_authenticity) >= 50 ? "#d97706" : "#dc2626",
                    }}>
                      {parseFloat(p.avg_authenticity).toFixed(0)}%
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
