"use client";
import React, { useEffect, useState } from "react";
import { api } from "../../../lib/api";
import { useRouter } from "next/navigation";

export default function AdminVerificationsPage() {
  const [tab, setTab] = useState<"pending" | "history">("pending");
  const [items, setItems] = useState([]);
  const router = useRouter();

  useEffect(() => {
    if (tab === "pending") {
      api.get("/admin/verifications").then(res => setItems(res.data)).catch(console.error);
    } else {
      api.get("/admin/verifications/history").then(res => setItems(res.data)).catch(console.error);
    }
  }, [tab]);

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 'bold' }}>Verifications Control</h1>
        <div style={{ display: "flex", gap: 8, background: "#eee", padding: 4, borderRadius: 8 }}>
          <button 
            onClick={() => setTab("pending")} 
            style={{ padding: "8px 16px", background: tab === "pending" ? "white" : "transparent", fontWeight: tab === "pending" ? "bold" : "normal", borderRadius: 4, border: "none", cursor: "pointer" }}
          >
            Pending Queue
          </button>
          <button 
            onClick={() => setTab("history")} 
            style={{ padding: "8px 16px", background: tab === "history" ? "white" : "transparent", fontWeight: tab === "history" ? "bold" : "normal", borderRadius: 4, border: "none", cursor: "pointer" }}
          >
            Past History
          </button>
        </div>
      </div>
      <div style={{ background: "white", borderRadius: 8, border: "1px solid #eee", overflow: "hidden" }}>
        <table style={{ width: "100%", textAlign: "left", borderCollapse: "collapse" }}>
          <thead style={{ background: "#f9fafb" }}>
            <tr>
              <th style={{ padding: "12px 16px", borderBottom: "1px solid #eee" }}>Analysis Time</th>
              <th style={{ padding: "12px 16px", borderBottom: "1px solid #eee" }}>Order ID</th>
              <th style={{ padding: "12px 16px", borderBottom: "1px solid #eee" }}>Puja</th>
              <th style={{ padding: "12px 16px", borderBottom: "1px solid #eee" }}>Pandit</th>
              <th style={{ padding: "12px 16px", borderBottom: "1px solid #eee" }}>AI Recommendation</th>
              {tab === "history" && <th style={{ padding: "12px 16px", borderBottom: "1px solid #eee" }}>Admin Verdict</th>}
              <th style={{ padding: "12px 16px", borderBottom: "1px solid #eee" }}>Action</th>
            </tr>
          </thead>
          <tbody>
            {items.map((o: any) => (
              <tr key={o.order_id} style={{ borderBottom: "1px solid #eee" }}>
                <td style={{ padding: "12px 16px" }}>{new Date(o.analysis_time).toLocaleString()}</td>
                <td style={{ padding: "12px 16px", fontFamily: "monospace" }}>{o.order_id.substring(0,8)}</td>
                <td style={{ padding: "12px 16px" }}>{o.puja_type}</td>
                <td style={{ padding: "12px 16px" }}>{o.partner_name}</td>
                <td style={{ padding: "12px 16px", fontWeight: "bold", color: o.ai_verdict === 'approved' ? 'green' : o.ai_verdict === 'review_required' ? 'orange' : 'red' }}>
                  {o.ai_verdict?.toUpperCase() || '-'}
                </td>
                {tab === "history" && (
                  <td style={{ padding: "12px 16px", fontWeight: "bold", color: o.admin_verdict === 'approved' ? 'green' : o.admin_verdict === 'flagged' ? 'orange' : 'red' }}>
                    {o.admin_verdict?.toUpperCase()}
                  </td>
                )}
                <td style={{ padding: "12px 16px" }}>
                  <button onClick={() => router.push(`/admin/orders/${o.order_id}`)} style={{ padding: "6px 12px", background: "black", color: "white", borderRadius: 4, cursor: "pointer" }}>
                    {tab === "pending" ? "Review" : "View Details"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {items.length === 0 && <div style={{ padding: 24, textAlign: "center", color: "#666" }}>{tab === 'pending' ? "No pending verifications! All caught up." : "No historical verifications found."}</div>}
      </div>
    </div>
  );
}
