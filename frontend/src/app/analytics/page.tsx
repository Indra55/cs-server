"use client";
import styles from "./analytics.module.css";
import Link from "next/link";

export default function AnalyticsPage() {
  return (
    <div className={styles.page}>
      
      <div className={styles.headerArea}>
        <div>
           <h1 className={styles.title}>Performance Analytics &<br/>Resource</h1>
           <p className={styles.subtitle}>
             Sanctuary tracking and AI-driven quality risk<br/>
             predictors for network.
           </p>
        </div>
        <div className={styles.headerActions}>
           <button className={styles.ghostBtn}>Export Data</button>
           <button className={styles.primaryBtn}>Run Forecast</button>
        </div>
      </div>

      <div className={styles.mainGrid}>
         
         <div className={styles.leftCol}>
            
            <div className={styles.chartCard}>
               <div className={styles.chartHeader}>
                  <h2>Real-time AI Analytics</h2>
                  <div className={styles.timeToggle}>
                     <button className={styles.activeTime}>Real-time</button>
                     <button>7D</button>
                     <button>30D</button>
                  </div>
               </div>

               {/* Mock Chart Area */}
               <div className={styles.chartVisual}>
                  <div className={styles.barWrap} style={{ height: '50%' }}>
                     <div className={styles.bar}></div>
                  </div>
                  <div className={styles.barWrap} style={{ height: '30%' }}>
                     <div className={styles.bar}></div>
                  </div>
                  <div className={styles.barWrap} style={{ height: '80%' }}>
                     <div className={`${styles.bar} ${styles.barHighlight}`}></div>
                  </div>
                  <div className={styles.barWrap} style={{ height: '40%' }}>
                     <div className={styles.bar}></div>
                  </div>
                  <div className={styles.barWrap} style={{ height: '60%' }}>
                     <div className={styles.bar}></div>
                  </div>
               </div>

               <div className={styles.chartMetrics}>
                  <div>
                     <span className={styles.metricLabel}>CONFIDENCE INTERVAL</span>
                     <div className={styles.metricValGroup}>
                       <span className={styles.metricValBig}>94.8%</span>
                     </div>
                     <span className={styles.metricFoot}><span className="material-icons-outlined">check_circle</span> Optimized Model</span>
                  </div>
                  <div>
                     <span className={styles.metricLabel}>BOTTLENECK RISK</span>
                     <div className={styles.metricValGroup}>
                       <span className={styles.metricValText}>Low</span>
                     </div>
                     <div className={styles.riskBar}><div className={styles.riskFill}></div></div>
                  </div>
               </div>
            </div>

            <div className={styles.matrixCard}>
               <div className={styles.matrixHeader}>
                  <h2>Partner Matrix</h2>
                  <span className={styles.fullDir}>FULL DIRECTORY</span>
               </div>
               <div className={styles.matrixList}>
                  <div className={styles.matrixItem}>
                     <div className={styles.matrixIcon}><span className="material-icons-outlined">spa</span></div>
                     <div className={styles.matrixInfo}>
                        <h4>Temple Sanctum #0822</h4>
                        <span>VARANASI HUB</span>
                     </div>
                     <div className={styles.matrixScore}>
                        <span className={styles.scoreLabel}>Efficiency</span>
                        <div className={styles.scoreBars}><div className={styles.fill}></div><div className={styles.fill}></div><div className={styles.fill}></div><div className={styles.fill}></div></div>
                     </div>
                     <div className={styles.matrixVal}>9.2<br/><span>SCORE</span></div>
                  </div>
                  <div className={styles.matrixItem}>
                     <div className={styles.matrixIcon}><span className="material-icons-outlined">spa</span></div>
                     <div className={styles.matrixInfo}>
                        <h4>Riverside Portal #1104</h4>
                        <span>RISHIKESH HUB</span>
                     </div>
                     <div className={styles.matrixScore}>
                        <span className={styles.scoreLabel}>Efficiency</span>
                        <div className={styles.scoreBars}><div className={styles.fill}></div><div className={styles.fill}></div><div className={styles.empty}></div><div className={styles.empty}></div></div>
                     </div>
                     <div className={styles.matrixValAlert}>6.8<br/><span>ALERT</span></div>
                  </div>
               </div>
            </div>

         </div>

         <div className={styles.rightCol}>
            
            <div className={styles.smartCard}>
               <div className={styles.smartHeader}>
                  <h2>Smart Recommendations</h2>
                  <span className="material-icons-outlined">auto_awesome</span>
               </div>

               <div className={styles.recItemLight}>
                  <div className={styles.recTopRow}>
                     <span className={styles.badgeHighConf}>HIGH CONFIDENCE</span>
                     <span className="material-icons-outlined">bolt</span>
                  </div>
                  <p>Reassign Batch #4022 to the Varanasi Central hub to reduce expected delay by 18%.</p>
                  <button className={styles.textLink}>Apply Optimization</button>
               </div>

               <div className={styles.recItemAlert}>
                  <div className={styles.recTopRow}>
                     <span className={styles.badgeAlert}><span className="material-icons-outlined">warning</span> QUALITY RISK ALERT</span>
                  </div>
                  <p>Unusual variance detected in Partner 0822 completion times. Potential staff shortage.</p>
                  <button className={styles.textLink}>Investigate Partner</button>
               </div>

               <div className={styles.smartFooter}>
                  <div className={styles.estRev}>
                     <span>Estimated Daily Revenue</span>
                     <span>₹4.2L</span>
                  </div>
                  <div className={styles.revBar}><div className={styles.revFill}></div></div>
               </div>
            </div>

            <div className={styles.velocityCard}>
               <div className={styles.velHeader}>
                  <div>
                    <h2>Revenue Velocity</h2>
                    <p>Predicted Month-End Performance</p>
                  </div>
                  <div className={styles.velIcon}><span className="material-icons-outlined">account_balance_wallet</span></div>
               </div>
               
               <div className={styles.velNumbers}>
                  <h3>₹84.22L</h3>
                  <div>
                     <span className={styles.velGreen}>+14.5%</span>
                     <span className={styles.velTarget}>Target: ₹90L</span>
                  </div>
               </div>

               <div className={styles.velFooter}>
                  <div className={styles.velTags}><span>FULFILLMENT HEALTH</span><span>EXCELLENT</span></div>
                  <div className={styles.healthBar}>
                     <div className={styles.hFill1}></div>
                     <div className={styles.hFill2}></div>
                     <div className={styles.hFill3}></div>
                  </div>
               </div>
            </div>

         </div>

      </div>

      <div className={styles.modelsSection}>
         <h2 className={styles.sectionTitle}>Active Predictive Models</h2>
         <div className={styles.modelsGrid}>
            
            <div className={styles.modelCard}>
               <div className={styles.modelTop}>
                  <div className={styles.modelIcon}><span className="material-icons-outlined">timeline</span></div>
                  <span className={styles.tagTraining}>TRAINING ACTIVE</span>
               </div>
               <h3>Completion Estimation V4</h3>
               <p>LSTM-based model predicting complex ritual completion times across diverse geographical hubs.</p>
               <div className={styles.modelMeta}>98.2% Accuracy &bull; Updated 2h ago</div>
            </div>

            <div className={styles.modelCard}>
               <div className={styles.modelTop}>
                  <div className={styles.modelIcon}><span className="material-icons-outlined">verified_user</span></div>
                  <span className={styles.tagOptimized}>OPTIMIZED</span>
               </div>
               <h3>Quality Risk Classifier</h3>
               <p>NLP engine analyzing feedback patterns to predict potential fulfillment quality drops before incidence.</p>
               <div className={styles.modelMeta}>94.1% Recall &bull; Updated 6h ago</div>
            </div>

            <div className={styles.modelCard}>
               <div className={styles.modelTop}>
                  <div className={styles.modelIcon}><span className="material-icons-outlined">psychology</span></div>
                  <span className={styles.tagExperimental}>EXPERIMENTAL</span>
               </div>
               <h3>Partner Propensity Scorer</h3>
               <p>Evaluating future scalability potential of partners based on infrastructure growth and consistent delivery.</p>
               <div className={styles.modelMeta}>82.5% Confidence &bull; New Release</div>
            </div>

         </div>
      </div>

    </div>
  );
}
