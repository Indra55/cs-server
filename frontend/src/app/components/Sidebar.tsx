"use client";
import React from "react";
import { useAuth } from "../../context/AuthContext";
import { FloatingDock } from "../../components/ui/floating-dock"; // Adjust path as needed
import Icon from "./Icon";

const ROLE_NAV_MAP = {
  partner: [
    { title: "Overview", icon: <Icon name="dashboard" size={24} />, href: "/dashboard" },
    { title: "Schedule", icon: <Icon name="event" size={24} />, href: "/partner/schedule" },
    { title: "Communities", icon: <Icon name="forum" size={24} />, href: "/partner/communities" },
  ],
  admin: [
    { title: "Dashboard", icon: <Icon name="dashboard" size={24} />, href: "/admin" },
    { title: "Orders", icon: <Icon name="receipt_long" size={24} />, href: "/admin/orders" },
    { title: "Verifications", icon: <Icon name="verified" size={24} />, href: "/admin/verifications" },
    { title: "Partners", icon: <Icon name="people" size={24} />, href: "/admin/partners" },
    { title: "Analytics", icon: <Icon name="analytics" size={24} />, href: "/admin/analytics" },
    { title: "Leaderboard", icon: <Icon name="leaderboard" size={24} />, href: "/admin/leaderboard" },
    { title: "Communities", icon: <Icon name="forum" size={24} />, href: "/admin/communities" },
    { title: "Settings", icon: <Icon name="settings" size={24} />, href: "/admin/settings" },
  ],
  customer: [
    { title: "My Rituals", icon: <Icon name="video_library" size={24} />, href: "/customer" },
    { title: "Seva Rewards", icon: <Icon name="card_giftcard" size={24} />, href: "/customer/seva-rewards" },
    { title: "Communities", icon: <Icon name="forum" size={24} />, href: "/customer/communities" },
    { title: "Divine AI", icon: <Icon name="auto_awesome" size={24} />, href: "/assistant" },
  ],
  vendor: [
    { title: "Orders", icon: <Icon name="shopping_cart" size={24} />, href: "/vendor" },
  ]
};

export default function Sidebar() {
  const { user } = useAuth();
  const role = user?.role || "partner";
  
  // Base items mapped from role
  let navItems = ROLE_NAV_MAP[role as keyof typeof ROLE_NAV_MAP] || ROLE_NAV_MAP["partner"];
  
  // Add common items at the end
  navItems = [
    ...navItems,
    {
      title: "Logout",
      icon: <Icon name="logout" size={24} />,
      href: "/logout",
    }
  ];

  return (
    <div className="fixed bottom-4 left-1/2 z-[100] -translate-x-1/2 md:bottom-8">
      <FloatingDock
        items={navItems}
        desktopClassName="px-8 pb-4 pt-4 h-auto gap-6 bg-white/5 backdrop-blur-xl shadow-2xl border border-white/10 md:items-center"
        mobileClassName="fixed bottom-6 right-6 z-50 bg-white/10 backdrop-blur-lg shadow-xl border border-white/20 p-2 rounded-full"
      />
    </div>
  );
}
