"use client";
import { useState } from "react";
import styles from "./onboarding.module.css";
import Link from "next/link";

export default function OnboardingPage() {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    templeName: "",
    location: "",
    capacity: "",
    primaryRituals: "",
    contactName: "",
    phone: "",
  });

  const handleChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  return (
    <div className={styles.page}>
      {/* Header */}
      <nav className={styles.nav}>
        <div className={styles.navInner}>
          <div className={styles.logo}>
            <span className="material-icons-outlined">self_improvement</span>
            <span>DivineAI</span>
          </div>
          <div className={styles.stepIndicator}>
            <div className={`${styles.stepDot} ${step >= 1 ? styles.stepActive : ""}`}>1</div>
            <div className={styles.stepLine} />
            <div className={`${styles.stepDot} ${step >= 2 ? styles.stepActive : ""}`}>2</div>
            <div className={styles.stepLine} />
            <div className={`${styles.stepDot} ${step >= 3 ? styles.stepActive : ""}`}>3</div>
          </div>
          <Link href="/auth" className="btn btn-ghost btn-sm">
            <span className="material-icons-outlined">close</span>
          </Link>
        </div>
      </nav>

      {/* Main */}
      <main className={styles.main}>
        <div className={styles.content}>
          <div className={styles.header}>
            <h1 className={styles.title}>Initialize Your Sanctuary</h1>
            <p className={styles.subtitle}>
              Let&apos;s define the physical foundation of your spiritual fulfillment experience.
            </p>
          </div>

          <div className={styles.formGrid}>
            {/* Form Section */}
            <div className={styles.formSection}>
              <h3 className={styles.sectionTitle}>Basic Configuration</h3>

              <div className={styles.fieldGrid}>
                <div className={styles.field}>
                  <label>Temple / Organization Name</label>
                  <input
                    className="input"
                    placeholder="Kashi Vishwanath Temple"
                    value={formData.templeName}
                    onChange={(e) => handleChange("templeName", e.target.value)}
                  />
                </div>
                <div className={styles.field}>
                  <label>Location</label>
                  <input
                    className="input"
                    placeholder="Varanasi, Uttar Pradesh"
                    value={formData.location}
                    onChange={(e) => handleChange("location", e.target.value)}
                  />
                </div>
                <div className={styles.field}>
                  <label>Capacity (Pandits Available)</label>
                  <input
                    className="input"
                    placeholder="e.g., 12"
                    value={formData.capacity}
                    onChange={(e) => handleChange("capacity", e.target.value)}
                  />
                </div>
                <div className={styles.field}>
                  <label>Primary Ritual Offerings</label>
                  <input
                    className="input"
                    placeholder="Ganesh Puja, Satyanarayan, Rudraabhishek..."
                    value={formData.primaryRituals}
                    onChange={(e) => handleChange("primaryRituals", e.target.value)}
                  />
                </div>
                <div className={styles.field}>
                  <label>Primary Contact Name</label>
                  <input
                    className="input"
                    placeholder="Pandit Rajesh Sharma"
                    value={formData.contactName}
                    onChange={(e) => handleChange("contactName", e.target.value)}
                  />
                </div>
                <div className={styles.field}>
                  <label>Phone Number</label>
                  <input
                    className="input"
                    placeholder="+91 98765 43210"
                    value={formData.phone}
                    onChange={(e) => handleChange("phone", e.target.value)}
                  />
                </div>
              </div>
            </div>

            {/* AI Suggestions */}
            <div className={styles.aiPanel}>
              <div className={styles.aiCard}>
                <div className={styles.aiHeader}>
                  <span className="material-icons-outlined">auto_awesome</span>
                  <h4>DivineAI Suggestions</h4>
                </div>
                <p className={styles.aiText}>
                  Based on typical temple configurations, I recommend a tiered scheduling layout for organizations with more than 5 pandits to optimize ritual flow and reduce conflict.
                </p>
                <div className={styles.aiTip}>
                  <span className="material-icons-outlined">lightbulb</span>
                  <span>Pro tip: Add high-res photos of your sanctum to improve AI verification accuracy by 23%.</span>
                </div>
              </div>

              <div className={styles.previewCard}>
                <h4 className={styles.previewTitle}>Visualizing Your Sanctuary</h4>
                <div className={styles.previewGrid}>
                  <div className={styles.previewItem}>
                    <span className="material-icons-outlined">temple_hindu</span>
                    <span>Main Sanctum</span>
                  </div>
                  <div className={styles.previewItem}>
                    <span className="material-icons-outlined">videocam</span>
                    <span>Recording Zone</span>
                  </div>
                  <div className={styles.previewItem}>
                    <span className="material-icons-outlined">inventory_2</span>
                    <span>Samagri Store</span>
                  </div>
                  <div className={styles.previewItem}>
                    <span className="material-icons-outlined">meeting_room</span>
                    <span>Devotee Area</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Actions */}
          <div className={styles.actions}>
            <div className={styles.readyCard}>
              <h4>Ready to Proceed?</h4>
              <p>Your venue configuration creates the blueprint for all future puja assignments and AI verification protocols.</p>
            </div>
            <div className={styles.actionBtns}>
              <button className="btn btn-secondary">Save as Draft</button>
              <button className="btn btn-primary" onClick={() => setStep(Math.min(step + 1, 3))}>
                <span className="material-icons-outlined">arrow_forward</span>
                Continue Setup
              </button>
            </div>
          </div>
        </div>
      </main>

      {/* Footer */}
      <footer className={styles.footer}>
        <Link href="#">Privacy</Link>
        <Link href="#">Terms</Link>
        <Link href="#">Support</Link>
        <span>&copy; 2024 IntelliManager &amp; DivineAI. Editorial Organicism.</span>
      </footer>
    </div>
  );
}
