"use client";
import React, { useEffect, useState } from "react";
import { api } from "../../lib/api";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function AdminDashboardPage() {
  const [stats, setStats] = useState<any>(null);
  const router = useRouter();

  useEffect(() => {
    api.get("/admin/dashboard").then(res => setStats(res.data)).catch(console.error);
  }, []);

  if (!stats) return <div>Loading...</div>;

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 'bold', marginBottom: 24 }}>Admin Dashboard</h1>
      
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 16, marginBottom: 32 }}>
        <div style={{ background: "white", padding: 24, borderRadius: 8, border: "1px solid #eee" }}>
          <h3 style={{ fontSize: 14, color: "#666" }}>Total Orders (Today)</h3>
          <p style={{ fontSize: 32, fontWeight: "bold" }}>{stats.totalOrdersToday}</p>
        </div>
        <div style={{ background: "white", padding: 24, borderRadius: 8, border: "1px solid #eee" }}>
          <h3 style={{ fontSize: 14, color: "#666" }}>Pending Verifications</h3>
          <p style={{ fontSize: 32, fontWeight: "bold", color: "#F59E0B" }}>{stats.pendingVerifications}</p>
        </div>
        <div style={{ background: "white", padding: 24, borderRadius: 8, border: "1px solid #eee" }}>
          <h3 style={{ fontSize: 14, color: "#666" }}>Approved (Today)</h3>
          <p style={{ fontSize: 32, fontWeight: "bold", color: "#10B981" }}>{stats.approvedToday}</p>
        </div>
        <div style={{ background: "white", padding: 24, borderRadius: 8, border: "1px solid #eee" }}>
          <h3 style={{ fontSize: 14, color: "#666" }}>Flagged/Rejected (Today)</h3>
          <p style={{ fontSize: 32, fontWeight: "bold", color: "#EF4444" }}>{stats.flaggedToday}</p>
        </div>
      </div>

      <h2 style={{ fontSize: 20, fontWeight: 'bold', marginBottom: 16 }}>Recent Orders</h2>
      <div style={{ background: "white", borderRadius: 8, border: "1px solid #eee", overflow: "hidden" }}>
        <table style={{ width: "100%", textAlign: "left", borderCollapse: "collapse" }}>
          <thead style={{ background: "#f9fafb" }}>
            <tr>
              <th style={{ padding: "12px 16px", borderBottom: "1px solid #eee" }}>Order ID</th>
              <th style={{ padding: "12px 16px", borderBottom: "1px solid #eee" }}>Puja Type</th>
              <th style={{ padding: "12px 16px", borderBottom: "1px solid #eee" }}>Status</th>
              <th style={{ padding: "12px 16px", borderBottom: "1px solid #eee" }}>AI Verdict</th>
              <th style={{ padding: "12px 16px", borderBottom: "1px solid #eee" }}>Admin Verdict</th>
            </tr>
          </thead>
          <tbody>
            {stats.recentOrders.map((o: any) => (
              <tr 
                key={o.order_id} 
                onClick={() => router.push(`/admin/orders/${o.order_id}`)}
                style={{ cursor: "pointer", borderBottom: "1px solid #eee" }}
                onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#f3f4f6'}
                onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
              >
                <td style={{ padding: "12px 16px" }}>{o.order_id.substring(0,8)}</td>
                <td style={{ padding: "12px 16px" }}>{o.puja_type}</td>
                <td style={{ padding: "12px 16px" }}>{o.status}</td>
                <td style={{ padding: "12px 16px" }}>{o.ai_verdict || "pending"}</td>
                <td style={{ padding: "12px 16px", color: o.admin_verdict === "approved" ? "green" : o.admin_verdict === "flagged" ? "orange" : "inherit" }}>
                  {o.admin_verdict || "Pending"}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
