import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh", background: "#F7F9FA" }}>
      <Topbar />
      <div style={{ display: "flex", flex: 1, position: "relative" }}>
        <Sidebar />
        <main style={{ flex: 1, marginLeft: 260, padding: 32 }}>
          {children}
        </main>
      </div>
    </div>
  );
}
