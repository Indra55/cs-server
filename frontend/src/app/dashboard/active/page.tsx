"use client";
import styles from "../dashboard.module.css";
import Link from "next/link";

const activePujas = [
  { id: "#DX-9284", devotee: "Aditi Mishra", puja: "Maha Mrityunjaya", time: "10:30 AM", scheduled: "Today", status: "recording", statusText: "RECORDING", progress: 65, assignedTo: "Pandit Rajesh Sharma", language: "Hindi", specialInstructions: "Gotra: Kashyapa, use Bilva leaves" },
  { id: "#DX-8102", devotee: "Rahul Kapoor", puja: "Ganesh Sthapana", time: "11:45 AM", scheduled: "Today", status: "pending", statusText: "AWAITING", progress: 0, assignedTo: "Pandit Rajesh Sharma", language: "Hindi", specialInstructions: "Include Modak Naivedya" },
  { id: "#DX-7721", devotee: "Vikram Singh", puja: "Navagraha Shanti", time: "01:00 PM", scheduled: "Today", status: "urgent", statusText: "URGENT", progress: 0, assignedTo: "Pandit Rajesh Sharma", language: "Sanskrit", specialInstructions: "9 grains offering mandatory, Gotra: Bharadwaj" },
  { id: "#DX-6510", devotee: "Priya Deshmukh", puja: "Satyanarayan Katha", time: "03:30 PM", scheduled: "Today", status: "pending", statusText: "SCHEDULED", progress: 0, assignedTo: "Pandit Suresh Tiwari", language: "Marathi", specialInstructions: "Full 5-chapter recitation, Prasad photos needed" },
  { id: "#DX-5433", devotee: "Amit Kulkarni", puja: "Rudraabhishek", time: "05:00 PM", scheduled: "Today", status: "pending", statusText: "SCHEDULED", progress: 0, assignedTo: "Pandit Rajesh Sharma", language: "Hindi", specialInstructions: "Use Ganga Jal only, 11 rounds" },
  { id: "#DX-4891", devotee: "Sneha Gupta", puja: "Lakshmi Puja", time: "07:00 PM", scheduled: "Today", status: "pending", statusText: "SCHEDULED", progress: 0, assignedTo: "Pandit Mohan Das", language: "Hindi", specialInstructions: "Red cloth mandatory, lotus flowers required" },
];

export default function ActivePujasPage() {
  return (
    <div className={styles.page}>
      {/* Header */}
      <header className={styles.topBar}>
        <div className={styles.searchWrap}>
          <span className="material-icons-outlined">search</span>
          <input className={styles.searchInput} placeholder="Search active pujas..." />
        </div>
        <div className={styles.topBarRight}>
          <span style={{ fontSize: "0.875rem", color: "var(--on-surface-variant)" }}>
            <strong>6</strong> Active Pujas Today
          </span>
          <button className={styles.iconBtn}>
            <span className="material-icons-outlined">filter_list</span>
          </button>
          <button className={styles.iconBtn}>
            <span className="material-icons-outlined">notifications</span>
          </button>
        </div>
      </header>

      {/* Title Section */}
      <section style={{ marginBottom: "var(--space-6)", animation: "fadeIn 0.5s ease-out" }}>
        <h1 style={{ fontFamily: "var(--font-serif)", fontSize: "2rem", fontWeight: 700, color: "var(--primary)", marginBottom: "var(--space-2)" }}>
          Active Pujas
        </h1>
        <p style={{ fontSize: "0.9375rem", color: "var(--on-surface-variant)" }}>
          Real-time tracking of all ongoing and upcoming ritual assignments.
        </p>
      </section>

      {/* Priority Filters */}
      <div style={{ display: "flex", gap: "var(--space-2)", marginBottom: "var(--space-6)" }}>
        <button className="btn btn-primary btn-sm">All Active</button>
        <button className="btn btn-ghost btn-sm">
          <span className="material-icons-outlined" style={{ fontSize: 16, color: "var(--status-urgent)" }}>fiber_manual_record</span>
          Urgent
        </button>
        <button className="btn btn-ghost btn-sm">
          <span className="material-icons-outlined" style={{ fontSize: 16, color: "var(--accent-saffron)" }}>fiber_manual_record</span>
          In Progress
        </button>
        <button className="btn btn-ghost btn-sm">
          <span className="material-icons-outlined" style={{ fontSize: 16, color: "var(--status-active)" }}>fiber_manual_record</span>
          Scheduled
        </button>
      </div>

      {/* Puja Cards */}
      <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
        {activePujas.map((puja, i) => (
          <Link href="/order-detail" key={puja.id} style={{ textDecoration: "none", color: "inherit" }}>
            <div style={{
              background: "var(--surface)", borderRadius: "var(--radius-xl)", padding: "var(--space-5)",
              display: "grid", gridTemplateColumns: "2fr 1.5fr 1fr 1.2fr 0.8fr",
              alignItems: "center", gap: "var(--space-4)", transition: "all 0.25s ease",
              animation: `fadeIn 0.4s ease-out ${i * 0.05}s both`, cursor: "pointer",
            }}
              onMouseEnter={(e) => { (e.currentTarget as HTMLDivElement).style.boxShadow = "0 4px 12px rgba(60,36,21,0.06)"; (e.currentTarget as HTMLDivElement).style.transform = "translateY(-1px)"; }}
              onMouseLeave={(e) => { (e.currentTarget as HTMLDivElement).style.boxShadow = "none"; (e.currentTarget as HTMLDivElement).style.transform = "none"; }}
            >
              {/* Devotee */}
              <div style={{ display: "flex", alignItems: "center", gap: "var(--space-3)" }}>
                <div style={{ width: 40, height: 40, borderRadius: "50%", background: "var(--surface-container-high)", display: "flex", alignItems: "center", justifyContent: "center" }}>
                  <span className="material-icons-outlined" style={{ fontSize: 20, color: "var(--outline)" }}>person</span>
                </div>
                <div>
                  <div style={{ fontSize: "0.9375rem", fontWeight: 600, color: "var(--on-surface)" }}>{puja.devotee}</div>
                  <div style={{ fontSize: "0.75rem", color: "var(--outline)", fontFamily: "var(--font-mono)" }}>ID: {puja.id}</div>
                </div>
              </div>

              {/* Puja Info */}
              <div>
                <div style={{ fontFamily: "var(--font-serif)", fontSize: "0.9375rem", fontWeight: 600, color: "var(--primary)" }}>{puja.puja}</div>
                <div style={{ fontSize: "0.75rem", color: "var(--outline)", marginTop: 2 }}>{puja.specialInstructions}</div>
              </div>

              {/* Time */}
              <div>
                <div style={{ fontSize: "0.875rem", fontWeight: 500 }}>{puja.time}</div>
                <div style={{ fontSize: "0.75rem", color: "var(--outline)" }}>{puja.scheduled}</div>
              </div>

              {/* Progress */}
              <div>
                {puja.progress > 0 ? (
                  <div style={{ display: "flex", alignItems: "center", gap: "var(--space-3)" }}>
                    <div style={{ flex: 1, height: 4, background: "var(--surface-container)", borderRadius: 999, overflow: "hidden" }}>
                      <div style={{ height: "100%", width: `${puja.progress}%`, background: "var(--status-verified)", borderRadius: 999, transition: "width 1s ease" }} />
                    </div>
                    <span style={{ fontFamily: "var(--font-mono)", fontSize: "0.75rem", fontWeight: 600, color: "var(--status-verified)" }}>{puja.progress}%</span>
                  </div>
                ) : (
                  <span style={{ fontSize: "0.8125rem", color: "var(--outline)" }}>Not started</span>
                )}
              </div>

              {/* Status */}
              <span className={`badge badge-${puja.status}`}>{puja.statusText}</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
