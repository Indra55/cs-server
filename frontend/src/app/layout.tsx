import type { Metadata } from "next";
import "./globals.css";
import { Geist } from "next/font/google";
import { cn } from "@/lib/utils";
import { AuthProvider } from "../context/AuthContext";
import GoogleTranslate from "@/components/GoogleTranslate";
import Link from "next/link";

const geist = Geist({subsets:['latin'],variable:'--font-sans'});

export const metadata: Metadata = {
  title: "DivineAI | AI-Powered Puja Partner Fulfillment",
  description: "Intelligent partner fulfillment system for ritual verification, fraud detection, and quality compliance. Where tradition meets intelligence.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={cn("font-sans", geist.variable)}>
      <head>
        <link 
          href="https://fonts.googleapis.com/icon?family=Material+Icons" 
          rel="stylesheet"
        />
        <link 
          href="https://fonts.googleapis.com/icon?family=Material+Icons+Outlined" 
          rel="stylesheet"
        />
      </head>
      <body>
        <AuthProvider>
          {children}
          <GoogleTranslate />
        </AuthProvider>
      </body>
    </html>
  );
}
