"use client";
import React, { useEffect, useState } from "react";
import { api } from "../../../lib/api";

export default function AdminAnalyticsPage() {
  const [data, setData] = useState<any>(null);

  useEffect(() => {
    api.get("/admin/analytics").then(res => setData(res.data)).catch(console.error);
  }, []);

  if (!data) return <div>Loading Analytics...</div>;

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 'bold', marginBottom: 24 }}>Platform Analytics</h1>
      
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginBottom: 32 }}>
        <div style={{ background: "white", padding: 24, borderRadius: 8, border: "1px solid #eee", textAlign: "center" }}>
          <h3 style={{ fontSize: 14, color: "#666" }}>Total Completed Pujas</h3>
          <p style={{ fontSize: 40, fontWeight: "bold" }}>{data.totalCompleted}</p>
        </div>
        <div style={{ background: "white", padding: 24, borderRadius: 8, border: "1px solid #eee", textAlign: "center" }}>
          <h3 style={{ fontSize: 14, color: "#666" }}>Average Approval Rate</h3>
          <p style={{ fontSize: 40, fontWeight: "bold", color: "#10B981" }}>{data.approvalRate}%</p>
        </div>
        <div style={{ background: "white", padding: 24, borderRadius: 8, border: "1px solid #eee", textAlign: "center" }}>
          <h3 style={{ fontSize: 14, color: "#666" }}>Average Completeness Score</h3>
          <p style={{ fontSize: 40, fontWeight: "bold", color: "#3B82F6" }}>{data.avgCompleteness}%</p>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
        <div style={{ background: "white", padding: 24, borderRadius: 8, border: "1px solid #eee" }}>
          <h3 style={{ fontSize: 16, fontWeight: "bold", marginBottom: 16 }}>Common AI Fraud Flags</h3>
          <ul style={{ paddingLeft: 20 }}>
            <li>Acoustic mismatch detected (Audio spliced)</li>
            <li>No face detected during sankalp phase</li>
            <li>Video length suspiciously short</li>
            <li>Looping audio detected</li>
          </ul>
        </div>

        <div style={{ background: "white", padding: 24, borderRadius: 8, border: "1px solid #eee" }}>
          <h3 style={{ fontSize: 16, fontWeight: "bold", marginBottom: 16 }}>Top performing partners</h3>
          <ul style={{ paddingLeft: 20, color: "green" }}>
            <li>Hari Om Temple - 98.4%</li>
            <li>Pandit Ramesh Sharma - 96.2%</li>
            <li>Kashi Vishwanath Trust - 95.9%</li>
          </ul>
        </div>
      </div>
    </div>
  );
}
