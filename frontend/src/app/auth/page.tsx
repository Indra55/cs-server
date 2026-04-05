"use client";
import { useState } from "react";
import styles from "./auth.module.css";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../lib/api";

type Role = "partner" | "admin" | "customer" | "vendor";

export default function AuthPage() {
  const [isSignUp, setIsSignUp] = useState(false);
  const [selectedRole, setSelectedRole] = useState<Role>("partner");
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    full_name: "",
    phone: "",
    address: ""
  });
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  
  const { login } = useAuth();
  const router = useRouter();

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSubmit = async (e: React.SubmitEvent) => {
    e.preventDefault();
    setError("");
    setIsSubmitting(true);

    // Hardcoded Temple Partner Bypass
    if (!isSignUp && selectedRole === "partner") {
      const credentials = [
        { id: "TMPL001", pwd: "ucchi123" },
        { id: "TMPL002", pwd: "bhimashankar456" },
        { id: "TMPL003", pwd: "kamlamba789" }
      ];
      const match = credentials.find(c => c.id === formData.email && c.pwd === formData.password);
      if (match) {
        // Bypass complete
        setIsSubmitting(false);
        router.push(`/temple/dashboard?id=${match.id}`);
        return;
      } else if (formData.email.startsWith("TMPL")) {
        setError("Invalid Temple Partner credentials.");
        setIsSubmitting(false);
        return;
      }
    }

    try {
      if (isSignUp) {
        const res = await api.post("/auth/signup", {
          ...formData,
          role: selectedRole
        });
        if (res.success) {
          await login(res.data.accessToken);
        }
      } else {
        const res = await api.post("/auth/login", {
          email: formData.email,
          password: formData.password,
          role: selectedRole
        });
        if (res.success) {
          await login(res.data.accessToken);
        }
      }
    } catch (err: any) {
      setError(err.message || "Authentication failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className={styles.page}>
      
      <div className={styles.leftPanel}>
        <div className={styles.brandOverlay}>
          <div className={styles.logo}>
            Divine<span>AI</span>
          </div>
          <div className={styles.heroText}>
            <span className={styles.eyebrow}>AI-Verified Execution</span>
            <h1 className={styles.tagline}>
              Where Tradition Meets <em>Intelligence.</em>
            </h1>
            <p className={styles.leftSub}>
              The sanctuary portal for verifying digital devotion. Manage pujas, analyze real-time video compliance, and generate certified completion proofs through proprietary ML models.
            </p>
          </div>
        </div>
      </div>

      <div className={styles.rightPanel}>
        <div className={styles.formContainer}>
          
          <div className={styles.tabs}>
            <button 
              className={`${styles.tab} ${!isSignUp ? styles.activeTab : ''}`}
              onClick={() => { setIsSignUp(false); setError(""); }}
            >
              Sign In
            </button>
            <button 
              className={`${styles.tab} ${isSignUp ? styles.activeTab : ''}`}
              onClick={() => { setIsSignUp(true); setError(""); }}
            >
              Create Account
            </button>
          </div>

          <h2 className={styles.formTitle}>
            {isSignUp ? "Select Your Path." : "Welcome Back."}
          </h2>
          <p className={styles.formSubtitle}>
            {isSignUp ? "Join the DivineAI ecosystem by selecting your designated role." : "Enter your credentials to access the internal portal."}
          </p>

          {error && <div style={{ color: 'var(--error)', background: 'var(--error-container)', padding: '0.75rem', borderRadius: 'var(--radius-sm)', fontSize: '0.8125rem', marginBottom: '1rem' }}>{error}</div>}

          <form className={styles.form} onSubmit={handleSubmit}>
            
            <div className={styles.inputGroup}>
              <label>DESIGNATED ROLE</label>
              <select 
                className={styles.roleDropdown}
                value={selectedRole}
                onChange={(e) => setSelectedRole(e.target.value as Role)}
                required
              >
                <option value="partner">Sanctuary Partner (Temple / Pandit)</option>
                <option value="admin">Platform Operator (Admin / Auditor)</option>
                <option value="customer">Devotee (End User)</option>
                <option value="vendor">Logistics Vendor (Fulfillment)</option>
              </select>
            </div>

            {isSignUp && (
              <div className={styles.inputGroup}>
                <label>FULL NAME</label>
                <input 
                  type="text" 
                  name="full_name"
                  placeholder="Pandit Rajesh Sharma" 
                  value={formData.full_name}
                  onChange={handleInputChange}
                  required 
                />
              </div>
            )}

            <div className={styles.inputGroup}>
              <label>EMAIL ADDRESS / PARTNER ID</label>
              <input 
                type="text" 
                name="email"
                placeholder="editorial@intellimanager.ai or TMPL001" 
                value={formData.email}
                onChange={handleInputChange}
                required 
              />
            </div>

            {isSignUp && (
              <>
                <div className={styles.inputGroup}>
                  <label>PHONE NUMBER</label>
                  <input 
                    type="tel" 
                    name="phone"
                    placeholder="+91 98765 43210" 
                    value={formData.phone}
                    onChange={handleInputChange}
                    required 
                  />
                </div>
                <div className={styles.inputGroup}>
                  <label>OFFICE/TEMPLE ADDRESS</label>
                  <input 
                    type="text" 
                    name="address"
                    placeholder="Varanasi, Uttar Pradesh" 
                    value={formData.address}
                    onChange={handleInputChange}
                    required 
                  />
                </div>
              </>
            )}

            <div className={styles.inputGroup}>
              <div className={styles.passwordHeader}>
                <label>PASSWORD</label>
                {!isSignUp && <Link href="/auth">Forgot password?</Link>}
              </div>
              <input 
                type="password" 
                name="password"
                placeholder="••••••••" 
                value={formData.password}
                onChange={handleInputChange}
                required 
              />
            </div>

            <button type="submit" disabled={isSubmitting} className={`btn btn-primary ${styles.submitBtn}`}>
               {isSubmitting ? "PROCESSING..." : (isSignUp ? "CREATE SECURE ACCOUNT" : `CONTINUE AS ${selectedRole.toUpperCase()}`)}
            </button>

            <div className={styles.divider}>
              <span>OR AUTHENTICATE VIA</span>
            </div>

            <button type="button" className={styles.googleBtn}>
              <img 
                src="https://www.google.com/favicon.ico" 
                alt="Google" 
                width="16" 
                height="16" 
                className={styles.googleIcon} 
                style={{ objectFit: "contain" }}
              />
              GOOGLE ACCOUNT
            </button>
          </form>

          <div className={styles.formFooter}>
            By {isSignUp ? 'creating an account' : 'entering'}, you agree to our <Link href="#">Botanical Registry</Link> and <Link href="#">Privacy Charter</Link>.<br/><br/>
            &copy; 2024 DIVINEAI. EDITORIAL ORGANICISM.
          </div>

        </div>
      </div>
      
    </div>
  );
}
