"use client";

import { useEffect, useState, useRef } from "react";
import { motion, AnimatePresence } from "framer-motion";

declare global {
  interface Window {
    google: {
      translate: {
        TranslateElement: {
          new (options: object, elementId: string): void;
          InlineLayout: { SIMPLE: number };
        };
      };
    };
    googleTranslateElementInit: () => void;
  }
}

const languages = [
  { code: "en", name: "English", native: "English" },
  { code: "hi", name: "Hindi", native: "हिंदी" },
  { code: "mr", name: "Marathi", native: "मराठी" },
  { code: "gu", name: "Gujarati", native: "ગુજરાતી" },
  { code: "ta", name: "Tamil", native: "தமிழ்" },
  { code: "ml", name: "Malayalam", native: "മലയാളം" },
  { code: "bn", name: "Bengali", native: "বাংলা" },
  { code: "pa", name: "Punjabi", native: "ਪੰਜਾਬੀ" },
];

function getActiveLang(): string {
  if (typeof document === "undefined") return "en";
  const match = document.cookie.match(/(?:^|;\s*)googtrans=([^;]*)/);
  if (match) {
    const parts = decodeURIComponent(match[1]).split("/");
    const lang = parts[parts.length - 1];
    if (lang && lang !== "en") return lang;
  }
  return "en";
}

function setGoogTransCookie(langCode: string) {
  // Clear existing googtrans cookies across possible domains
  const hostParts = window.location.hostname.split(".");
  const rootDomain = hostParts.length >= 2
    ? "." + hostParts.slice(-2).join(".")
    : window.location.hostname;

  const cookieVal = langCode === "en" ? "" : `/en/${langCode}`;
  const expiry = langCode === "en" ? "Thu, 01 Jan 1970 00:00:00 GMT" : "Fri, 31 Dec 9999 23:59:59 GMT";

  document.cookie = `googtrans=${cookieVal}; path=/; expires=${expiry}`;
  document.cookie = `googtrans=${cookieVal}; path=/; domain=${window.location.hostname}; expires=${expiry}`;
  document.cookie = `googtrans=${cookieVal}; path=/; domain=${rootDomain}; expires=${expiry}`;
}

// SVG Scroll ornament icon
function ScrollIcon({ className, color }: { className?: string; color?: string }) {
  return (
    <svg
      className={className}
      style={{ color }}
      fill="currentColor"
      viewBox="0 0 20 20"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
    >
      <path
        d="M4 4.5C4 3.12 5.12 2 6.5 2S9 3.12 9 4.5V15.5C9 16.88 10.12 18 11.5 18S14 16.88 14 15.5V6"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M14 4.5C14 3.12 15.12 2 16.5 2"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        fill="none"
      />
      <path
        d="M4 15.5C4 16.88 5.12 18 6.5 18"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

export default function GoogleTranslate() {
  const [isOpen, setIsOpen] = useState(false);
  const [currentLang, setCurrentLang] = useState("en");
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setCurrentLang(getActiveLang());

    window.googleTranslateElementInit = () => {
      if (window.google?.translate?.TranslateElement) {
        new window.google.translate.TranslateElement(
          {
            pageLanguage: "en",
            includedLanguages: "en,hi,mr,gu,ta,ml,bn,pa",
            layout: window.google.translate.TranslateElement.InlineLayout.SIMPLE,
            autoDisplay: false,
          },
          "google_translate_element"
        );
      }
    };

    if (!document.getElementById("google-translate-script")) {
      const script = document.createElement("script");
      script.id = "google-translate-script";
      script.src = "//translate.google.com/translate_a/element.js?cb=googleTranslateElementInit";
      script.async = true;
      document.body.appendChild(script);
    } else if (window.google?.translate?.TranslateElement) {
      window.googleTranslateElementInit();
    }

    // Close on outside click
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClick);
    return () => document.removeEventListener("mousedown", handleClick);
  }, []);

  const changeLanguage = (langCode: string) => {
    setIsOpen(false);

    // Try the live Google Translate select first (fastest, no reload)
    const select = document.querySelector(".goog-te-combo") as HTMLSelectElement | null;
    if (select && select.options.length > 1) {
      select.value = langCode === "en" ? "" : langCode;
      select.dispatchEvent(new Event("change"));
      setCurrentLang(langCode);
      return;
    }

    // Fallback: set cookie and reload (always works)
    setGoogTransCookie(langCode);
    setCurrentLang(langCode);
    window.location.reload();
  };

  const current = languages.find((l) => l.code === currentLang) ?? languages[0];

  return (
    <>
      <div id="google_translate_element" style={{ display: "none" }} />

      {/* Suppress Google's injected top bar */}
      <style>{`
        body { top: 0 !important; }
        .goog-te-banner-frame, #goog-gt-tt, .goog-te-balloon-frame { display: none !important; }
        .skiptranslate { display: none !important; }
      `}</style>

      <div
        ref={ref}
        className="fixed bottom-6 right-6 z-[9999] flex flex-col items-end print:hidden"
      >
        <AnimatePresence>
          {isOpen && (
            <motion.div
              initial={{ opacity: 0, y: 8, scale: 0.97 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.97 }}
              transition={{ duration: 0.18, ease: "easeOut" }}
              className="mb-2 w-52 overflow-hidden rounded-xl"
              style={{
                background: "rgba(15, 12, 9, 0.96)",
                border: "1px solid rgba(232, 103, 10, 0.25)",
                boxShadow: "0 8px 32px rgba(0,0,0,0.6), inset 0 1px 0 rgba(232,103,10,0.1)",
              }}
            >
              {/* Header rule */}
              <div
                className="px-4 pt-3 pb-2 flex items-center gap-2"
                style={{ borderBottom: "1px solid rgba(232, 103, 10, 0.15)" }}
              >
                <span
                  className="text-[10px] tracking-[0.2em] uppercase font-medium"
                  style={{ color: "rgba(232, 103, 10, 0.7)", fontFamily: "serif" }}
                >
                  Language
                </span>
                <div
                  className="flex-1 h-px"
                  style={{ background: "rgba(232, 103, 10, 0.15)" }}
                />
              </div>

              <div className="py-1 max-h-60 overflow-y-auto scrollbar-hide">
                {languages.map((lang, i) => {
                  const isActive = currentLang === lang.code;
                  return (
                    <motion.button
                      key={lang.code}
                      onClick={() => changeLanguage(lang.code)}
                      initial={{ opacity: 0, x: 6 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.025 }}
                      className="w-full text-left px-4 py-2 flex items-center justify-between group transition-all"
                      style={{
                        background: isActive ? "rgba(232, 103, 10, 0.12)" : "transparent",
                      }}
                    >
                      <div className="flex items-baseline gap-2">
                        <span
                          className="text-sm font-medium tracking-wide"
                          style={{
                            color: isActive ? "#E8670A" : "rgba(255,255,255,0.85)",
                            fontFamily: "'Noto Sans Devanagari', 'Noto Sans Telugu', 'Noto Sans Kannada', 'Noto Sans Tamil', 'Noto Sans Malayalam', 'Noto Sans Bengali', 'Noto Sans Gujarati', 'Noto Sans Gurmukhi', 'Plus Jakarta Sans', sans-serif",
                          }}
                        >
                          {lang.native}
                        </span>
                        {lang.code !== "en" && (
                          <span
                            className="text-[10px]"
                            style={{ color: "rgba(255,255,255,0.3)" }}
                          >
                            {lang.name}
                          </span>
                        )}
                      </div>
                      {isActive && (
                        <div
                          className="w-1.5 h-1.5 rounded-full flex-shrink-0"
                          style={{ background: "#E8670A" }}
                        />
                      )}
                    </motion.button>
                  );
                })}
              </div>

              {/* Bottom rule */}
              <div
                className="px-4 py-2 flex items-center justify-center gap-2"
                style={{ borderTop: "1px solid rgba(232, 103, 10, 0.1)" }}
              >
                <span
                  className="text-[9px] tracking-[0.15em]"
                  style={{ color: "rgba(255,255,255,0.2)", fontFamily: "serif" }}
                >
                  ✦ MCXXIV ✦
                </span>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Trigger button */}
        <motion.button
          onClick={() => setIsOpen((v) => !v)}
          whileHover={{ scale: 1.04 }}
          whileTap={{ scale: 0.97 }}
          className="flex items-center gap-2.5 px-4 py-2.5 rounded-xl relative overflow-hidden"
          style={{
            background: isOpen
              ? "rgba(15, 12, 9, 0.98)"
              : "rgba(15, 12, 9, 0.92)",
            border: `1px solid ${isOpen ? "rgba(232,103,10,0.5)" : "rgba(232,103,10,0.3)"}`,
            boxShadow: isOpen
              ? "0 0 20px rgba(232,103,10,0.15), inset 0 1px 0 rgba(232,103,10,0.15)"
              : "0 4px 16px rgba(0,0,0,0.4), inset 0 1px 0 rgba(255,255,255,0.04)",
          }}
          aria-label="Select language"
          aria-expanded={isOpen}
        >
          <ScrollIcon
            className="w-4 h-4 flex-shrink-0 transition-colors"
            color={isOpen ? "#E8670A" : "rgba(232,103,10,0.7)"}
          />
          <span
            className="text-sm tracking-wide"
            style={{
              color: isOpen ? "#E8670A" : "rgba(255,255,255,0.8)",
              fontFamily: "'Noto Sans Devanagari', 'Noto Sans Telugu', 'Noto Sans Kannada', 'Noto Sans Tamil', 'Noto Sans Malayalam', 'Noto Sans Bengali', 'Noto Sans Gujarati', 'Noto Sans Gurmukhi', 'Plus Jakarta Sans', sans-serif",
              fontStyle: "italic",
            }}
          >
            {current.native}
          </span>
          <motion.div
            animate={{ rotate: isOpen ? 180 : 0 }}
            transition={{ duration: 0.2 }}
            style={{ color: "rgba(232,103,10,0.5)" }}
          >
            <svg width="10" height="10" viewBox="0 0 10 10" fill="none">
              <path d="M2 3.5L5 6.5L8 3.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
            </svg>
          </motion.div>
        </motion.button>
      </div>
    </>
  );
}