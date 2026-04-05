"use client";
import React, { useEffect, useState, useRef } from "react";
import styles from "./templePublic.module.css";
import { temples, Temple } from "../../../data/temples";

export default function TemplePublicPage({ params }: { params: Promise<{ id: string }> }) {
  const unwrappedParams = React.use(params);
  const id = unwrappedParams.id;
  
  const [temple, setTemple] = useState<Temple | null>(null);
  const [activeSection, setActiveSection] = useState("overview");
  const [revealedPriestId, setRevealedPriestId] = useState<string | null>(null);

  useEffect(() => {
    // Attempt to load from localStorage to catch live admin edits!
    const cached = localStorage.getItem(`temple_${id}`);
    if (cached) {
      setTemple(JSON.parse(cached));
    } else {
      const found = temples.find((t) => t.id === id);
      if (found) setTemple(found);
    }
  }, [id]);

  useEffect(() => {
    const handleScroll = () => {
      const sections = ["overview", "history", "schedule", "catalogue", "priests"];
      let current = "overview";
      
      for (const section of sections) {
        const element = document.getElementById(section);
        if (element) {
          const rect = element.getBoundingClientRect();
          if (rect.top <= 200) {
            current = section;
          }
        }
      }
      setActiveSection(current);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const scrollTo = (id: string) => {
    const element = document.getElementById(id);
    if (element) {
      window.scrollTo({
        top: element.offsetTop - 100,
        behavior: "smooth"
      });
    }
  };

  if (!temple) return <div className={styles.loader}>Awakening Divine Presence...</div>;

  return (
    <div className={styles.publicPage}>
      {/* Cinematic Hero */}
      <section className={styles.heroSection} style={{ backgroundImage: `url(${temple.imageUrl || ''})` }}>
        <div className={styles.heroGradient}></div>
        <div className={styles.heroContent}>
          <div className={styles.heroLocation}>
            <span className="material-icons-outlined">location_on</span> {temple.location}
          </div>
          <h1 className={styles.heroTitle}>{temple.name}</h1>
          <div className={styles.heroSubDeity}>Home of {temple.deity}</div>
        </div>
      </section>

      {/* Main Layout Grid */}
      <div className={styles.layoutGrid}>
        
        {/* Sticky Scroll Spy Sidebar */}
        <aside className={styles.scrollSpy}>
          <nav>
            <ul>
              <li className={activeSection === "overview" ? styles.activeNav : ""} onClick={() => scrollTo("overview")}>
                <span className={styles.dot}></span> Overview
              </li>
              <li className={activeSection === "history" ? styles.activeNav : ""} onClick={() => scrollTo("history")}>
                <span className={styles.dot}></span> Spiritual History
              </li>
              <li className={activeSection === "schedule" ? styles.activeNav : ""} onClick={() => scrollTo("schedule")}>
                <span className={styles.dot}></span> Darshan Timings
              </li>
              <li className={activeSection === "catalogue" ? styles.activeNav : ""} onClick={() => scrollTo("catalogue")}>
                <span className={styles.dot}></span> Holy Offerings
              </li>
              <li className={activeSection === "priests" ? styles.activeNav : ""} onClick={() => scrollTo("priests")}>
                <span className={styles.dot}></span> Associated Priests
              </li>
            </ul>
          </nav>
        </aside>

        {/* Content Flow */}
        <div className={styles.contentFlow}>
          
          <section id="overview" className={styles.contentBlock}>
            <h2 className={styles.blockTitle}>Divine Identity</h2>
            <div className={styles.traitsGrid}>
              <div className={styles.traitBadge}><strong>Founded:</strong> {temple.founded}</div>
              <div className={styles.traitBadge}><strong>Tradition:</strong> {temple.tradition}</div>
              <div className={styles.traitBadge}><strong>Style:</strong> {temple.architecture}</div>
              <div className={styles.traitBadge}><strong>Languages:</strong> {temple.languages.join(", ")}</div>
            </div>
            {temple.recognition && (
              <div className={styles.recognitionAlert}>
                <span className="material-icons-outlined">workspace_premium</span>
                {temple.recognition}
              </div>
            )}
          </section>

          <section id="history" className={styles.contentBlock}>
            <h2 className={styles.blockTitle}>Spiritual History</h2>
            <div className={styles.historyQuoteBlock}>
              {temple.history.map((para, idx) => (
                <p key={idx} className={styles.historyText}>{para}</p>
              ))}
            </div>
          </section>

          <section id="schedule" className={styles.contentBlock}>
            <h2 className={styles.blockTitle}>Daily Darshan Schedule</h2>
            <div className={styles.scheduleGrid}>
              {temple.timings.map((timing, idx) => (
                <div key={idx} className={styles.scheduleCard}>
                  <div className={styles.scheduleTime}>{timing.timeStr} <span className={styles.durationTag}>{timing.duration}</span></div>
                  <div className={styles.scheduleName}>{timing.name}</div>
                  <div className={styles.scheduleType}>{timing.type}</div>
                </div>
              ))}
            </div>
          </section>

          <section id="catalogue" className={styles.contentBlock}>
            <h2 className={styles.blockTitle}>Holy Offerings & Pujas</h2>
            <div className={styles.catalogueStack}>
              {temple.catalogue.map((puja, idx) => (
                <div key={idx} className={styles.pujaMenuRow}>
                  <div className={styles.pujaMenuMain}>
                    <h3 className={styles.pujaMenuTitle}>{puja.name}</h3>
                    <p className={styles.pujaMenuDesc}>{puja.description}</p>
                    <div className={styles.pujaMenuMeta}>
                      <span><span className="material-icons-outlined" style={{ fontSize: 14 }}>schedule</span> {puja.durationStr}</span>
                      <span><span className="material-icons-outlined" style={{ fontSize: 14 }}>group</span> Max {puja.maxDevotees}</span>
                    </div>
                  </div>
                  <div className={styles.pujaMenuAction}>
                    <div className={styles.pujaMenuPrice}>₹{puja.price}</div>
                    <button className={styles.bookButton}>Book Offering</button>
                    <div className={styles.pujaMenuPrior}>{puja.bookingPrior}</div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section id="priests" className={styles.contentBlock}>
            <h2 className={styles.blockTitle}>Associated Priests</h2>
            <div className={styles.priestsGrid}>
              {temple.priests.map((priest, idx) => (
                <div key={idx} className={styles.publicPriestCard}>
                  <div className={styles.priestAvatarPublic}>{priest.name.charAt(4)}</div>
                  <h3 className={styles.priestName}>{priest.name}</h3>
                  <div className={styles.priestStream}>{priest.stream}</div>
                  <p className={styles.priestSpecialty}>{priest.specialization} • {priest.experience} Years Exp.</p>
                  <p className={styles.priestBioPublic}>{priest.bio.substring(0, 100)}...</p>

                  {revealedPriestId === priest.id ? (
                    <div className={styles.contactRevealed}>
                      <a href={`tel:${priest.phone}`} className={styles.contactItem}>
                        <span className="material-icons-outlined">phone</span>
                        {priest.phone}
                      </a>
                      <a href={`mailto:${priest.email}`} className={styles.contactItem}>
                        <span className="material-icons-outlined">email</span>
                        {priest.email}
                      </a>
                      <a 
                        href={`https://wa.me/${priest.phone?.replace(/\s+/g, '')}`} 
                        target="_blank" 
                        rel="noopener noreferrer" 
                        className={styles.whatsappBtn}
                      >
                        <span className="material-icons-outlined">chat</span>
                        WhatsApp Priest
                      </a>
                      <button 
                        className={styles.contactPriestBtn} 
                        style={{ marginTop: '1rem', border: 'none', background: '#f5f5f5', color: '#666' }}
                        onClick={() => setRevealedPriestId(null)}
                      >
                        Hide Details
                      </button>
                    </div>
                  ) : (
                    <button 
                      className={styles.contactPriestBtn}
                      onClick={() => setRevealedPriestId(priest.id)}
                    >
                      <span className="material-icons-outlined">contact_phone</span>
                      Contact Them
                    </button>
                  )}
                </div>
              ))}
            </div>
          </section>

        </div>
      </div>
    </div>
  );
}
