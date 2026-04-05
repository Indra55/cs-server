"use client";
import styles from "../dashboard.module.css";
import Link from "next/link";

const historyItems = [
  { id: "#DX-8810", devotee: "Meera Sharma", puja: "Ganesh Chaturthi Special", date: "Mar 28, 2024", score: 97.2, status: "approved", revenue: "₹2,500" },
  { id: "#DX-8792", devotee: "Ravi Patel", puja: "Satyanarayan Katha", date: "Mar 27, 2024", score: 94.8, status: "approved", revenue: "₹1,800" },
  { id: "#DX-8701", devotee: "Ananya Iyer", puja: "Navagraha Shanti", date: "Mar 26, 2024", score: 98.1, status: "approved", revenue: "₹3,200" },
  { id: "#DX-8655", devotee: "Deepak Verma", puja: "Maha Mrityunjaya", date: "Mar 25, 2024", score: 82.4, status: "retake", revenue: "₹2,800" },
  { id: "#DX-8590", devotee: "Kavita Reddy", puja: "Lakshmi Puja", date: "Mar 24, 2024", score: 96.5, status: "approved", revenue: "₹1,500" },
  { id: "#DX-8522", devotee: "Suresh Nair", puja: "Rudraabhishek", date: "Mar 23, 2024", score: 91.3, status: "approved", revenue: "₹4,100" },
  { id: "#DX-8490", devotee: "Pooja Mehta", puja: "Vastu Shanti", date: "Mar 22, 2024", score: 72.1, status: "rejected", revenue: "₹0" },
  { id: "#DX-8411", devotee: "Rajiv Gandhi", puja: "Griha Pravesh", date: "Mar 21, 2024", score: 99.0, status: "approved", revenue: "₹5,500" },
];

export default function HistoryPage() {
  const approvedCount = historyItems.filter(h => h.status === "approved").length;
  const avgScore = (historyItems.reduce((a, b) => a + b.score, 0) / historyItems.length).toFixed(1);

  return (
    <div className={styles.page}>
      <header className={styles.topBar}>
        <div className={styles.searchWrap}>
          <span className="material-icons-outlined">search</span>
          <input className={styles.searchInput} placeholder="Search order history..." />
        </div>
        <div className={styles.topBarRight}>
          <button className={styles.iconBtn}><span className="material-icons-outlined">download</span></button>
          <button className={styles.iconBtn}><span className="material-icons-outlined">filter_list</span></button>
        </div>
      </header>

      <section style={{ marginBottom: "var(--space-6)", animation: "fadeIn 0.5s ease-out" }}>
        <h1 style={{ fontFamily: "var(--font-serif)", fontSize: "2rem", fontWeight: 700, color: "var(--primary)", marginBottom: "var(--space-2)" }}>
          Fulfillment History
        </h1>
        <p style={{ fontSize: "0.9375rem", color: "var(--on-surface-variant)" }}>
          Complete audit trail of all completed puja assignments with AI quality scores.
        </p>
      </section>

      {/* Stats Row */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: "var(--space-4)", marginBottom: "var(--space-8)" }}>
        {[
          { label: "Total Completed", value: historyItems.length.toString(), icon: "check_circle", color: "var(--status-verified)" },
          { label: "Approved", value: approvedCount.toString(), icon: "verified", color: "var(--status-verified)" },
          { label: "Avg Quality Score", value: `${avgScore}%`, icon: "psychology", color: "var(--accent-gold)" },
          { label: "Total Revenue", value: "₹21,400", icon: "currency_rupee", color: "var(--accent-saffron)" },
        ].map((s, i) => (
          <div key={i} style={{
            background: "var(--surface)", borderRadius: "var(--radius-xl)", padding: "var(--space-5)",
            display: "flex", alignItems: "center", gap: "var(--space-4)",
            animation: `fadeIn 0.4s ease-out ${i * 0.1}s both`
          }}>
            <div style={{ width: 44, height: 44, borderRadius: "var(--radius-lg)", background: "var(--surface-container)", display: "flex", alignItems: "center", justifyContent: "center" }}>
              <span className="material-icons-outlined" style={{ fontSize: 22, color: s.color }}>{s.icon}</span>
            </div>
            <div>
              <div style={{ fontSize: "0.6875rem", fontWeight: 700, color: "var(--outline)", textTransform: "uppercase", letterSpacing: "0.06em" }}>{s.label}</div>
              <div style={{ fontFamily: "var(--font-serif)", fontSize: "1.5rem", fontWeight: 700, color: "var(--primary)" }}>{s.value}</div>
            </div>
          </div>
        ))}
      </div>

      {/* History Table */}
      <div style={{ background: "var(--surface)", borderRadius: "var(--radius-2xl)", padding: "var(--space-6)" }}>
        <div style={{ display: "grid", gridTemplateColumns: "0.6fr 1.3fr 1.2fr 0.8fr 0.8fr 0.6fr 0.5fr", padding: "var(--space-3) var(--space-4)", fontSize: "0.6875rem", fontWeight: 700, color: "var(--outline)", textTransform: "uppercase", letterSpacing: "0.06em" }}>
          <span>ORDER ID</span><span>DEVOTEE</span><span>PUJA TYPE</span><span>DATE</span><span>QUALITY SCORE</span><span>REVENUE</span><span>STATUS</span>
        </div>
        {historyItems.map((item, i) => (
          <Link href="/quality-audit" key={item.id} style={{ textDecoration: "none", color: "inherit" }}>
            <div style={{
              display: "grid", gridTemplateColumns: "0.6fr 1.3fr 1.2fr 0.8fr 0.8fr 0.6fr 0.5fr",
              alignItems: "center", padding: "var(--space-4)", borderRadius: "var(--radius-lg)",
              transition: "background 0.15s ease", cursor: "pointer",
              animation: `fadeIn 0.3s ease-out ${i * 0.04}s both`,
            }}
              onMouseEnter={e => (e.currentTarget.style.background = "var(--surface-container)")}
              onMouseLeave={e => (e.currentTarget.style.background = "transparent")}
            >
              <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.8125rem", color: "var(--outline)" }}>{item.id}</span>
              <span style={{ fontSize: "0.875rem", fontWeight: 600 }}>{item.devotee}</span>
              <span style={{ fontFamily: "var(--font-serif)", fontSize: "0.875rem", fontWeight: 500, color: "var(--primary)" }}>{item.puja}</span>
              <span style={{ fontSize: "0.8125rem", color: "var(--on-surface-variant)" }}>{item.date}</span>
              <div style={{ display: "flex", alignItems: "center", gap: "var(--space-2)" }}>
                <div style={{ width: 80, height: 4, background: "var(--surface-container-high)", borderRadius: 999, overflow: "hidden" }}>
                  <div style={{ height: "100%", width: `${item.score}%`, background: item.score >= 90 ? "var(--status-verified)" : item.score >= 80 ? "var(--accent-gold)" : "var(--error)", borderRadius: 999 }} />
                </div>
                <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.75rem", fontWeight: 600, color: item.score >= 90 ? "var(--status-verified)" : item.score >= 80 ? "var(--accent-gold)" : "var(--error)" }}>{item.score}%</span>
              </div>
              <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.875rem", fontWeight: 500 }}>{item.revenue}</span>
              <span className={`badge ${item.status === "approved" ? "badge-verified" : item.status === "retake" ? "badge-pending" : "badge-urgent"}`}>
                {item.status.toUpperCase()}
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
