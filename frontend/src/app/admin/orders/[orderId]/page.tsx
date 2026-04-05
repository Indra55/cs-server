"use client";
import React, { useEffect, useState, useRef } from "react";
import { api } from "../../../../lib/api";
import { useParams } from "next/navigation";

export default function OrderVerificationPage() {
  const { orderId } = useParams();
  const [data, setData] = useState<any>(null);
  const [query, setQuery] = useState("");
  const [queryResult, setQueryResult] = useState<any>(null);
  const [loadingQuery, setLoadingQuery] = useState(false);
  const [adminNotes, setAdminNotes] = useState("");
  const [tickedCheckpoints, setTickedCheckpoints] = useState<Set<number>>(new Set());
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    api.get(`/admin/orders/${orderId}`).then(res => setData(res.data)).catch(console.error);
  }, [orderId]);

  if (!data) return <div>Loading...</div>;

  const { order, analysis } = data;

  const handleQuery = async () => {
    if (!query) return;
    setLoadingQuery(true);
    try {
      const res = await api.post("/sarvam/query-video", { orderId, query });
      setQueryResult(res.data);
    } catch (e) {
      console.error(e);
    } finally {
      setLoadingQuery(false);
    }
  };

  const seekTo = (seconds: number) => {
    if (videoRef.current) {
      videoRef.current.currentTime = seconds;
      videoRef.current.play();
    }
  };

  const submitVerdict = async (verdict: string) => {
    if (verdict === "approved") {
      if (analysis?.checkpoints?.length && tickedCheckpoints.size !== analysis.checkpoints.length) {
        alert("You must manually check off every Ritual Checkpoint before approving this order.");
        return;
      }
    }

    try {
      await api.post(`/orders/${orderId}/admin-verdict`, { verdict, notes: adminNotes });
      alert(`Verdict updated to ${verdict}`);
      window.location.reload();
    } catch (e) {
      console.error(e);
      alert("Failed to submit verdict");
    }
  };

  return (
    <div style={{ paddingBottom: 64 }}>
      <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 24, fontWeight: 'bold' }}>Verification: {orderId}</h1>
          <p style={{ color: "#666" }}>{order.puja_type} • {order.customer_name} • Pandit: {order.partner_name}</p>
        </div>
        <div>
          <span style={{ 
            padding: "8px 16px", borderRadius: 4, fontWeight: "bold",
            background: analysis?.adminVerdict ? '#d1fae5' : '#fef3c7',
            color: analysis?.adminVerdict ? '#065f46' : '#92400e'
          }}>
            ADMIN VERDICT: {analysis?.adminVerdict || "PENDING"}
          </span>
        </div>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 24 }}>
        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          {/* VIDEO SECTION */}
          <div style={{ background: "black", borderRadius: 8, overflow: "hidden", aspectRatio: "16/9" }}>
             <video ref={videoRef} controls style={{ width: "100%", height: "100%" }} src={order.video_url} />
          </div>

          {/* CHECKPOINT PANEL */}
          <div style={{ background: "white", padding: 24, borderRadius: 8, border: "1px solid #eee" }}>
            <h2 style={{ fontSize: 18, fontWeight: "bold", marginBottom: 16 }}>Ritual Checkpoints</h2>
            {analysis?.checkpoints?.length > 0 ? (
              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {analysis.checkpoints.map((cp: any, idx: number) => (
                  <div key={idx} 
                       onClick={() => cp.startTime != null && seekTo(cp.startTime)}
                       style={{ display: "flex", justifyContent: "space-between", padding: 12, border: "1px solid #eee", borderRadius: 4, cursor: cp.startTime != null ? "pointer" : "default", background: cp.startTime != null ? "#f9fafb" : "white" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                      <input 
                        type="checkbox" 
                        checked={tickedCheckpoints.has(idx)}
                        onChange={(e) => {
                          e.stopPropagation();
                          const nextSet = new Set(tickedCheckpoints);
                          if (nextSet.has(idx)) nextSet.delete(idx);
                          else nextSet.add(idx);
                          setTickedCheckpoints(nextSet);
                        }}
                        style={{ width: 24, height: 24, cursor: "pointer", accentColor: "#10B981" }}
                      />
                      <div>
                        <h4 style={{ fontWeight: "bold" }}>{cp.name}</h4>
                        <p style={{ fontSize: 14, color: "#666" }}>{cp.summary}</p>
                      </div>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <span style={{ fontWeight: "bold", color: cp.status === 'verified' ? 'green' : cp.status === 'skipped' ? 'gray' : 'red' }}>
                        {cp.status.toUpperCase()}
                      </span>
                      {cp.startTime != null && <p style={{ fontSize: 12, color: "#999" }}>{Math.floor(cp.startTime/60)}:{Math.floor(cp.startTime%60).toString().padStart(2, "0")}</p>}
                    </div>
                  </div>
                ))}
              </div>
            ) : <p>No checkpoints found.</p>}
          </div>

          {/* QUERY SECTION */}
          <div style={{ background: "white", padding: 24, borderRadius: 8, border: "1px solid #eee" }}>
            <h2 style={{ fontSize: 18, fontWeight: "bold", marginBottom: 16 }}>Query Video</h2>
            <div style={{ display: "flex", gap: 8 }}>
              <input 
                type="text" 
                value={query} 
                onChange={(e) => setQuery(e.target.value)} 
                placeholder="Ask e.g. 'Did the pandit offer flowers?'"
                style={{ flex: 1, padding: 8, border: "1px solid #ccc", borderRadius: 4 }}
              />
              <button onClick={handleQuery} disabled={loadingQuery} style={{ background: "black", color: "white", padding: "8px 16px", borderRadius: 4 }}>
                {loadingQuery ? "Asking..." : "Ask AI"}
              </button>
            </div>
            {queryResult && (
              <div style={{ marginTop: 16, padding: 16, background: "#f3f4f6", borderLeft: "4px solid #3b82f6", borderRadius: 4 }}>
                <p><strong>Answer:</strong> {queryResult.answer.answer}</p>
                <div style={{ display: "flex", justifyContent: "space-between", marginTop: 8 }}>
                  <span style={{ fontSize: 12, color: "#666" }}>Confidence: {queryResult.answer.confidence}</span>
                  {queryResult.answer.timestamp && (
                    <button onClick={() => seekTo(queryResult.answer.timestamp.start_time_seconds)} style={{ color: "#3b82f6", textDecoration: "underline", background: "none", border: "none", cursor: "pointer" }}>
                      Jump to {queryResult.answer.timestamp.start_time_seconds}s
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 24 }}>
          {/* AI ANALYSIS PANEL */}
          <div style={{ background: "white", padding: 24, borderRadius: 8, border: "1px solid #eee" }}>
            <h2 style={{ fontSize: 18, fontWeight: "bold", marginBottom: 16 }}>AI Analysis Report</h2>
            
            <div style={{ display: "flex", gap: 16, marginBottom: 24 }}>
              <div style={{ flex: 1, textAlign: "center", padding: 16, background: "#f3f4f6", borderRadius: 8 }}>
                <div style={{ fontSize: 32, fontWeight: "bold", color: "#10B981" }}>{analysis?.completenessScore || 0}%</div>
                <div style={{ fontSize: 12, color: "#666" }}>COMPLETENESS</div>
              </div>
              <div style={{ flex: 1, textAlign: "center", padding: 16, background: "#f3f4f6", borderRadius: 8 }}>
                <div style={{ fontSize: 32, fontWeight: "bold", color: "#3B82F6" }}>{analysis?.authenticityScore || 0}%</div>
                <div style={{ fontSize: 12, color: "#666" }}>AUTHENTICITY</div>
              </div>
            </div>

            <div style={{ marginBottom: 16 }}>
              <h3 style={{ fontSize: 14, fontWeight: "bold", color: "#666" }}>AI VERDICT</h3>
              <p style={{ fontWeight: "bold" }}>{analysis?.verdict?.toUpperCase()}</p>
              <p style={{ fontSize: 14 }}>{analysis?.verdictReason}</p>
            </div>

            <div style={{ marginBottom: 16 }}>
               <h3 style={{ fontSize: 14, fontWeight: "bold", color: "#666" }}>AI INSIGHTS</h3>
               <p style={{ fontSize: 14 }}>{analysis?.insights}</p>
            </div>

            <div style={{ marginBottom: 16 }}>
               <h3 style={{ fontSize: 14, fontWeight: "bold", color: "#666" }}>FRAUD FLAGS</h3>
               {analysis?.fraudFlags?.length > 0 ? (
                 <ul style={{ paddingLeft: 20, fontSize: 14, color: "red" }}>
                   {analysis.fraudFlags.map((f: string, i: number) => <li key={i}>{f}</li>)}
                 </ul>
               ) : <p style={{ fontSize: 14, color: "green" }}>No suspicious activity detected.</p>}
            </div>

            <div>
               <h3 style={{ fontSize: 14, fontWeight: "bold", color: "#666" }}>MISSING MANTRAS</h3>
               {analysis?.missingMantras?.length > 0 ? (
                 <ul style={{ paddingLeft: 20, fontSize: 14, color: "orange" }}>
                   {analysis.missingMantras.map((m: string, i: number) => <li key={i}>{m}</li>)}
                 </ul>
               ) : <p style={{ fontSize: 14 }}>All expected mantras present.</p>}
            </div>
          </div>

          {/* HUMAN VERDICT SECTION */}
          <div style={{ background: "white", padding: 24, borderRadius: 8, border: "1px solid #eee" }}>
            <h2 style={{ fontSize: 18, fontWeight: "bold", marginBottom: 16 }}>Admin Decision</h2>
            
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <textarea 
                value={adminNotes} 
                onChange={(e) => setAdminNotes(e.target.value)} 
                placeholder="Enter notes for the pandit or internal record..."
                style={{ width: "100%", padding: 12, border: "1px solid #ccc", borderRadius: 4, minHeight: 100 }}
              />
              
              <div style={{ display: "flex", gap: 8 }}>
                <button onClick={() => submitVerdict("approved")} style={{ flex: 1, padding: 12, background: "#10B981", color: "white", border: "none", borderRadius: 4, fontWeight: "bold", cursor: "pointer" }}>APPROVE</button>
                <button onClick={() => submitVerdict("flagged")} style={{ flex: 1, padding: 12, background: "#F59E0B", color: "white", border: "none", borderRadius: 4, fontWeight: "bold", cursor: "pointer" }}>FLAG</button>
                <button onClick={() => submitVerdict("rejected")} style={{ flex: 1, padding: 12, background: "#EF4444", color: "white", border: "none", borderRadius: 4, fontWeight: "bold", cursor: "pointer" }}>REJECT</button>
              </div>
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
