"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import Image from "next/image";
import styles from "./landing.module.css";
import SplashVideo from "./components/SplashVideo";

export default function LandingPage() {
  const [showIntro, setShowIntro] = useState(false);
  const [isReady, setIsReady] = useState(false);
  const [navScrolled, setNavScrolled] = useState(false);
  const [visibleSections, setVisibleSections] = useState<Set<string>>(new Set());
  const revealRefs = useRef<HTMLElement[]>([]);

  useEffect(() => {
    const hasVisited = localStorage.getItem("divineai-visited");
    if (!hasVisited) setShowIntro(true);
    setIsReady(true);
  }, []);

  // Scroll-aware navbar
  useEffect(() => {
    const handleScroll = () => {
      setNavScrolled(window.scrollY > 80);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Scroll reveal observer
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add(styles.revealVisible);
          }
        });
      },
      { threshold: 0.12, rootMargin: "0px 0px -60px 0px" }
    );
    revealRefs.current.forEach((el) => el && observer.observe(el));
    return () => observer.disconnect();
  }, [isReady, showIntro]);

  const addRevealRef = useCallback((el: HTMLElement | null) => {
    if (el && !revealRefs.current.includes(el)) {
      revealRefs.current.push(el);
    }
  }, []);

  const handleSplashComplete = () => {
    setShowIntro(false);
    localStorage.setItem("divineai-visited", "true");
  };

  if (!isReady) return null;

  return (
    <>
      {showIntro && <SplashVideo onComplete={handleSplashComplete} />}

      <div className={`${styles.page} ${!showIntro ? styles.fadeIn : styles.hidden}`}>

        {/* ═══ Navbar ═══ */}
        <nav className={`${styles.navbar} ${navScrolled ? styles.navScrolled : ""}`}>
          <div className={styles.navLeft}>
            <div className={styles.logo}>DivineLedger</div>
          </div>
          <div className={styles.navCenter}>
            <Link href="#process" className={styles.navLink}>Process</Link>
            <Link href="#features" className={styles.navLink}>Features</Link>
            <Link href="#community" className={styles.navLink}>Community</Link>
          </div>
          <div className={styles.navRight}>
            <Link href="/auth" className={styles.getStartedBtn}>
              Get Started
            </Link>
          </div>
        </nav>

        {/* ═══ Hero ═══ */}
        <section className={styles.hero}>
          <div className={styles.heroBg}>
            <Image
              src="/Gemini_Generated_Image_v03tw4v03tw4v03t.png"
              alt="Sacred temple interior with diya lamp"
              fill
              priority
              className={styles.heroBgImg}
              style={{ objectFit: 'cover', objectPosition: 'center' }}
            />
            <div className={styles.heroOverlay} />
          </div>
          <div className={styles.heroContent}>
            <div className={styles.heroLabel}>
              AI-Powered Ritual Fulfillment Infrastructure
            </div>
            <h1 className={styles.heroTitle}>
              Every Prayer,<br />
              Verified.
            </h1>
            <p className={styles.heroSubtitle}>
              Transforming ancient traditions through modern precision. Our 
              ledger ensures every drop of oil, every chant, and every offering 
              reaches its divine destination with cryptographical proof.
            </p>
            <Link href="#features" className={styles.heroBtn}>
              See How It Works
            </Link>
          </div>
          <div className={styles.scrollIndicator}>
            <div className={styles.scrollLine} />
          </div>
        </section>

        {/* ═══ Stats Bar ═══ */}
        <div className={styles.statsBar}>
          <div className={styles.statItem}>
            <div className={styles.statValue}>10,000+ Pujas</div>
            <div className={styles.statLabel}>Monthly</div>
          </div>
          <div className={styles.statItem}>
            <div className={styles.statValue}>Zero Verification</div>
            <div className={styles.statLabel}>Until Now</div>
          </div>
          <div className={styles.statItem}>
            <div className={styles.statValue}>Until Now</div>
            <div className={styles.statLabel}>Changed Forever</div>
          </div>
        </div>

        {/* ═══ Ritual, Reimagined ═══ */}
        <section className={styles.ritualSectionWrapper} id="process">
          <div className={styles.ritualSection}>
            <h2 className={styles.sectionTitle}>
              Ritual, Reimagined.
            </h2>

            <div className={styles.processGrid}>
              <div className={styles.processCard}>
                <div className={styles.processNumber}>01</div>
                <h3 className={styles.processTitle}>Initiate</h3>
                <p className={styles.processDesc}>
                  DivineLedger maps the specific requirements of your chosen ritual, 
                  assigning a unique hash to every offering before the lamp is lit.
                </p>
              </div>
              <div className={styles.processCard}>
                <div className={styles.processNumber}>02</div>
                <h3 className={styles.processTitle}>Verify</h3>
                <p className={styles.processDesc}>
                  Our multimodal AI observes the ceremony in real-time, matching mudras, 
                  mantras, and materials against canonical standards.
                </p>
              </div>
              <div className={styles.processCard}>
                <div className={styles.processNumber}>03</div>
                <h3 className={styles.processTitle}>Enshrine</h3>
                <p className={styles.processDesc}>
                  Once fulfilled, an immutable certificate of completion is generated 
                  on the ledger, providing video proof and quality analytics.
                </p>
              </div>
            </div>
          </div>
        </section>

        {/* ═══ Bento Feature Grid ═══ */}
        <section className={styles.bentoSectionWrapper} id="features">
          <div className={styles.bentoSection}>
            <div className={styles.bentoGrid}>
              {/* Large Card */}
              <div className={`${styles.bentoCard} ${styles.bentoLarge}`}>
                <div className={styles.bentoLabel}>Method</div>
                <h3 className={styles.bentoTitle}>Ritual Authenticity Detection</h3>
                <p className={styles.bentoDesc}>
                  Our neural network is trained on centuries of Vedic scripture to identify 
                  micro-deviations in ritual performance, ensuring absolute canonical compliance.
                </p>
                <div className={styles.bentoSubGrid}>
                  <div className={styles.bentoSubCard}>
                    <div className={styles.bentoSubLabel}>Feature</div>
                    <div className={styles.bentoSubTitle}>Fraud Prevention Engine</div>
                    <div className={styles.bentoSubDesc}>
                      Automated flagging of recycled footage, AI-generated voices, 
                      and material substitution.
                    </div>
                  </div>
                  <div className={styles.bentoSubCard}>
                    <div className={styles.bentoSubLabel}>Intelligence</div>
                    <div className={styles.bentoSubTitle}>Multilingual Partner AI</div>
                    <div className={styles.bentoSubDesc}>
                      Real-time Sanskrit to modern dialect translation for temple 
                      staff and devotees.
                    </div>
                  </div>
                </div>
              </div>

              {/* Small Card — Top Right */}
              <div className={`${styles.bentoCard} ${styles.bentoSmall}`}>
                <div className={styles.bentoLabel}>Metrics</div>
                <h3 className={styles.bentoSmallTitle}>Real-Time Quality Scoring</h3>
                <p className={styles.bentoSmallDesc}>
                  A numeric score based on punctuality, pronunciation, and material grade.
                </p>
                <div className={styles.bentoMetric}>98.4%</div>
                <div className={styles.bentoMetricLabel}>Verified in real-time</div>
              </div>

              {/* Small Card — Bottom Right */}
              <div className={`${styles.bentoCard} ${styles.bentoSmall}`}>
                <div className={styles.bentoLabel}>Dev</div>
                <h3 className={styles.bentoSmallTitle}>Red Ledger Protocol v.1</h3>
                <p className={styles.bentoSmallDesc}>
                  Blueprints for a more open future for online ritual services.
                </p>
                <div className={styles.bentoChart}>
                  {[35, 50, 40, 65, 55, 80, 70, 45, 60, 75, 85, 65].map((h, i) => (
                    <div key={i} className={styles.chartBar} style={{ height: `${h}%` }} />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* ═══ Metrics Row ═══ */}
        <section className={styles.metricsSection}>
          <div className={`${styles.metricsGrid} ${styles.reveal}`} ref={addRevealRef}>
            <div className={styles.metricItem}>
              <div className={styles.metricValue}>1,000,000+</div>
              <div className={styles.metricLabel}>Rituals Verified</div>
            </div>
            <div className={styles.metricItem}>
              <div className={styles.metricValue}>98.4%</div>
              <div className={styles.metricLabel}>Authenticity Match</div>
            </div>
            <div className={styles.metricItem}>
              <div className={styles.metricValue}>12</div>
              <div className={styles.metricLabel}>Centuries of Data</div>
            </div>
          </div>
        </section>

        {/* ═══ Partners Section ═══ */}
        <section className={styles.partnersSection} id="community">
          <div className={styles.partnersGrid}>

            {/* Temple Partners */}
            <div className={`${styles.reveal}`} ref={addRevealRef}>
              <div className={styles.partnerColumnHeader}>
                <div className={styles.partnerDash} />
                <h3 className={styles.partnerColumnTitle}>Temple Partners</h3>
              </div>
              <div className={styles.partnerCard}>
                <div className={styles.partnerItem}>
                  <div className={styles.partnerBullet} />
                  <div>
                    <div className={styles.partnerItemTitle}>Standardize Excellence</div>
                    <div className={styles.partnerItemDesc}>
                      Ensure every Pandit under your roof adheres to the sacred 
                      guidelines of your institution.
                    </div>
                    <span className={styles.partnerItemLink}>Learn more</span>
                  </div>
                </div>
                <div className={styles.partnerItem}>
                  <div className={styles.partnerBullet} />
                  <div>
                    <div className={styles.partnerItemTitle}>Trust Ledger</div>
                    <div className={styles.partnerItemDesc}>
                      Provide overseas devotees with undeniable proof of their 
                      remote offerings.
                    </div>
                    <span className={styles.partnerItemLink}>View docs</span>
                  </div>
                </div>
                <div className={styles.partnerItem}>
                  <div className={styles.partnerBullet} />
                  <div>
                    <div className={styles.partnerItemTitle}>Operational Clarity</div>
                    <div className={styles.partnerItemDesc}>
                      Manage inventory of materials and scheduling through an 
                      AI-led interface.
                    </div>
                    <span className={styles.partnerItemLink}>Explore</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Platforms & Operators */}
            <div className={`${styles.reveal} ${styles.revealDelay1}`} ref={addRevealRef}>
              <div className={styles.partnerColumnHeader}>
                <div className={styles.partnerDash} />
                <h3 className={styles.partnerColumnTitle}>Platforms &amp; Operators</h3>
              </div>
              <div className={styles.partnerCard}>
                <div className={styles.partnerItem}>
                  <div className={styles.partnerBullet} />
                  <div>
                    <div className={styles.partnerItemTitle}>Fulfillment at Scale</div>
                    <div className={styles.partnerItemDesc}>
                      Plug our API into your booking platform to verify thousands 
                      of rituals without manual oversight.
                    </div>
                    <span className={styles.partnerItemLink}>Integrate now</span>
                  </div>
                </div>
                <div className={styles.partnerItem}>
                  <div className={styles.partnerBullet} />
                  <div>
                    <div className={styles.partnerItemTitle}>Reduced Disputes</div>
                    <div className={styles.partnerItemDesc}>
                      Lower chargebacks and complaints with time-stamped visual 
                      evidence of ritual completion.
                    </div>
                    <span className={styles.partnerItemLink}>See results</span>
                  </div>
                </div>
                <div className={styles.partnerItem}>
                  <div className={styles.partnerBullet} />
                  <div>
                    <div className={styles.partnerItemTitle}>Insight Dashboard</div>
                    <div className={styles.partnerItemDesc}>
                      Analyze devotee sentiment and quality trends across different 
                      geographical locations.
                    </div>
                    <span className={styles.partnerItemLink}>View demo</span>
                  </div>
                </div>
              </div>
            </div>

          </div>
        </section>

        {/* ═══ Final CTA ═══ */}
        <section className={styles.ctaSection}>
          <div className={`${styles.ctaContent} ${styles.reveal}`} ref={addRevealRef}>
            <h2 className={styles.ctaTitle}>
              The gods deserve better<br />
              infrastructure.
            </h2>
            <div className={styles.ctaActions}>
              <Link href="/auth" className={styles.ctaBtnOutline}>
                Get in Touch
              </Link>
              <Link href="#features" className={styles.ctaBtnFilled}>
                Documentation
              </Link>
            </div>
          </div>
        </section>

        {/* ═══ Footer ═══ */}
        <footer className={styles.footer}>
          <div className={styles.footerContent}>
            <div className={styles.footerBrand}>DivineLedger</div>
            <div className={styles.footerLinks}>
              <Link href="#">Archives</Link>
              <Link href="#">Guidelines</Link>
              <Link href="#">Privacy</Link>
              <Link href="#">Terms</Link>
            </div>
            <div className={styles.footerCopyright}>
              Cryptology Secures Divinity, 2024
            </div>
          </div>
        </footer>

      </div>
    </>
  );
}
