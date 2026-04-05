"use client";
import { useState, useEffect, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";
import styles from "./seva.module.css";

/* ─── Hardcoded Data ─── */
const REFERRAL_DATA = {
  code: "DIVINEAI-PRIYA2026",
  totalReferred: 1,
  qualified: 1,
  pending: 0,
  referrals: [
    {
      name: "Ananya Sharma",
      date: "2026-03-28",
      status: "qualified",
      firstPuja: "Satyanarayan Katha",
      avatar: "AS",
    },
  ],
};

const VERIFICATION_STEPS = [
  {
    id: "live_capture",
    name: "Live Photo Capture",
    icon: "photo_camera",
    passDetail: "EXIF timestamp matched, GPS within temple radius",
  },
  {
    id: "ai_food",
    name: "AI Food Verification",
    icon: "smart_toy",
    passDetail: "Detected: cooked rice, dal, vegetables — confidence 97.3%",
  },
  {
    id: "ai_context",
    name: "Scene Authenticity",
    icon: "image_search",
    passDetail: "Multiple people detected, outdoor feeding setup confirmed",
  },
  {
    id: "human_review",
    name: "Human Escalation",
    icon: "person_search",
    passDetail: "Not required — AI confidence exceeded 95% threshold",
  },
];

const REWARD_STATUS = {
  freePujaName: "Maha Ganapati Puja",
  freePujaValue: "₹1,100",
  expiresAt: "2026-05-05",
};

/* ─── Types ─── */
type DaanStatus = "not_started" | "uploading" | "analyzing" | "verified" | "rejected";
type AnalysisPhase = number; // 0-3 index into VERIFICATION_STEPS, 4 = done

/* ─── Component ─── */
export default function SevaRewardsPage() {
  const [showClaimModal, setShowClaimModal] = useState(false);
  const [claimed, setClaimed] = useState(false);
  const [copiedCode, setCopiedCode] = useState(false);
  const [activeVerificationStep, setActiveVerificationStep] = useState<string | null>(null);

  // Anna Daan upload state
  const [daanStatus, setDaanStatus] = useState<DaanStatus>("not_started");
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [uploadedFileName, setUploadedFileName] = useState<string>("");
  const [analysisPhase, setAnalysisPhase] = useState<AnalysisPhase>(0);
  const [analysisMessages, setAnalysisMessages] = useState<string[]>([]);
  const [verifiedSteps, setVerifiedSteps] = useState<{ status: string; time: string }[]>([]);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Animate progress ring
  const [progressAnimated, setProgressAnimated] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setProgressAnimated(true), 600);
    return () => clearTimeout(t);
  }, []);

  const handleCopyCode = () => {
    navigator.clipboard.writeText(REFERRAL_DATA.code);
    setCopiedCode(true);
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleClaim = () => {
    setClaimed(true);
    setShowClaimModal(false);
  };

  // ─── Upload handler ───
  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadedFileName(file.name);
    setDaanStatus("uploading");

    const reader = new FileReader();
    reader.onload = (ev) => {
      setUploadedImage(ev.target?.result as string);
      // After "upload" animation, start analysis
      setTimeout(() => {
        setDaanStatus("analyzing");
        setAnalysisPhase(0);
        setAnalysisMessages([]);
        setVerifiedSteps([]);
        runAnalysisPipeline();
      }, 1200);
    };
    reader.readAsDataURL(file);
  };

  // ─── Staged analysis simulation ───
  const runAnalysisPipeline = () => {
    const messages = [
      "Extracting EXIF metadata & GPS coordinates...",
      "Running AI food detection model (YOLOv8-food)...",
      "Analyzing scene context & people detection...",
      "Confidence threshold exceeded — skipping human review",
    ];
    const times = ["10:30:04", "10:30:11", "10:30:18", "—"];
    const statuses = ["passed", "passed", "passed", "skipped"];

    let phase = 0;
    const delays = [2200, 2800, 2400, 1500]; // ms per step

    const runStep = () => {
      if (phase >= 4) {
        setDaanStatus("verified");
        return;
      }

      setAnalysisPhase(phase);
      setAnalysisMessages((prev) => [...prev, messages[phase]]);

      setTimeout(() => {
        setVerifiedSteps((prev) => [...prev, { status: statuses[phase], time: times[phase] }]);
        phase++;
        setTimeout(runStep, 400); // small gap between steps
      }, delays[phase]);
    };

    runStep();
  };

  const isReferralDone = REFERRAL_DATA.qualified >= 1;
  const isDaanVerified = daanStatus === "verified";
  const bothComplete = isReferralDone && isDaanVerified;
  const progress = (isReferralDone ? 50 : 0) + (isDaanVerified ? 50 : 0);

  return (
    <div className={styles.root}>

      {/* ─── Hero Section ─── */}
      <div className={styles.hero}>
        <div className={styles.heroContent}>
          <div className={styles.heroBadge}>
            <span className="material-icons-outlined" style={{ fontSize: 16 }}>auto_awesome</span>
            SEVA REWARDS PROGRAM
          </div>
          <h1 className={styles.heroTitle}>
            Earn a Free Puja<br />Through Sacred Seva
          </h1>
          <p className={styles.heroDesc}>
            Complete one referral and one Anna Daan to unlock a complimentary puja performed by our verified pandits.
            Every act of seva creates a ripple of divine grace.
          </p>
        </div>

        {/* Progress Ring */}
        <div className={styles.heroRing}>
          <svg viewBox="0 0 160 160" className={styles.ringSvg}>
            <circle cx="80" cy="80" r="70" fill="none" stroke="rgba(93,64,55,0.1)" strokeWidth="10" />
            <motion.circle
              cx="80" cy="80" r="70"
              fill="none"
              stroke="url(#brownGrad)"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={440}
              strokeDashoffset={progressAnimated ? 440 - (440 * progress) / 100 : 440}
              transform="rotate(-90 80 80)"
              style={{ transition: "stroke-dashoffset 1.5s cubic-bezier(0.4, 0, 0.2, 1)" }}
            />
            <defs>
              <linearGradient id="brownGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stopColor="#5D4037" />
                <stop offset="100%" stopColor="#D4AF37" />
              </linearGradient>
            </defs>
          </svg>
          <div className={styles.ringCenter}>
            <span className={styles.ringPercent}>{progress}%</span>
            <span className={styles.ringLabel}>Complete</span>
          </div>
        </div>
      </div>

      {/* ─── Steps Overview ─── */}
      <div className={styles.stepsRow}>
        {/* Step 1: Referral */}
        <motion.div
          className={`${styles.stepCard} ${isReferralDone ? styles.stepComplete : ""}`}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
        >
          <div className={styles.stepHeader}>
            <div className={styles.stepIcon}>
              <span className="material-icons-outlined">group_add</span>
            </div>
            <div className={styles.stepStatus}>
              {isReferralDone ? (
                <><span className="material-icons-outlined" style={{ fontSize: 16, color: "#2E7D32" }}>check_circle</span> Completed</>
              ) : (
                <><span className="material-icons-outlined" style={{ fontSize: 16, color: "#795548" }}>pending</span> Pending</>
              )}
            </div>
          </div>
          <h3 className={styles.stepTitle}>Step 1 — Refer a Devotee</h3>
          <p className={styles.stepDesc}>
            Invite someone to DivineAI. Once they complete their first puja, your referral qualifies.
          </p>
          <div className={styles.stepProgress}>
            <div className={styles.stepProgressBar}>
              <motion.div
                className={styles.stepProgressFill}
                initial={{ width: 0 }}
                animate={{ width: isReferralDone ? "100%" : "0%" }}
                transition={{ delay: 0.8, duration: 1 }}
              />
            </div>
            <span className={styles.stepProgressText}>{REFERRAL_DATA.qualified}/1 Qualified</span>
          </div>
        </motion.div>

        {/* Connector */}
        <div className={styles.stepConnector}>
          <div className={styles.connectorLine} />
          <span className="material-icons-outlined" style={{ fontSize: 20, color: bothComplete ? "#2E7D32" : "#C8BCAE" }}>add</span>
          <div className={styles.connectorLine} />
        </div>

        {/* Step 2: Anna Daan */}
        <motion.div
          className={`${styles.stepCard} ${isDaanVerified ? styles.stepComplete : ""}`}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.35 }}
        >
          <div className={styles.stepHeader}>
            <div className={styles.stepIcon} style={{ background: "rgba(109,76,65,0.08)", color: "#6D4C41" }}>
              <span className="material-icons-outlined">restaurant</span>
            </div>
            <div className={styles.stepStatus}>
              {isDaanVerified ? (
                <><span className="material-icons-outlined" style={{ fontSize: 16, color: "#2E7D32" }}>verified</span> Verified</>
              ) : daanStatus === "analyzing" ? (
                <><span className="material-icons-outlined" style={{ fontSize: 16, color: "#795548" }}>sync</span> Analyzing...</>
              ) : (
                <><span className="material-icons-outlined" style={{ fontSize: 16, color: "#795548" }}>hourglass_top</span> Awaiting</>
              )}
            </div>
          </div>
          <h3 className={styles.stepTitle}>Step 2 — Anna Daan</h3>
          <p className={styles.stepDesc}>
            Feed the hungry in the name of the divine. Submit a photo for AI-powered verification.
          </p>
          <div className={styles.stepProgress}>
            <div className={styles.stepProgressBar}>
              <motion.div
                className={styles.stepProgressFill}
                style={{ background: "linear-gradient(90deg, #6D4C41, #5D4037)" }}
                initial={{ width: 0 }}
                animate={{
                  width: isDaanVerified
                    ? "100%"
                    : daanStatus === "analyzing"
                    ? `${((analysisPhase + 1) / 4) * 100}%`
                    : "0%",
                }}
                transition={{ duration: 0.6 }}
              />
            </div>
            <span className={styles.stepProgressText}>
              {isDaanVerified ? "Verified ✓" : daanStatus === "analyzing" ? `Step ${analysisPhase + 1}/4` : "Not Started"}
            </span>
          </div>
        </motion.div>

        {/* Connector */}
        <div className={styles.stepConnector}>
          <div className={styles.connectorLine} />
          <span className="material-icons-outlined" style={{ fontSize: 20, color: bothComplete ? "#2E7D32" : "#C8BCAE" }}>arrow_forward</span>
          <div className={styles.connectorLine} />
        </div>

        {/* Reward */}
        <motion.div
          className={`${styles.stepCard} ${styles.rewardCard} ${bothComplete ? styles.rewardUnlocked : ""}`}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
        >
          <div className={styles.stepHeader}>
            <div className={styles.stepIcon} style={{ background: bothComplete ? "rgba(212,175,55,0.15)" : "rgba(200,188,174,0.15)", color: bothComplete ? "#D4AF37" : "#C8BCAE" }}>
              <span className="material-icons-outlined">card_giftcard</span>
            </div>
            {bothComplete && !claimed && (
              <div className={styles.rewardLive}>
                <span className={styles.liveDot} />
                UNLOCKED
              </div>
            )}
            {claimed && (
              <div className={styles.stepStatus} style={{ color: "#2E7D32" }}>
                <span className="material-icons-outlined" style={{ fontSize: 16, color: "#2E7D32" }}>check_circle</span> Claimed
              </div>
            )}
          </div>
          <h3 className={styles.stepTitle}>Free Puja Reward</h3>
          <p className={styles.stepDesc}>
            {bothComplete
              ? `Your ${REWARD_STATUS.freePujaName} (worth ${REWARD_STATUS.freePujaValue}) is ready to claim!`
              : "Complete both sevas above to unlock your complimentary puja."
            }
          </p>
          {bothComplete && !claimed && (
            <motion.button
              className={styles.claimBtn}
              onClick={() => setShowClaimModal(true)}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <span className="material-icons-outlined">redeem</span>
              Claim Free Puja
            </motion.button>
          )}
          {claimed && (
            <div className={styles.claimedBadge}>
              <span className="material-icons-outlined" style={{ fontSize: 18 }}>celebration</span>
              Puja booked! Check your orders.
            </div>
          )}
        </motion.div>
      </div>

      {/* ─── Detailed Panels ─── */}
      <div className={styles.panelsGrid}>

        {/* PANEL 1: Referral Details */}
        <div className={styles.panel}>
          <div className={styles.panelHeader}>
            <h2 className={styles.panelTitle}>
              <span className="material-icons-outlined">share</span>
              Your Referral Link
            </h2>
          </div>
          <div className={styles.panelBody}>
            <div className={styles.referralCodeCard}>
              <div className={styles.refCodeLeft}>
                <p className={styles.refCodeLabel}>Your unique code</p>
                <p className={styles.refCode}>{REFERRAL_DATA.code}</p>
              </div>
              <button className={styles.copyBtn} onClick={handleCopyCode}>
                <span className="material-icons-outlined" style={{ fontSize: 18 }}>
                  {copiedCode ? "check" : "content_copy"}
                </span>
                {copiedCode ? "Copied!" : "Copy"}
              </button>
            </div>

            <div className={styles.shareRow}>
              <button className={styles.shareBtn} style={{ background: "#25D366", color: "white" }}>
                <span className="material-icons-outlined" style={{ fontSize: 18 }}>chat</span>
                WhatsApp
              </button>
              <button className={styles.shareBtn} style={{ background: "#1DA1F2", color: "white" }}>
                <span className="material-icons-outlined" style={{ fontSize: 18 }}>tag</span>
                Twitter
              </button>
              <button className={styles.shareBtn}>
                <span className="material-icons-outlined" style={{ fontSize: 18 }}>mail</span>
                Email
              </button>
            </div>

            <div className={styles.refHistoryTitle}>Referral History</div>
            {REFERRAL_DATA.referrals.map((ref, i) => (
              <div key={i} className={styles.refItem}>
                <div className={styles.refAvatar}>{ref.avatar}</div>
                <div className={styles.refInfo}>
                  <p className={styles.refName}>{ref.name}</p>
                  <p className={styles.refMeta}>
                    Joined {new Date(ref.date).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}
                    &nbsp;·&nbsp;First Puja: {ref.firstPuja}
                  </p>
                </div>
                <div className={`${styles.refBadge} ${ref.status === "qualified" ? styles.refBadgeGreen : styles.refBadgePending}`}>
                  {ref.status === "qualified" ? "Qualified" : "Pending"}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* PANEL 2: Anna Daan + Photo Verification */}
        <div className={styles.panel}>
          <div className={styles.panelHeader}>
            <h2 className={styles.panelTitle}>
              <span className="material-icons-outlined">restaurant</span>
              Anna Daan Verification
            </h2>
            <div className={`${styles.panelBadge} ${isDaanVerified ? styles.panelBadgeGreen : ""}`}>
              {isDaanVerified ? "✓ Verified" : daanStatus === "analyzing" ? "⟳ Analyzing" : "Upload Required"}
            </div>
          </div>
          <div className={styles.panelBody}>
            {/* Hidden file input */}
            <input
              type="file"
              ref={fileInputRef}
              accept="image/*"
              style={{ display: "none" }}
              onChange={handleFileSelect}
            />

            {/* ─── State: Not Started ─── */}
            {daanStatus === "not_started" && (
              <div className={styles.uploadZone} onClick={() => fileInputRef.current?.click()}>
                <div className={styles.uploadZoneIcon}>
                  <span className="material-icons-outlined" style={{ fontSize: 40 }}>add_a_photo</span>
                </div>
                <h4 className={styles.uploadZoneTitle}>Upload Anna Daan Photo</h4>
                <p className={styles.uploadZoneDesc}>
                  Take a photo of your food donation with location services enabled.
                  AI will verify the photo through our 4-stage pipeline.
                </p>
                <div className={styles.uploadZoneHint}>
                  <span className="material-icons-outlined" style={{ fontSize: 14 }}>info</span>
                  JPG, PNG up to 10MB · GPS metadata required
                </div>
              </div>
            )}

            {/* ─── State: Uploading ─── */}
            {daanStatus === "uploading" && (
              <div className={styles.uploadingState}>
                {uploadedImage && (
                  <div className={styles.uploadPreview}>
                    <img src={uploadedImage} alt="Uploaded" className={styles.uploadPreviewImg} />
                    <div className={styles.uploadPreviewOverlay}>
                      <div className={styles.uploadSpinner} />
                      <p>Uploading...</p>
                    </div>
                  </div>
                )}
                <p className={styles.uploadFileName}>{uploadedFileName}</p>
              </div>
            )}

            {/* ─── State: Analyzing (the star of the show) ─── */}
            {daanStatus === "analyzing" && (
              <div className={styles.analysisState}>
                {/* Preview with scanning overlay */}
                {uploadedImage && (
                  <div className={styles.analysisPreview}>
                    <img src={uploadedImage} alt="Analyzing" className={styles.analysisPreviewImg} />
                    <div className={styles.scanOverlay}>
                      <motion.div
                        className={styles.scanLine}
                        animate={{ y: [0, 200, 0] }}
                        transition={{ duration: 2.5, repeat: Infinity, ease: "easeInOut" }}
                      />
                    </div>
                    <div className={styles.analysisLabel}>
                      <span className={styles.analysisDot} />
                      AI ANALYSIS IN PROGRESS
                    </div>
                  </div>
                )}

                {/* Pipeline steps */}
                <div className={styles.analysisPipeline}>
                  {VERIFICATION_STEPS.map((step, i) => {
                    const isComplete = i < verifiedSteps.length;
                    const isActive = i === analysisPhase && !isComplete;
                    const isPending = i > analysisPhase;

                    return (
                      <motion.div
                        key={step.id}
                        className={`${styles.analysisStep} ${isComplete ? styles.analysisStepDone : isActive ? styles.analysisStepActive : styles.analysisStepPending}`}
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ delay: i * 0.1 }}
                      >
                        <div className={styles.analysisStepIcon}>
                          {isComplete ? (
                            <span className="material-icons-outlined" style={{ fontSize: 18, color: "#2E7D32" }}>check_circle</span>
                          ) : isActive ? (
                            <div className={styles.miniSpinner} />
                          ) : (
                            <span className="material-icons-outlined" style={{ fontSize: 18, color: "#D7CCC8" }}>{step.icon}</span>
                          )}
                        </div>
                        <div className={styles.analysisStepInfo}>
                          <p className={styles.analysisStepName}>{step.name}</p>
                          {isActive && (
                            <motion.p
                              className={styles.analysisStepMsg}
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                            >
                              {analysisMessages[i] || "Initializing..."}
                            </motion.p>
                          )}
                          {isComplete && (
                            <p className={styles.analysisStepMsg} style={{ color: "#2E7D32" }}>
                              {verifiedSteps[i]?.status === "skipped" ? "Skipped — not required" : "✓ Passed"}
                            </p>
                          )}
                        </div>
                        {isComplete && verifiedSteps[i] && (
                          <span className={styles.analysisStepTime}>{verifiedSteps[i].time}</span>
                        )}
                      </motion.div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* ─── State: Verified ─── */}
            {isDaanVerified && (
              <>
                {/* Submission summary */}
                <div className={styles.annaSummary}>
                  <div className={styles.annaSummaryItem}>
                    <span className="material-icons-outlined" style={{ fontSize: 18, color: "#5D4037" }}>location_on</span>
                    <div>
                      <p className={styles.annaSumLabel}>Location</p>
                      <p className={styles.annaSumValue}>Shri Siddhivinayak Temple, Mumbai</p>
                    </div>
                  </div>
                  <div className={styles.annaSummaryItem}>
                    <span className="material-icons-outlined" style={{ fontSize: 18, color: "#5D4037" }}>groups</span>
                    <div>
                      <p className={styles.annaSumLabel}>Meals Served</p>
                      <p className={styles.annaSumValue}>25 people</p>
                    </div>
                  </div>
                  <div className={styles.annaSummaryItem}>
                    <span className="material-icons-outlined" style={{ fontSize: 18, color: "#5D4037" }}>schedule</span>
                    <div>
                      <p className={styles.annaSumLabel}>Verified</p>
                      <p className={styles.annaSumValue}>Just now</p>
                    </div>
                  </div>
                </div>

                {/* Completed verification pipeline */}
                <div className={styles.verifyTitle}>
                  <span className="material-icons-outlined" style={{ fontSize: 18 }}>security</span>
                  4-Stage Trust Verification — Complete
                </div>
                <div className={styles.verifyPipeline}>
                  {VERIFICATION_STEPS.map((step, i) => (
                    <motion.div
                      key={step.id}
                      className={`${styles.verifyStep} ${verifiedSteps[i]?.status === "passed" ? styles.verifyPassed : styles.verifySkipped}`}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: 0.1 + i * 0.08 }}
                      onClick={() => setActiveVerificationStep(activeVerificationStep === step.id ? null : step.id)}
                    >
                      <div className={styles.verifyStepHeader}>
                        <div className={styles.verifyStepLeft}>
                          <div className={styles.verifyStepIcon}>
                            <span className="material-icons-outlined" style={{ fontSize: 18 }}>{step.icon}</span>
                          </div>
                          <div>
                            <p className={styles.verifyStepName}>{step.name}</p>
                            <p className={styles.verifyStepTime}>
                              {verifiedSteps[i]?.status === "skipped" ? "Skipped" : verifiedSteps[i]?.time || "—"}
                            </p>
                          </div>
                        </div>
                        <div className={styles.verifyStepBadge}>
                          {verifiedSteps[i]?.status === "passed" && <span className="material-icons-outlined" style={{ fontSize: 16, color: "#2E7D32" }}>check_circle</span>}
                          {verifiedSteps[i]?.status === "skipped" && <span className="material-icons-outlined" style={{ fontSize: 16, color: "#9E9E9E" }}>remove_circle_outline</span>}
                        </div>
                      </div>
                      <AnimatePresence>
                        {activeVerificationStep === step.id && (
                          <motion.div
                            className={styles.verifyStepDetail}
                            initial={{ height: 0, opacity: 0 }}
                            animate={{ height: "auto", opacity: 1 }}
                            exit={{ height: 0, opacity: 0 }}
                            transition={{ duration: 0.25 }}
                          >
                            <p>{step.passDetail}</p>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </motion.div>
                  ))}
                </div>

                {/* Photo result */}
                {uploadedImage && (
                  <div className={styles.photoResultCard}>
                    <div className={styles.photoResultLeft}>
                      <div className={styles.photoThumb} style={{ backgroundImage: `url(${uploadedImage})`, backgroundSize: "cover", backgroundPosition: "center" }}>
                        <div className={styles.photoVerifiedBadge}>
                          <span className="material-icons-outlined" style={{ fontSize: 14 }}>verified</span>
                        </div>
                      </div>
                    </div>
                    <div className={styles.photoResultRight}>
                      <p className={styles.photoResultTitle}>AI Analysis Complete</p>
                      <p className={styles.photoResultDetail}>
                        Food items detected with 97.3% confidence. GPS coordinates verified within 50m of Siddhivinayak Temple.
                        Timestamp matches submission window.
                      </p>
                      <div className={styles.photoResultBadge}>
                        <span className="material-icons-outlined" style={{ fontSize: 14 }}>verified</span>
                        Authenticity Confirmed
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {/* ─── How It Works Section ─── */}
      <div className={styles.howItWorks}>
        <h2 className={styles.howItWorksTitle}>How Seva Rewards Works</h2>
        <p className={styles.howItWorksDesc}>
          A simple, trust-verified path to earn divine blessings through selfless service.
        </p>
        <div className={styles.howGrid}>
          {[
            { icon: "group_add", title: "Refer a Friend", desc: "Share your unique code. When they book and complete their first puja, your referral counts." },
            { icon: "restaurant", title: "Perform Anna Daan", desc: "Feed the hungry and submit a photo. Our 4-stage AI pipeline verifies authenticity instantly." },
            { icon: "security", title: "Trust Verification", desc: "Live capture → AI food check → scene authenticity → human fallback. Fast, fair, fraud-proof." },
            { icon: "card_giftcard", title: "Claim Free Puja", desc: "Both sevas qualified? Claim your complimentary puja worth ₹1,100 — performed by verified pandits." },
          ].map((item, i) => (
            <motion.div key={i} className={styles.howCard} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 * i }}>
              <div className={styles.howCardNum}>{String(i + 1).padStart(2, "0")}</div>
              <div className={styles.howCardIcon}><span className="material-icons-outlined">{item.icon}</span></div>
              <h4 className={styles.howCardTitle}>{item.title}</h4>
              <p className={styles.howCardDesc}>{item.desc}</p>
            </motion.div>
          ))}
        </div>
      </div>

      {/* ─── Claim Modal ─── */}
      <AnimatePresence>
        {showClaimModal && (
          <motion.div className={styles.modalOverlay} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setShowClaimModal(false)}>
            <motion.div className={styles.modal} initial={{ opacity: 0, scale: 0.95, y: 20 }} animate={{ opacity: 1, scale: 1, y: 0 }} exit={{ opacity: 0, scale: 0.95, y: 20 }} transition={{ type: "spring", damping: 25, stiffness: 200 }} onClick={(e) => e.stopPropagation()}>
              <div className={styles.modalIcon}><span className="material-icons-outlined" style={{ fontSize: 40 }}>auto_awesome</span></div>
              <h2 className={styles.modalTitle}>Claim Your Free Puja</h2>
              <p className={styles.modalDesc}>
                You have earned a complimentary <strong>{REWARD_STATUS.freePujaName}</strong> worth <strong>{REWARD_STATUS.freePujaValue}</strong> through your seva.
              </p>
              <div className={styles.modalDetails}>
                <div className={styles.modalDetailRow}><span>Puja</span><strong>{REWARD_STATUS.freePujaName}</strong></div>
                <div className={styles.modalDetailRow}><span>Value</span><strong>{REWARD_STATUS.freePujaValue}</strong></div>
                <div className={styles.modalDetailRow}><span>Expires</span><strong>{new Date(REWARD_STATUS.expiresAt).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</strong></div>
                <div className={styles.modalDetailRow}><span>Referral</span><strong style={{ color: "#2E7D32" }}>✓ Qualified</strong></div>
                <div className={styles.modalDetailRow}><span>Anna Daan</span><strong style={{ color: "#2E7D32" }}>✓ Verified</strong></div>
              </div>
              <div className={styles.modalActions}>
                <button className={styles.modalCancel} onClick={() => setShowClaimModal(false)}>Maybe Later</button>
                <button className={styles.modalConfirm} onClick={handleClaim}>
                  <span className="material-icons-outlined" style={{ fontSize: 18 }}>check_circle</span>
                  Confirm &amp; Book
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
