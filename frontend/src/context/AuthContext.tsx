"use client";
import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { useRouter, usePathname } from "next/navigation";
import { api } from "../lib/api";

interface User {
  id: string;
  full_name: string;
  email: string;
  role: "partner" | "customer" | "admin" | "vendor";
  created_at: string;
}

interface PartnerProfile {
  quality_score: number;
  active_order_count: number;
  is_onboarded: boolean;
  phone: string;
  region: string;
  city: string;
}

interface AuthContextType {
  user: User | null;
  profile: PartnerProfile | null;
  loading: boolean;
  login: (accessToken: string) => Promise<void>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<PartnerProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const router = useRouter();
  const pathname = usePathname();

  const fetchProfile = async (role: string) => {
    if (role === "partner") {
      try {
        const res = await api.get("/partners/profile");
        if (res.success) {
          setProfile(res.data);
        }
      } catch (error) {
        console.error("Failed to fetch partner profile:", error);
      }
    }
  };

  useEffect(() => {
    const initAuth = async () => {
      const token = localStorage.getItem("accessToken");
      if (token) {
        try {
          const res = await api.get("/auth/me");
          if (res.success) {
            setUser(res.data);
            await fetchProfile(res.data.role);
          } else {
             localStorage.removeItem("accessToken");
          }
        } catch (error) {
          console.error("Auth initialization failed:", error);
          localStorage.removeItem("accessToken");
        }
      }
      setLoading(false);
    };

    initAuth();
  }, []);

  // Redirect Logic
  useEffect(() => {
    if (!loading) {
      const publicPaths = ["/auth", "/", "/landing"]; 
      const isPublicPath = publicPaths.some(path => pathname.startsWith(path));

      if (!user && !isPublicPath) {
        router.push("/auth");
      } else if (user && pathname === "/auth") {
         // Redirect to dashboard based on role
         if (user.role === "admin") {
           router.push("/admin");
         } else if (user.role === "customer") {
           router.push("/customer");
         } else {
           router.push("/dashboard");
         }
      }
    }
  }, [user, loading, pathname, router]);

  const login = async (accessToken: string) => {
    localStorage.setItem("accessToken", accessToken);
    try {
      const res = await api.get("/auth/me");
      if (res.success) {
        setUser(res.data);
        await fetchProfile(res.data.role);
      }
    } catch (error) {
      console.error("Login detail fetch failed:", error);
      throw error;
    }
  };

  const logout = async () => {
    try {
      await api.post("/auth/logout", {});
    } catch (error) {
      console.error("Logout API call failed:", error);
    } finally {
      localStorage.removeItem("accessToken");
      setUser(null);
      router.push("/auth");
    }
  };

  return (
    <AuthContext.Provider value={{ user, profile, loading, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
