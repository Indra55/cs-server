import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";
import styles from "./customer.module.css";

export default function CustomerLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className={styles.portalRoot}>
      <Topbar />
      <div style={{ display: "flex", flex: 1, position: "relative" }}>
        <Sidebar />
        <main className="mainContent">
           <div style={{ padding: "3rem 4rem" }}>
             {children}
           </div>
        </main>
      </div>
    </div>
  );
}
