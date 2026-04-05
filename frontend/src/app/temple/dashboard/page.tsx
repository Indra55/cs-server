"use client";
import React, { useEffect, useState, useRef } from "react";
import { useSearchParams } from "next/navigation";
import { temples, Temple, PujaTiming } from "../../../data/temples";
import styles from "./temple.module.css";

// Dynamic Live Dot component
const LiveBadge = ({ timing }: { timing: PujaTiming }) => {
  const [isActive, setIsActive] = useState(false);

  useEffect(() => {
    const checkTime = () => {
      const now = new Date();
      const istOffset = 5.5 * 60 * 60 * 1000;
      const utc = now.getTime() + now.getTimezoneOffset() * 60000;
      const istDate = new Date(utc + istOffset);
      
      const currentHour = istDate.getHours();
      const currentMin = istDate.getMinutes();

      const start = timing.startHour24 * 60 + timing.startMinute;
      const end = timing.endHour24 * 60 + timing.endMinute;
      const current = currentHour * 60 + currentMin;

      setIsActive(current >= start && current <= end);
    };

    checkTime();
    const interval = setInterval(checkTime, 60000); // check every minute
    return () => clearInterval(interval);
  }, [timing]);

  return (
    <div className={styles.liveBadgeWrapper}>
      {isActive && <span className={styles.pulsingDot}></span>}
      <span className={`${styles.statusLabel} ${isActive ? styles.statusActive : ''}`}>
        {isActive ? "LIVE NOW" : "SCHEDULED"}
      </span>
    </div>
  );
};

// Counter Hook for Priest Experience
const useCounter = (end: number, start = 0, duration = 1500) => {
  const [count, setCount] = useState(start);
  const nodeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    let started = false;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !started) {
          started = true;
          let startTime: number | null = null;
          const animate = (timestamp: number) => {
            if (!startTime) startTime = timestamp;
            const progress = Math.min((timestamp - startTime) / duration, 1);
            setCount(Math.floor(progress * (end - start) + start));
            if (progress < 1) {
              requestAnimationFrame(animate);
            }
          };
          requestAnimationFrame(animate);
        }
      },
      { threshold: 0.5 }
    );

    if (nodeRef.current) observer.observe(nodeRef.current);
    return () => observer.disconnect();
  }, [end, start, duration]);

  return { count, nodeRef };
};

const ExperienceCounter = ({ years }: { years: number }) => {
  const { count, nodeRef } = useCounter(years);
  return <div ref={nodeRef} className={styles.expNumber}>{count}</div>;
};

const AnimatedCounter = ({ end, duration = 1500, format = false }: { end: number, duration?: number, format?: boolean }) => {
  const { count, nodeRef } = useCounter(end, 0, duration);
  return (
    <span ref={nodeRef} className={styles.animatedNumber}>
      {format ? count.toLocaleString() : count}
    </span>
  );
};

export default function TempleDashboard() {
  const searchParams = useSearchParams();
  const id = searchParams.get("id");
  const [temple, setTemple] = useState<Temple | null>(null);
  const [editTemple, setEditTemple] = useState<Temple | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [isHistoryExpanded, setIsHistoryExpanded] = useState(false);
  const [activeModule, setActiveModule] = useState<"overview" | "schedule" | "catalogue" | "priests">("overview");

  useEffect(() => {
    if (id) {
      const cached = localStorage.getItem(`temple_${id}`);
      if (cached) {
        const parsed = JSON.parse(cached);
        setTemple(parsed);
        setEditTemple(JSON.parse(JSON.stringify(parsed))); // deep copy
      } else {
        const found = temples.find((t) => t.id === id);
        if (found) {
          setTemple(found);
          setEditTemple(JSON.parse(JSON.stringify(found))); // deep copy
        }
      }
    }
  }, [id]);

  const handleSave = () => {
    setTemple(editTemple);
    localStorage.setItem(`temple_${id}`, JSON.stringify(editTemple));
    setIsEditMode(false);
    alert("Changes saved locally and synced to User Portal!");
  };

  const handleAddPuja = () => {
    if (!editTemple) return;
    const newPuja = {
      id: `p${Date.now()}`,
      name: "New Custom Puja",
      description: "Description of the new ritual offering.",
      price: 1000,
      durationStr: "45 min",
      maxDevotees: 5,
      bookingPrior: "1 day prior"
    };
    setEditTemple({ ...editTemple, catalogue: [...editTemple.catalogue, newPuja] });
  };

  if (!temple) return <div className={styles.loader}>Loading Temple Data...</div>;

  return (
    <div className={styles.dashboard}>
      <header className={styles.header}>
        <div className={styles.bannerImage} style={temple.imageUrl ? { backgroundImage: `url(${temple.imageUrl})`, backgroundSize: 'cover', backgroundPosition: 'center' } : {}}>
          <div className={styles.shimmerSweep}></div>
          <div className={styles.bannerOverlay}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
              <div>
                <span className={styles.bannerId}>PARTNER ID: {temple.id}</span>
                {isEditMode ? (
                  <>
                    <input className="input" style={{ fontSize: '2.5rem', fontWeight: 'bold', background: 'rgba(255,255,255,0.8)', color: 'black', marginBottom: '0.5rem', width: '100%', fontFamily: 'var(--font-serif)' }} value={editTemple?.name || ''} onChange={e => setEditTemple({...editTemple!, name: e.target.value})} />
                    <input className="input" style={{ width: '100%', background: 'rgba(255,255,255,0.8)', color: 'black' }} value={editTemple?.location || ''} onChange={e => setEditTemple({...editTemple!, location: e.target.value})} />
                  </>
                ) : (
                  <>
                    <h1 className={styles.templeName}>{temple.name}</h1>
                    <p className={styles.templeLocation}>{temple.location}</p>
                  </>
                )}
              </div>
              {isEditMode ? (
                <button className="btn btn-accent" onClick={handleSave}>Save Changes</button>
              ) : (
                <button className="btn btn-secondary" onClick={() => setIsEditMode(true)} style={{ background: 'var(--surface)', color: 'var(--on-surface)' }}><span className="material-icons-outlined" style={{ fontSize: 16 }}>edit</span> Edit Dashboard</button>
              )}
            </div>
          </div>
        </div>
      </header>

      <div className={styles.dashboardLayout} style={{ display: 'flex', maxWidth: '1400px', margin: '-3rem auto 0', position: 'relative', zIndex: 10, padding: '0 2rem', gap: '2rem', alignItems: 'flex-start' }}>
        
        {/* Sidebar Nav */}
        <aside className={styles.sidebar} style={{ width: '280px', flexShrink: 0, background: 'rgba(255,255,255,0.9)', backdropFilter: 'blur(8px)', borderRadius: '12px', padding: '1.5rem', boxShadow: '0 10px 40px rgba(60,42,25,0.04)', border: '1px solid rgba(212,73,42,0.1)' }}>
          <div style={{ paddingBottom: '1rem', marginBottom: '1rem', borderBottom: '1px solid rgba(60,42,25,0.1)' }}>
            <div style={{ fontSize: '0.75rem', fontWeight: 'bold', textTransform: 'uppercase', color: 'var(--on-surface-variant)', letterSpacing: '0.05em' }}>Dashboard Modules</div>
          </div>
          <nav style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {([
              { key: 'overview', icon: 'dashboard', label: 'Dashboard & Overview' },
              { key: 'schedule', icon: 'schedule', label: 'Daily Darshan' },
              { key: 'catalogue', icon: 'auto_stories', label: 'Puja Catalogue' },
              { key: 'priests', icon: 'groups', label: 'Associated Priests' }
            ] as const).map(mod => (
              <button 
                key={mod.key}
                onClick={() => setActiveModule(mod.key)}
                style={{ 
                  display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '1rem', borderRadius: '8px', border: 'none', background: activeModule === mod.key ? 'var(--primary-container)' : 'transparent', color: activeModule === mod.key ? 'white' : 'var(--on-surface-variant)', cursor: 'pointer', textAlign: 'left', fontWeight: activeModule === mod.key ? 'bold' : 'normal', transition: 'all 0.2s'
                }}
              >
                <span className="material-icons-outlined">{mod.icon}</span>
                {mod.label}
              </button>
            ))}
          </nav>
        </aside>

        {/* Modular Content */}
        <main className={styles.mainContentModule} style={{ flexGrow: 1, display: 'flex', flexDirection: 'column', gap: '3rem' }}>
          
          {/* MODULE: OVERVIEW */}
          {activeModule === "overview" && (
            <>
              {/* Dashboard Overview */}
              <section className={`${styles.section} ${styles.dashboardSection}`}>
                <h2 className={styles.sectionTitle}>Dashboard Overview</h2>
                <div className={styles.dashboardStatsGrid}>
                  <div className={styles.statCard}>
                    <div className={styles.statLabel}>Total Devotees Donated</div>
                    <div className={styles.statValue}>
                      <AnimatedCounter end={15420} duration={2000} format={true} />
                    </div>
                    <div className={styles.statSubText}>Lifetime overall</div>
                  </div>
                  
                  <div className={styles.statCard}>
                    <div className={styles.statLabel}>Total Donation Received</div>
                    <div className={styles.statValue}>
                      ₹<AnimatedCounter end={425800} duration={2500} format={true} />
                    </div>
                    <div className={styles.statSubText}>Lifetime total</div>
                  </div>

                  <div className={styles.statCard}>
                    <div className={styles.statLabel}>Pujas Performed Today</div>
                    <div className={styles.statValue}>
                      <AnimatedCounter end={18} duration={1500} />
                    </div>
                    <div className={styles.statSubText}>2 pending</div>
                  </div>

                  <div className={styles.statCard}>
                    <div className={styles.statLabel}>Pujas Performed (Mo/Yr)</div>
                    <div className={styles.statValue}>
                      <AnimatedCounter end={432} duration={2000} format={true} /> / 
                      <span className={styles.fadeText}> <AnimatedCounter end={5180} duration={2000} format={true} /></span>
                    </div>
                    <div className={styles.statSubText}>Currently active cycle</div>
                  </div>
                </div>
              </section>

              {/* Identity & History Section */}
              <section className={`${styles.section} ${styles.identitySection}`}>
                <div className={styles.identityGrid}>
                  <div className={styles.idCard}>
                    <h2 className={styles.sectionTitle}>Temple Identity</h2>
                    <div className={styles.idGridModern}>
                      <div className={styles.idItem}>
                        <span className={`material-icons-outlined ${styles.idIcon}`}>self_improvement</span>
                        <div className={styles.idText}><strong>Deity</strong>{temple.deity}</div>
                      </div>
                      <div className={styles.idItem}>
                        <span className={`material-icons-outlined ${styles.idIcon}`}>history_edu</span>
                        <div className={styles.idText}><strong>Founded</strong>{temple.founded}</div>
                      </div>
                      <div className={styles.idItem}>
                        <span className={`material-icons-outlined ${styles.idIcon}`}>menu_book</span>
                        <div className={styles.idText}><strong>Tradition</strong>{temple.tradition}</div>
                      </div>
                      <div className={styles.idItem}>
                        <span className={`material-icons-outlined ${styles.idIcon}`}>translate</span>
                        <div className={styles.idText}><strong>Languages</strong>{temple.languages.join(", ")}</div>
                      </div>
                      {temple.recognition && (
                        <div className={styles.idItem}>
                          <span className={`material-icons-outlined ${styles.idIcon}`}>workspace_premium</span>
                          <div className={styles.idText}><strong>Recognition</strong>{temple.recognition}</div>
                        </div>
                      )}
                    </div>
                  </div>
                  <div className={styles.historyCard}>
                    <h2 className={styles.sectionTitle}>Spiritual History</h2>
                    <div className={`${styles.historyModern} ${isHistoryExpanded ? styles.historyExpanded : ''}`}>
                      {temple.history.map((para, idx) => (
                        <p key={idx} className={styles.historyTextModern}>{para}</p>
                      ))}
                    </div>
                    <button 
                      className={styles.readMoreBtn} 
                      onClick={() => setIsHistoryExpanded(!isHistoryExpanded)}
                    >
                      {isHistoryExpanded ? "Read Less" : "Read Full History"}
                    </button>
                  </div>
                </div>
              </section>

              {/* Architecture & Facilities Section */}
              <section className={styles.section}>
                <div className={styles.archCard} style={{ marginBottom: '2rem' }}>
                  <h2 className={styles.sectionTitle}>Architecture & Festivals</h2>
                  <p className={styles.archText}><strong>Style & Structure:</strong> {temple.architecture}</p>
                  <p className={styles.archText}><strong>Notable Festivals:</strong> {temple.festivals}</p>
                </div>
                <h2 className={styles.sectionTitle}>Facilities</h2>
                <div className={styles.facilitiesListFull}>
                  {temple.facilities.map((fac, idx) => (
                    <div key={idx} className={styles.facilityItem} style={{ animationDelay: `${idx * 0.05}s` }}>
                      <div className={styles.facIcon}></div>
                      <span>{fac}</span>
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}

          {/* MODULE: SCHEDULE */}
          {activeModule === "schedule" && (
            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>Daily Schedule & Darshan</h2>
              <div className={styles.tableWrapper}>
                <table className={styles.timingTable}>
                  <thead>
                    <tr>
                      <th>Session Name</th>
                      <th>Time (IST)</th>
                      <th>Duration</th>
                      <th>Access</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {temple.timings.map((timing, idx) => (
                      <tr key={idx} className={styles.staggerRow} style={{ animationDelay: `${idx * 0.1}s` }}>
                        <td>{timing.name}</td>
                        <td>{timing.timeStr}</td>
                        <td>{timing.duration}</td>
                        <td><span className={styles.accessBadge} data-type={timing.type}>{timing.type}</span></td>
                        <td><LiveBadge timing={timing} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* MODULE: CATALOGUE */}
          {activeModule === "catalogue" && (
            <section className={styles.section}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <h2 className={styles.sectionTitle} style={{ margin: 0, border: 'none' }}>Puja Catalogue</h2>
                {isEditMode && (
                  <button className="btn btn-secondary btn-sm" onClick={handleAddPuja}><span className="material-icons-outlined" style={{ fontSize: 16 }}>add</span> Add Puja</button>
                )}
              </div>
              <div className={styles.catalogueListModern}>
                {(isEditMode ? editTemple : temple)!.catalogue.map((puja, idx) => (
                  <div key={idx} className={styles.catalogueRow} style={{ animationDelay: `${idx * 0.1}s` }}>
                    {isEditMode ? (
                      <>
                        <input className="input" value={puja.name} onChange={e => {
                          const newCat = [...editTemple!.catalogue];
                          newCat[idx].name = e.target.value;
                          setEditTemple({...editTemple!, catalogue: newCat});
                        }} style={{ marginBottom: '0.5rem', fontWeight: 'bold' }} />
                        <textarea className="input" value={puja.description} onChange={e => {
                          const newCat = [...editTemple!.catalogue];
                          newCat[idx].description = e.target.value;
                          setEditTemple({...editTemple!, catalogue: newCat});
                        }} rows={2} style={{ marginBottom: '0.5rem', width: '100%', resize: 'none' }} />
                        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                          <input className="input" type="number" value={puja.price} onChange={e => {
                            const newCat = [...editTemple!.catalogue];
                            newCat[idx].price = Number(e.target.value);
                            setEditTemple({...editTemple!, catalogue: newCat});
                          }} placeholder="Price ₹" style={{ width: '100px' }} />
                          <input className="input" value={puja.durationStr} onChange={e => {
                            const newCat = [...editTemple!.catalogue];
                            newCat[idx].durationStr = e.target.value;
                            setEditTemple({...editTemple!, catalogue: newCat});
                          }} placeholder="e.g. 45 min" style={{ width: '120px' }} />
                          <input className="input" value={puja.maxDevotees} onChange={e => {
                            const newCat = [...editTemple!.catalogue];
                            newCat[idx].maxDevotees = e.target.value;
                            setEditTemple({...editTemple!, catalogue: newCat});
                          }} placeholder="Max Devotees" style={{ width: '120px' }} />
                        </div>
                      </>
                    ) : (
                      <>
                        <div className={styles.catalogueHeader}>
                          <h3 className={styles.catalogueTitle}>{puja.name}</h3>
                          <div className={styles.catalogueDots}></div>
                          <div className={styles.cataloguePrice}>₹{puja.price}</div>
                        </div>
                        <div className={styles.catalogueMeta}>
                          <span>{puja.durationStr}</span>
                          <span>•</span>
                          <span>Max Devotees: {puja.maxDevotees}</span>
                        </div>
                        <p className={styles.catalogueDesc}>{puja.description}</p>
                        <div className={styles.pujaFooter} style={{ border: 'none', paddingTop: '0.5rem', marginTop: '0.5rem' }}>
                          <span>{puja.bookingPrior}</span>
                          {puja.items && <span className={styles.pujaItems}>Items: {puja.items}</span>}
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* MODULE: PRIESTS */}
          {activeModule === "priests" && (
            <section className={styles.section}>
              <h2 className={styles.sectionTitle}>Associated Priests</h2>
              <div className={styles.priestScroll}>
                {temple.priests.map((priest, idx) => (
                  <div key={idx} className={styles.priestCard}>
                    <div className={styles.priestHeader}>
                      <div className={styles.avatarPlaceholder}>
                        {priest.name.charAt(4)}
                      </div>
                      <div>
                        <h3 className={styles.priestName}>{priest.name}</h3>
                        <p className={styles.priestStream}>{priest.stream}</p>
                      </div>
                    </div>
                    <div className={styles.priestStats}>
                      <div className={styles.statBox}>
                        <div className={styles.statLabel}>Experience</div>
                        <ExperienceCounter years={priest.experience} />
                        <div className={styles.statSub}>Years</div>
                      </div>
                      <div className={styles.statBox}>
                        <div className={styles.statLabel}>Specialization</div>
                        <div className={styles.statText}>{priest.specialization}</div>
                      </div>
                    </div>
                    <div className={styles.langPills}>
                      {priest.languages.map((lang, lidx) => (
                        <span key={lidx} className={styles.pill}>{lang}</span>
                      ))}
                    </div>
                    <p className={styles.priestBio}>{priest.bio}</p>
                  </div>
                ))}
              </div>
            </section>
          )}

        </main>
      </div>
    </div>
  );
}
