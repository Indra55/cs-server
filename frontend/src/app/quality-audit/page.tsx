"use client";
import styles from "./audit.module.css";
import Image from "next/image";

export default function QualityAuditPage() {
  return (
    <div className={styles.page}>
      
      <div className={styles.headerArea}>
        <div>
          <div className={styles.auditMeta}>
            <span className={styles.auditId}>AUDIT ID: 88291-QA</span>
            <span className={styles.auditDate}>Session Recorded: Oct 24, 11:42 AM</span>
          </div>
          <h1 className={styles.title}>Post-Recording<br/>Verification Analysis</h1>
        </div>
        <div className={styles.headerActions}>
          <button className={styles.ghostBtn}>Download PDF Report</button>
          <button className={styles.primaryBtn}>Approve Ritual</button>
        </div>
      </div>

      <div className={styles.topGrid}>
        
        {/* Quality Score Donut */}
        <div className={styles.scoreCard}>
          <div className={styles.cardHeader}>QUALITY SCORE</div>
          <div className={styles.donutArea}>
             <div className={styles.donutRing}>
                <svg viewBox="0 0 36 36" className={styles.circularChart}>
                  <path className={styles.circleBg}
                    d="M18 2.0845
                      a 15.9155 15.9155 0 0 1 0 31.831
                      a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  <path className={styles.circleActive}
                    strokeDasharray="91, 100"
                    d="M18 2.0845
                      a 15.9155 15.9155 0 0 1 0 31.831
                      a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                </svg>
                <div className={styles.donutInner}>
                  <div className={styles.scoreNumber}>91</div>
                  <div className={styles.scoreText}>OPTIMAL</div>
                </div>
             </div>
          </div>
          <div className={styles.scoreBreakdown}>
             <div>
                <h4>88%</h4>
                <span>AUTHENTICITY</span>
             </div>
             <div>
                <h4>94%</h4>
                <span>COMPLIANCE</span>
             </div>
          </div>
        </div>

        {/* System Breakdown */}
        <div className={styles.systemCard}>
           <div className={styles.systemHeader}>
              <div className={styles.cardHeader}>System Verification Breakdown</div>
              <div className={styles.dots}><span className={styles.dotActive}></span><span className={styles.dot}></span></div>
           </div>
           
           <div className={styles.systemList}>
              <div className={styles.systemItem}>
                 <div className={styles.itemIcon}><span className="material-icons-outlined">auto_awesome</span></div>
                 <div className={styles.itemContent}>
                    <h4>Ritual Authenticity</h4>
                    <p>Alignment with 14 canonical mudras and mantras.</p>
                 </div>
                 <div className={styles.itemStatus}>
                    <span className={styles.badgePass}>PASSED</span>
                    <span className={styles.statusSub}>98.2% Confidence</span>
                 </div>
              </div>

              <div className={styles.systemItem}>
                 <div className={styles.itemIcon}><span className="material-icons-outlined">shield</span></div>
                 <div className={styles.itemContent}>
                    <h4>Fraud Prevention</h4>
                    <p>Liveness check and metadata deep-fake analysis.</p>
                 </div>
                 <div className={styles.itemStatus}>
                    <span className={styles.badgePass}>PASSED</span>
                    <span className={styles.statusSub}>Non-synthetic source</span>
                 </div>
              </div>

              <div className={styles.systemItemAlert}>
                 <div className={styles.itemIconAlert}><span className="material-icons-outlined">warning</span></div>
                 <div className={styles.itemContent}>
                    <h4>Atmospheric Integrity</h4>
                    <p>Evaluation of sanctuary lighting and silence levels.</p>
                 </div>
                 <div className={styles.itemStatus}>
                    <span className={styles.badgeCaution}>CAUTION</span>
                    <span className={styles.statusSub}>Light noise detected</span>
                 </div>
              </div>
           </div>
        </div>

      </div>

      <div className={styles.staggeredSection}>
         <div className={styles.sectionHeader}>
            <h2>Staggered Artifact Analysis</h2>
            <p>AI-generated pose estimation and scene spatial mapping</p>
         </div>

         <div className={styles.staggeredCardsContainer}>
            <div className={`${styles.layerCard} ${styles.layer1}`}>
               <div className={styles.layerVisual1}></div>
               <div className={styles.layerContent}>
                 <span className={styles.layerTag}>LAYER 01</span>
                 <h3>Pose Estimation</h3>
                 <p>Joint precision tracking for somatic ritual accuracy.</p>
               </div>
            </div>
            
            <div className={`${styles.layerCard} ${styles.layer2}`}>
               <div className={styles.layerVisual2}></div>
               <div className={styles.layerContent}>
                 <span className={styles.layerTag}>LAYER 02</span>
                 <h3>Scene Mapping</h3>
                 <p>Semantic segmentation of sacred vessels and items.</p>
               </div>
            </div>

            <div className={`${styles.layerCard} ${styles.layer3}`}>
               <div className={styles.layerVisual3}>
                  <span className="material-icons-outlined">graphic_eq</span>
               </div>
               <div className={styles.layerContent}>
                 <span className={styles.layerTag}>LAYER 03</span>
                 <h3>Temporal Rhythm</h3>
                 <p>Acoustic fingerprinting of mantra vibrations and silence.</p>
               </div>
            </div>
         </div>
      </div>

      <div className={styles.riskSection}>
         <div className={styles.riskHeader}>
            <div>
              <h2>Quality Risk Identification</h2>
              <p>Automated feedback on potential session anomalies</p>
            </div>
            <button className={styles.ghostLinkBtn}>
               REQUEST HUMAN REVIEW <span className="material-icons-outlined">arrow_forward</span>
            </button>
         </div>

         <div className={styles.riskGrid}>
            
            <div className={styles.riskCard}>
               <div className={styles.riskImageWrap}>
                 <span className={styles.flagBadge}>FLAGGED</span>
                 {/* Placeholder for human portrait */}
                 <div className={styles.placeholderPortrait1}></div>
               </div>
               <div className={styles.riskMeta}>TIMESTAMP 04:12</div>
               <h4>Occlusion Detected</h4>
               <p>"Secondary hand movement obscured by ritual smoke volume."</p>
            </div>

            <div className={styles.riskCard}>
               <div className={styles.riskImageWrap}>
                 <span className={styles.flagBadge}>SOLVED</span>
                 <div className={styles.placeholderPortrait2}></div>
               </div>
               <div className={styles.riskMeta}>TIMESTAMP 12:45</div>
               <h4>Mudra Shift</h4>
               <p>"Automatic correction recognized as regional variant 'A-02'."</p>
            </div>

            <div className={styles.riskCard}>
               <div className={styles.riskImageWrap}>
                 <span className={styles.flagBadge}>FLAGGED</span>
                 <div className={styles.placeholderPortrait3}></div>
               </div>
               <div className={styles.riskMeta}>TIMESTAMP 18:22</div>
               <h4>Acoustic Variance</h4>
               <p>"Sudden high-frequency noise from exterior environment."</p>
            </div>

            <div className={styles.riskCard}>
               <div className={styles.riskImageWrap}>
                 <span className={styles.infoBadge}>INFO</span>
                 <div className={styles.placeholderPortrait4}></div>
               </div>
               <div className={styles.riskMeta}>TIMESTAMP 22:10</div>
               <h4>Scene Transition</h4>
               <p>"Closing sequence initiated. Lighting levels within optimal range."</p>
            </div>

         </div>
      </div>

    </div>
  );
}
