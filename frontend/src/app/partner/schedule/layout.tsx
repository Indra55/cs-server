import Sidebar from "../../components/Sidebar";
import Topbar from "../../components/Topbar";
import styles from "../partner.module.css";

export default function ScheduleLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.partnerRoot} style={{ position: "relative", minHeight: "100vh", background: "transparent" }}>
      {/* Background Image & Overlay */}
      <div 
        style={{
          position: "absolute",
          inset: 0,
          backgroundImage: "url('/Priest.png')",
          backgroundSize: "cover",
          backgroundPosition: "center top",
          backgroundAttachment: "fixed",
          zIndex: 0
        }}
      />
      <div 
        style={{
          position: "absolute",
          inset: 0,
          background: "linear-gradient(to bottom, rgba(255, 252, 245, 0.6), rgba(253, 249, 240, 0.85))",
          backdropFilter: "blur(2px)",
          zIndex: 0
        }}
      />
      
      {/* Content wrapper with z-index to pop above the background */}
      <div style={{ position: "relative", zIndex: 1, display: "flex", flexDirection: "column", minHeight: "100vh" }}>
        <Topbar />
        <div style={{ display: "flex", flex: 1, position: "relative" }}>
          <Sidebar />
          <main className="mainContent" style={{ flex: 1, display: "flex", flexDirection: "column" }}>
            {children}
          </main>
        </div>
      </div>
    </div>
  );
}
