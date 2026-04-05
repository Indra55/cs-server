"use client";
import React, { useState, useEffect } from "react";
import styles from "./execution.module.css";
import Sidebar from "../components/Sidebar";

export default function ExecutionPage() {
  const [latency, setLatency] = useState(18);

  useEffect(() => {
    const interval = setInterval(() => {
      setLatency(Math.floor(Math.random() * 5) + 16);
    }, 2000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className={styles.container}>
      <Sidebar />
      <main className={styles.main}>
        <div className={styles.header}>
          <div>
            <div className={styles.liveTagHeader}>LIVE RITUAL • ID #8829-X</div>
            <h1 className={styles.title}>Verification Altar</h1>
            <p className={styles.subtitle}>
              Execute the morning ritual with real-time AI computer vision. Align items within the highlighted zones for verification.
            </p>
          </div>
          <div className={styles.statusBadge}>
            <span className={styles.dot}></span> LIVE FEED
          </div>
        </div>

        <div className={styles.grid}>
          {/* Main Visuals Column */}
          <div className={styles.mainCol}>
            
            <div className={styles.videoPlayer}>
              <div className={styles.videoPlaceholder}>
                <div className={styles.mockVideoImage}></div>
              </div>
              
              {/* AR Overlay Mock */}
              <div className={styles.arOverlay}>
                <div className={styles.mudraZone}>
                  <div className={styles.mudraLabel}>MUDRA ZONE</div>
                </div>
              </div>

              {/* Video Controls Overlay */}
              <div className={styles.videoControls}>
                <div className={styles.controlBtn}>
                  <span className="material-icons-outlined">videocam_off</span>
                  <span>MUTE CAM</span>
                </div>
                <div className={styles.recordBtn}>
                  <div className={styles.redDot}></div>
                </div>
                <div className={styles.controlBtn}>
                  <span className="material-icons-outlined">layers</span>
                  <span>OVERLAY</span>
                </div>
              </div>
            </div>

            <div className={styles.detectionLogSection}>
              <div className={styles.logHeader}>
                <h3 className={styles.logTitle}>AI Detection Log</h3>
                <div className={styles.processingLive}>
                   <span className={styles.dot}></span> PROCESSING LIVE
                </div>
              </div>

              <div className={styles.logWrap}>
                <div className={styles.logItem}>
                  <div className={styles.logIcon}><span className="material-icons-outlined">check_circle</span></div>
                  <div className={styles.logContent}>
                    <h4>Mantra Recognition</h4>
                    <p>Ganesha Suktam - Verse 1 detected</p>
                  </div>
                  <div className={styles.confBadge}>98.4% CONF</div>
                </div>
                <div className={styles.logItem}>
                  <div className={styles.logIcon}><span className="material-icons-outlined">check_circle</span></div>
                  <div className={styles.logContent}>
                    <h4>Item Matching</h4>
                    <p>Copper Kalash verified in ritual space</p>
                  </div>
                  <div className={styles.confBadge}>92.1% CONF</div>
                </div>
                <div className={styles.logItem}>
                  <div className={styles.logIconPending}><span className="material-icons-outlined">more_horiz</span></div>
                  <div className={styles.logContentPending}>
                    <h4>Ritual Checkpoint 4</h4>
                    <p>Awaiting Mudra: Abhaya</p>
                  </div>
                  <div className={styles.awaitingBadge}>AWAITING...</div>
                </div>
              </div>
            </div>
          </div>

          {/* Right Metrics Column */}
          <div className={styles.sideCol}>
            <div className={styles.metricsCard}>
              <h3 className={styles.sideTitleLight}>Performance Metrics</h3>
              
              <div className={styles.metricRow}>
                <div className={styles.metricHeader}>
                  <span>RITUAL PRECISION</span>
                  <span className={styles.metricVal}>94.2%</span>
                </div>
                <div className={styles.progressBar}>
                  <div className={styles.progressFill} style={{width: '94%'}}></div>
                </div>
              </div>

              <div className={styles.metricRow}>
                <div className={styles.metricHeader}>
                  <span>PROCESSING LATENCY</span>
                  <span className={styles.metricVal}>{latency}ms</span>
                </div>
                <div className={styles.progressBar}>
                  <div className={styles.progressFillGreen} style={{width: '18%'}}></div>
                </div>
              </div>
            </div>

            <div className={styles.envAnalysis}>
              <h3 className={styles.sideTitle}>Environment Analysis</h3>
              <div className={styles.envGrid}>
                <div className={styles.envCard}>
                  <span className="material-icons-outlined">mic</span>
                  <span className={styles.envLabel}>AUDIO CLARITY</span>
                  <span className={styles.envValue}>Optimal</span>
                  <div className={styles.bars}><span></span><span></span><span></span></div>
                </div>
                <div className={styles.envCard}>
                  <span className="material-icons-outlined">light_mode</span>
                  <span className={styles.envLabel}>LIGHTING</span>
                  <span className={styles.envValue}>Warm Diffuse</span>
                  <div className={styles.line}></div>
                </div>
              </div>
            </div>

            <div className={styles.protocolCard}>
              <div className={styles.protocolLabels}>
                <span className={styles.protocolTag}>SESSION PROTOCOL</span>
                <span className={styles.protocolName}>Full Verification Path</span>
              </div>
              <div className={styles.protocolCheck}>
                <span className="material-icons-outlined">verified</span>
              </div>
            </div>

            <button className={`btn btn-primary ${styles.actionBtn}`}>
              SUBMIT VERIFICATION
            </button>
            <button className={`btn ${styles.ghostBtn}`}>
              FLAG INCONSISTENCY
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}
