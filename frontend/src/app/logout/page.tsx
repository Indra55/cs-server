"use client";
import { useEffect } from "react";
import { useAuth } from "../../context/AuthContext";

export default function LogoutPage() {
  const { logout } = useAuth();
  
  useEffect(() => {
    logout();
  }, [logout]);
  
  return (
    <div className="flex h-screen w-screen items-center justify-center bg-background text-muted-foreground">
      Logging out...
    </div>
  );
}
