"use client";
import styles from "../dashboard.module.css";

export default function SettingsPage() {
  return (
    <div className={styles.page}>
      <header className={styles.topBar}>
        <h2 style={{ fontFamily: "var(--font-serif)", fontSize: "1.5rem", fontWeight: 700, color: "var(--primary)" }}>Settings</h2>
        <button className="btn btn-primary btn-sm"><span className="material-icons-outlined">save</span>Save Changes</button>
      </header>

      <section style={{ marginBottom: "var(--space-6)", animation: "fadeIn 0.5s ease-out" }}>
        <h1 style={{ fontFamily: "var(--font-serif)", fontSize: "2rem", fontWeight: 700, color: "var(--primary)", marginBottom: "var(--space-2)" }}>
          Partner Configuration
        </h1>
        <p style={{ fontSize: "0.9375rem", color: "var(--on-surface-variant)" }}>
          Manage your temple profile, AI preferences, language settings, and notification controls.
        </p>
      </section>

      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: "var(--space-6)" }}>
        {/* Profile */}
        <div style={{ background: "var(--surface)", borderRadius: "var(--radius-2xl)", padding: "var(--space-6)" }}>
          <h3 style={{ fontFamily: "var(--font-serif)", fontSize: "1.125rem", fontWeight: 600, color: "var(--primary)", marginBottom: "var(--space-5)" }}>
            <span className="material-icons-outlined" style={{ fontSize: 20, verticalAlign: "middle", marginRight: 8 }}>person</span>
            Temple Profile
          </h3>
          {[
            { label: "Organization Name", value: "Kashi Vishwanath Temple" },
            { label: "Primary Contact", value: "Pandit Rajesh Sharma" },
            { label: "Location", value: "Varanasi, Uttar Pradesh" },
            { label: "Partner ID", value: "P-0101" },
            { label: "Contact Phone", value: "+91 98765 43210" },
          ].map((f) => (
            <div key={f.label} style={{ marginBottom: "var(--space-4)" }}>
              <label style={{ fontSize: "0.8125rem", fontWeight: 600, color: "var(--on-surface)", display: "block", marginBottom: "var(--space-1)" }}>{f.label}</label>
              <input className="input" defaultValue={f.value} />
            </div>
          ))}
        </div>

        {/* AI & Language */}
        <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-6)" }}>
          <div style={{ background: "var(--surface)", borderRadius: "var(--radius-2xl)", padding: "var(--space-6)" }}>
            <h3 style={{ fontFamily: "var(--font-serif)", fontSize: "1.125rem", fontWeight: 600, color: "var(--primary)", marginBottom: "var(--space-5)" }}>
              <span className="material-icons-outlined" style={{ fontSize: 20, verticalAlign: "middle", marginRight: 8 }}>translate</span>
              Language &amp; Accessibility
            </h3>
            <div style={{ marginBottom: "var(--space-4)" }}>
              <label style={{ fontSize: "0.8125rem", fontWeight: 600, display: "block", marginBottom: "var(--space-1)" }}>Primary Interface Language</label>
              <select className="input" defaultValue="hi">
                <option value="hi">Hindi (हिन्दी)</option>
                <option value="en">English</option>
                <option value="sa">Sanskrit (संस्कृत)</option>
                <option value="mr">Marathi (मराठी)</option>
                <option value="ta">Tamil (தமிழ்)</option>
                <option value="te">Telugu (తెలుగు)</option>
                <option value="kn">Kannada (ಕನ್ನಡ)</option>
                <option value="bn">Bengali (বাংলা)</option>
              </select>
            </div>
            <div style={{ marginBottom: "var(--space-4)" }}>
              <label style={{ fontSize: "0.8125rem", fontWeight: 600, display: "block", marginBottom: "var(--space-1)" }}>Voice Assistant Language</label>
              <select className="input" defaultValue="hi">
                <option value="hi">Hindi</option>
                <option value="en">English</option>
                <option value="sa">Sanskrit</option>
              </select>
            </div>
            {[
              { label: "Enable Voice Commands", checked: true },
              { label: "Text-to-Speech for Checklists", checked: true },
              { label: "Auto-translate customer notes", checked: false },
            ].map((t) => (
              <label key={t.label} style={{ display: "flex", alignItems: "center", gap: "var(--space-3)", padding: "var(--space-3) 0", fontSize: "0.875rem", cursor: "pointer" }}>
                <input type="checkbox" defaultChecked={t.checked} style={{ accentColor: "var(--primary)" }} />
                {t.label}
              </label>
            ))}
          </div>

          <div style={{ background: "var(--surface)", borderRadius: "var(--radius-2xl)", padding: "var(--space-6)" }}>
            <h3 style={{ fontFamily: "var(--font-serif)", fontSize: "1.125rem", fontWeight: 600, color: "var(--primary)", marginBottom: "var(--space-5)" }}>
              <span className="material-icons-outlined" style={{ fontSize: 20, verticalAlign: "middle", marginRight: 8 }}>auto_awesome</span>
              AI Preferences
            </h3>
            {[
              { label: "Real-time ritual guidance overlays", checked: true },
              { label: "Auto-generate puja checklists", checked: true },
              { label: "AI Quality pre-check before submission", checked: true },
              { label: "Fraud detection alerts", checked: true },
              { label: "Predictive scheduling suggestions", checked: false },
              { label: "Edge AI (offline verification)", checked: false },
            ].map((t) => (
              <label key={t.label} style={{ display: "flex", alignItems: "center", gap: "var(--space-3)", padding: "var(--space-3) 0", fontSize: "0.875rem", cursor: "pointer" }}>
                <input type="checkbox" defaultChecked={t.checked} style={{ accentColor: "var(--primary)" }} />
                {t.label}
              </label>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
