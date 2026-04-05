"use client";
import React, { useEffect, useState } from "react";
import { api } from "../../../lib/api";

export default function AdminPartnersPage() {
  const [partners, setPartners] = useState([]);

  useEffect(() => {
    api.get("/admin/partners").then(res => setPartners(res.data)).catch(console.error);
  }, []);

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 'bold', marginBottom: 24 }}>Partners (Pandits)</h1>
      <div style={{ background: "white", borderRadius: 8, border: "1px solid #eee", overflow: "hidden" }}>
        <table style={{ width: "100%", textAlign: "left", borderCollapse: "collapse" }}>
          <thead style={{ background: "#f9fafb" }}>
            <tr>
              <th style={{ padding: "12px 16px", borderBottom: "1px solid #eee" }}>Name</th>
              <th style={{ padding: "12px 16px", borderBottom: "1px solid #eee" }}>Temple</th>
              <th style={{ padding: "12px 16px", borderBottom: "1px solid #eee" }}>Location</th>
              <th style={{ padding: "12px 16px", borderBottom: "1px solid #eee" }}>Orders</th>
              <th style={{ padding: "12px 16px", borderBottom: "1px solid #eee" }}>Quality Score</th>
              <th style={{ padding: "12px 16px", borderBottom: "1px solid #eee" }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {partners.map((p: any) => (
              <tr key={p.id} style={{ borderBottom: "1px solid #eee" }}>
                <td style={{ padding: "12px 16px", fontWeight: "bold" }}>{p.full_name}</td>
                <td style={{ padding: "12px 16px" }}>{p.temple_affiliation || "-"}</td>
                <td style={{ padding: "12px 16px" }}>{p.city}, {p.region}</td>
                <td style={{ padding: "12px 16px" }}>{p.total_orders}</td>
                <td style={{ padding: "12px 16px" }}>{p.quality_score}%</td>
                <td style={{ padding: "12px 16px" }}>
                   <span style={{ padding: "4px 8px", background: p.is_onboarded ? '#d1fae5' : '#fee2e2', color: p.is_onboarded ? '#065f46' : '#991b1b', borderRadius: 4, fontSize: 12 }}>
                     {p.is_onboarded ? "ACTIVE" : "INACTIVE"}
                   </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
