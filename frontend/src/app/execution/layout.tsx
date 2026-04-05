import Sidebar from "../components/Sidebar";
import Topbar from "../components/Topbar";

export default function ExecutionLayout({ children }: { children: React.ReactNode }) {
  return (
    <div style={{ display: "flex", flexDirection: "column", minHeight: "100vh", background: "#FFFFFF" }}>
      <Topbar />
      <div style={{ display: "flex", flex: 1, position: "relative" }}>
        <Sidebar />
        <main className="mainContent">
          {children}
        </main>
      </div>
    </div>
  );
}
