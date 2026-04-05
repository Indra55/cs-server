"use client";
import React, { useEffect, useState } from "react";
import { api } from "../../../lib/api";

export default function AdminSettingsPage() {
  const [types, setTypes] = useState([]);

  useEffect(() => {
    api.get("/puja-scripts").then(res => setTypes(res.data.pujaTypes)).catch(console.error);
  }, []);

  return (
    <div>
      <h1 style={{ fontSize: 24, fontWeight: 'bold', marginBottom: 24 }}>Settings & Knowledge Base</h1>
      
      <div style={{ background: "white", padding: 24, borderRadius: 8, border: "1px solid #eee", marginBottom: 24 }}>
        <h2 style={{ fontSize: 18, fontWeight: "bold", marginBottom: 16 }}>Puja Knowledge Base Editor</h2>
        <p style={{ color: "#666", marginBottom: 16 }}>Edit the default checklist scripts that populate for pandits before verify-checklists phase.</p>
        
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {types.map((t: string) => (
             <div key={t} style={{ border: "1px solid #ddd", padding: "12px 24px", borderRadius: 4, cursor: "pointer", background: "#f9fafb" }}>
               {t}
             </div>
          ))}
          <div style={{ border: "1px dashed #ccc", padding: "12px 24px", borderRadius: 4, cursor: "pointer", color: "#666" }}>
            + Add New Puja Type
          </div>
        </div>
      </div>

      <div style={{ background: "white", padding: 24, borderRadius: 8, border: "1px solid #eee" }}>
        <h2 style={{ fontSize: 18, fontWeight: "bold", marginBottom: 16 }}>System Config</h2>
        <div style={{ display: "grid", gap: 16 }}>
          <div>
            <label style={{ display: "block", fontWeight: "bold", marginBottom: 8 }}>Auto-Approval Threshold (%)</label>
            <input type="number" defaultValue={95} style={{ padding: 8, border: "1px solid #ccc", borderRadius: 4 }} />
            <p style={{ fontSize: 12, color: "#666", marginTop: 4 }}>Automatically approve videos with Authenticity & Completeness scores above this threshold.</p>
          </div>
          <div>
             <label style={{ display: "block", fontWeight: "bold", marginBottom: 8 }}>Fraud Flag Sensitivity</label>
             <select style={{ padding: 8, border: "1px solid #ccc", borderRadius: 4 }}>
                <option>Low</option>
                <option selected>Medium</option>
                <option>High (Strict)</option>
             </select>
          </div>
        </div>
        <button style={{ marginTop: 24, padding: "8px 16px", background: "black", color: "white", borderRadius: 4 }}>Save Configuration</button>
      </div>
    </div>
  );
}
