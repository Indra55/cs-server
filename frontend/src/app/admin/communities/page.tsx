"use client";

import { useState, useEffect } from "react";
import { api } from "@/lib/api";

export default function AdminCommunitiesPage() {
  const [communities, setCommunities] = useState<any[]>([]);
  const [formData, setFormData] = useState({ name: "", description: "", cover_image: "" });
  const [message, setMessage] = useState("");

  const fetchCommunities = async () => {
    try {
      const res = await api.get("/communities");
      setCommunities(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchCommunities();
  }, []);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post("/communities/admin", formData);
      setMessage("Community created successfully!");
      setFormData({ name: "", description: "", cover_image: "" });
      fetchCommunities();
    } catch (err: any) {
      setMessage(err.response?.data?.message || "Failed to create community");
    }
  };

  return (
    <div style={{ padding: "2rem", maxWidth: "800px", margin: "0 auto", background: "var(--surface)", minHeight: "100vh" }}>
      <h1 style={{ fontFamily: "var(--font-serif)", fontSize: "2rem", color: "var(--on-surface)", marginBottom: "2rem" }}>
        Manage Communities
      </h1>

      <div style={{ background: "var(--surface-container-low)", padding: "1.5rem", borderRadius: "12px", marginBottom: "2rem", border: "1px solid var(--outline-variant)" }}>
        <h2 style={{ fontSize: "1.2rem", marginBottom: "1rem" }}>Create New Community</h2>
        {message && <p style={{ color: "var(--accent-saffron)", marginBottom: "1rem", fontWeight: 600 }}>{message}</p>}
        <form onSubmit={handleCreate} style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
          <input 
            type="text" 
            placeholder="Community Name" 
            value={formData.name}
            onChange={e => setFormData({...formData, name: e.target.value})}
            required
            style={{ padding: "0.75rem", borderRadius: "8px", border: "1px solid var(--outline-variant)", background: "var(--surface)" }}
          />
          <textarea 
            placeholder="Description" 
            value={formData.description}
            onChange={e => setFormData({...formData, description: e.target.value})}
            required
            rows={3}
            style={{ padding: "0.75rem", borderRadius: "8px", border: "1px solid var(--outline-variant)", background: "var(--surface)" }}
          />
          <input 
            type="url" 
            placeholder="Cover Image URL (Optional)" 
            value={formData.cover_image}
            onChange={e => setFormData({...formData, cover_image: e.target.value})}
            style={{ padding: "0.75rem", borderRadius: "8px", border: "1px solid var(--outline-variant)", background: "var(--surface)" }}
          />
          <button type="submit" style={{ padding: "0.75rem", borderRadius: "8px", background: "var(--primary)", color: "white", fontWeight: 600, border: "none", cursor: "pointer" }}>
            Create Community
          </button>
        </form>
      </div>

      <h2 style={{ fontSize: "1.5rem", marginBottom: "1rem" }}>Existing Communities</h2>
      <div style={{ display: "grid", gap: "1rem", gridTemplateColumns: "repeat(auto-fill, minmax(300px, 1fr))" }}>
        {communities.map(c => (
          <div key={c.id} style={{ background: "var(--surface-container-low)", padding: "1.5rem", borderRadius: "12px", border: "1px solid var(--outline-variant)" }}>
            <h3 style={{ fontSize: "1.2rem", color: "var(--on-surface)", marginBottom: "0.5rem" }}>{c.name}</h3>
            <p style={{ color: "var(--on-surface-variant)", fontSize: "0.9rem", marginBottom: "1rem" }}>{c.description}</p>
            <div style={{ background: "rgba(211,165,123,0.1)", color: "var(--accent-saffron)", padding: "0.25rem 0.75rem", borderRadius: "20px", display: "inline-block", fontSize: "0.8rem", fontWeight: 600 }}>
              {c.member_count} Members
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
