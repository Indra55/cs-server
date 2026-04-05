"use client";
import React, { useEffect, useState } from "react";
import { api } from "../../../lib/api";
import { useRouter } from "next/navigation";

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const router = useRouter();

  useEffect(() => {
    api.get("/admin/orders").then(res => {
      setOrders(res.data);
      setLoading(false);
    }).catch(console.error);
  }, []);

  if (loading) return <div>Loading...</div>;

  return (
    <div>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 24 }}>
        <h1 style={{ fontSize: 24, fontWeight: 'bold' }}>All Orders</h1>
      </div>
      
      <div style={{ background: "white", borderRadius: 8, border: "1px solid #eee", overflow: "hidden" }}>
        <table style={{ width: "100%", textAlign: "left", borderCollapse: "collapse" }}>
          <thead style={{ background: "#f9fafb" }}>
            <tr>
              <th style={{ padding: "12px 16px", borderBottom: "1px solid #eee" }}>Date</th>
              <th style={{ padding: "12px 16px", borderBottom: "1px solid #eee" }}>Puja</th>
              <th style={{ padding: "12px 16px", borderBottom: "1px solid #eee" }}>Customer</th>
              <th style={{ padding: "12px 16px", borderBottom: "1px solid #eee" }}>Partner</th>
              <th style={{ padding: "12px 16px", borderBottom: "1px solid #eee" }}>Score</th>
              <th style={{ padding: "12px 16px", borderBottom: "1px solid #eee" }}>AI Verdict</th>
              <th style={{ padding: "12px 16px", borderBottom: "1px solid #eee" }}>Admin</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o: any) => (
              <tr 
                key={o.order_id} 
                onClick={() => router.push(`/admin/orders/${o.order_id}`)}
                style={{ cursor: "pointer", borderBottom: "1px solid #eee" }}
                onMouseOver={(e) => e.currentTarget.style.backgroundColor = '#f3f4f6'}
                onMouseOut={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
              >
                <td style={{ padding: "12px 16px", whiteSpace: "nowrap" }}>{new Date(o.created_at).toLocaleDateString()}</td>
                <td style={{ padding: "12px 16px" }}>{o.puja_type}</td>
                <td style={{ padding: "12px 16px" }}>{o.customer_name}</td>
                <td style={{ padding: "12px 16px" }}>{o.partner_name || "Unassigned"}</td>
                <td style={{ padding: "12px 16px" }}>{o.completeness_score ? `${Number(o.completeness_score)}%` : '-'}</td>
                <td style={{ padding: "12px 16px" }}>
                  <span style={{ 
                    padding: "4px 8px", borderRadius: 4, fontSize: 12, fontWeight: 500,
                    background: o.ai_verdict === 'approved' ? '#d1fae5' : o.ai_verdict === 'review_required' ? '#fef3c7' : '#f3f4f6',
                    color: o.ai_verdict === 'approved' ? '#065f46' : o.ai_verdict === 'review_required' ? '#92400e' : '#374151'
                  }}>
                    {o.ai_verdict || "Pending"}
                  </span>
                </td>
                <td style={{ padding: "12px 16px" }}>{o.admin_verdict || "-"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
