"use client";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState, Suspense } from "react";
import styles from "./Topbar.module.css";

function TopbarContent() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const tab = searchParams.get('tab') || 'book';
  const [role, setRole] = useState<"partner" | "operator" | "customer">("partner");

  useEffect(() => {
    if (pathname.includes('/analytics') || pathname.includes('/quality-audit')) {
      setRole("operator");
    } else if (pathname.includes('/customer')) {
      setRole("customer");
    } else {
      setRole("partner");
    }
  }, [pathname]);

  return (
    <header className={styles.header}>
      <div className={styles.leftSection}>
        <div className={styles.brand}>DivineAI</div>
        
        <nav className={styles.nav}>
          {role === 'partner' && (
            <>
              <Link href="/dashboard" style={getTabStyle(pathname.includes('/dashboard'))}>Orders</Link>
              <Link href="/partner/schedule" style={getTabStyle(pathname.includes('/schedule'))}>Schedule</Link>
            </>
          )}

          {role === 'operator' && (
            <>
              <Link href="/quality-audit" style={getTabStyle(pathname.includes('/quality-audit'))}>Verification & Approvals</Link>
              <Link href="/analytics" style={getTabStyle(pathname.includes('/analytics'))}>Global Insights</Link>
            </>
          )}

           {role === 'customer' && (
            <>
              <Link href="/customer?tab=book" style={getTabStyle(pathname === '/customer' && tab === 'book')}>Book a Puja</Link>
              <Link href="/customer?tab=orders" style={getTabStyle(pathname === '/customer' && tab === 'orders')}>My Orders</Link>
              <Link href="/customer/seva-rewards" style={getTabStyle(pathname.includes('/seva-rewards'))}>Seva Rewards</Link>
              <Link href="/customer?tab=recommendations" style={getTabStyle(pathname === '/customer' && tab === 'recommendations')}>Recommendations</Link>
              <Link href="/customer?tab=temples" style={getTabStyle(pathname === '/customer' && tab === 'temples')}>Temples</Link>
              <Link href="/customer?tab=profile" style={getTabStyle(pathname === '/customer' && tab === 'profile')}>My Profile</Link>
              <Link href="/customer?tab=certificates" style={getTabStyle(pathname === '/customer' && tab === 'certificates')}>Saved Certificates</Link>
            </>
          )}
        </nav>
      </div>

      <div className={styles.rightSection}>
        <span className="material-icons-outlined" style={{ fontSize: "20px", color: "var(--primary)", cursor: "pointer" }}>notifications</span>
        
        <div className={styles.roleMode}>
          {role.toUpperCase()} MODE
        </div>

        <div style={{
          width: "32px", height: "32px", borderRadius: "50%", background: role === 'operator' ? '#D32F2F' : "var(--primary)",
          display: "flex", alignItems: "center", justifyContent: "center", color: "white",
          fontWeight: 700, fontSize: "0.875rem"
        }}>
          {role === 'operator' ? 'AD' : role === 'customer' ? 'US' : 'PJ'}
        </div>
      </div>
    </header>
  );
}

export default function Topbar() {
  return (
    <Suspense fallback={<div />}>
      <TopbarContent />
    </Suspense>
  );
}

function getTabStyle(isActive: boolean) {
  return {
    fontFamily: "var(--font-sans)", 
    fontSize: "0.8125rem", 
    fontWeight: isActive ? 700 : 500,
    color: isActive ? "var(--primary)" : "var(--outline)", 
    textDecoration: "none",
    borderBottom: isActive ? "2px solid var(--primary)" : "none", 
    paddingBottom: "2px",
    textTransform: "uppercase" as any,
    letterSpacing: "0.05em"
  };
}
