"use client";
import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Sidebar from "../components/Sidebar";
import { api } from "../../lib/api";

const FEATHERLESS_API_KEY = "rc_68269b51b075551e6c19c516ee5ca453adb084b23dba6b80fb8702653a2576c4";
const FEATHERLESS_MODEL = "Qwen/Qwen2.5-72B-Instruct";

type Message = {
  role: "user" | "assistant" | "system";
  content: string;
};

export default function AssistantPage() {
  const [activeTab, setActiveTab] = useState<"chat" | "voice" | "guidance" | "translate">("chat");
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [summary, setSummary] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  // Handle Tool Calls (ReAct)
  const executeTool = async (toolCall: string) => {
    try {
      if (toolCall.includes("get_my_orders")) {
        const res = await api.get("/orders");
        return JSON.stringify(res.data.slice(0, 3)); // Limit to latest 3
      }
      if (toolCall.includes("get_my_profile")) {
        const res = await api.get("/auth/me");
        return JSON.stringify(res.data);
      }
      return "Tool not found";
    } catch (err) {
      return "Error executing tool: " + (err as Error).message;
    }
  };

  const handleChat = async () => {
    if (!input.trim() || loading) return;

    const userMessage: Message = { role: "user", content: input };
    const newMessages = [...messages, userMessage];
    setMessages(newMessages);
    setInput("");
    setLoading(true);

    try {
      const systemPrompt = `You are "Mandir AI", an expert assistant for Pandits and partners.
      You provide concise, accurate information.
      RULES:
      1. RESPOND IN PLAIN TEXT ONLY.
      2. DO NOT use markdown, bolding (**), italics, or quotes ("").
      3. STRICTLY NO markdown headers.
      4. If you need information from the database, respond ONLY with [CALL: tool_name] and wait for the result.
      Available tools: [get_my_orders, get_my_profile]
      
      BE CONCISE.`;

      let context = [
        { role: "system", content: systemPrompt },
        ...newMessages
      ];

      // Featherless Call
      const callAI = async (currentContext: any[]) => {
        const res = await fetch("https://api.featherless.ai/v1/chat/completions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${FEATHERLESS_API_KEY}`
          },
          body: JSON.stringify({
            model: FEATHERLESS_MODEL,
            messages: currentContext,
            temperature: 0.3
          })
        });
        const data = await res.json();
        return data.choices[0].message.content;
      };

      let responseContent = await callAI(context);

      // ReAct Loop for Tool Calls
      if (responseContent.includes("[CALL:")) {
        const toolName = responseContent.match(/\[CALL: (.*)\]/)?.[1];
        if (toolName) {
          const observation = await executeTool(toolName);
          context.push({ role: "assistant", content: responseContent });
          context.push({ role: "system", content: "Observation: " + observation });
          responseContent = await callAI(context);
        }
      }

      const assistantMessage: Message = { role: "assistant", content: responseContent };
      const finalMessages = [...newMessages, assistantMessage];
      setMessages(finalMessages);

      // Summarization Logic (if messages > 10)
      if (finalMessages.length > 10) {
        const summaryRes = await callAI([
          { role: "system", content: "Provide a 1-sentence plain text summary of the current user needs so far. Plain text only." },
          ...finalMessages
        ]);
        setSummary(summaryRes);
      }
    } catch (err) {
      console.error(err);
      setMessages(prev => [...prev, { role: "assistant", content: "I am having trouble connecting right now. Please try again later." }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{ display: "flex", minHeight: "100vh" }}>
      <Sidebar />
      <main style={{ flex: 1, padding: "var(--space-6) var(--space-8)", background: "var(--background)", paddingBottom: 150 }}>
        {/* Header */}
        <div style={{ marginBottom: "var(--space-8)" }}>
          <div style={{ display: "flex", alignItems: "center", gap: "var(--space-2)", fontSize: "0.8125rem", color: "var(--outline)", marginBottom: "var(--space-3)" }}>
            <Link href="/dashboard" style={{ color: "var(--outline)" }}>Dashboard</Link>
            <span className="material-icons-outlined" style={{ fontSize: 16 }}>chevron_right</span>
            <span>Partner Assistance</span>
          </div>
          <h1 style={{ fontFamily: "var(--font-serif)", fontSize: "2.5rem", fontWeight: 700, color: "var(--primary)", marginBottom: "var(--space-2)" }}>
            Sanctuary AI Advisor
          </h1>
          <p style={{ fontSize: "1rem", color: "var(--on-surface-variant)", opacity: 0.8 }}>
            Intelligent workflow management, real-time ritual guidance, and deep analytics.
          </p>
        </div>

        {/* Tab Switcher */}
        <div style={{ display: "flex", gap: "var(--space-1)", background: "rgba(255,255,255,0.05)", backdropFilter: "blur(8px)", borderRadius: "var(--radius-lg)", padding: "var(--space-1)", marginBottom: "var(--space-8)", width: "fit-content" }}>
          {([
            { key: "chat" as const, label: "AI Advisor", icon: "auto_awesome" },
            { key: "voice" as const, label: "Voice", icon: "mic" },
            { key: "guidance" as const, label: "AR Guide", icon: "visibility" },
            { key: "translate" as const, label: "Translate", icon: "translate" },
          ]).map((tab) => (
            <button key={tab.key} onClick={() => setActiveTab(tab.key)}
              style={{
                display: "flex", alignItems: "center", gap: "var(--space-2)",
                padding: "12px 24px", borderRadius: "12px",
                fontSize: "0.875rem", fontWeight: activeTab === tab.key ? 600 : 500,
                background: activeTab === tab.key ? "var(--primary)" : "transparent",
                color: activeTab === tab.key ? "white" : "var(--on-surface-variant)",
                border: "none", cursor: "pointer", transition: "all 0.3s cubic-bezier(0.4, 0, 0.2, 1)",
                fontFamily: "var(--font-sans)",
              }}>
              <span className="material-icons-outlined" style={{ fontSize: 18 }}>{tab.icon}</span>
              {tab.label}
            </button>
          ))}
        </div>

        {activeTab === "chat" && (
          <div style={{ display: "grid", gridTemplateColumns: "1fr 320px", gap: "var(--space-8)", animation: "fadeIn 0.4s ease-out" }}>
            {/* Chat Area */}
            <div style={{ display: "flex", flexDirection: "column", background: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "var(--radius-2xl)", height: 600, overflow: "hidden shadow-2xl" }}>
              <div 
                ref={scrollRef}
                style={{ flex: 1, padding: "var(--space-6)", overflowY: "auto", display: "flex", flexDirection: "column", gap: "var(--space-4)" }}>
                {messages.length === 0 && (
                  <div style={{ textAlign: "center", marginTop: 100, opacity: 0.6 }}>
                    <span className="material-icons-outlined" style={{ fontSize: 48, marginBottom: 16, display: "block" }}>forum</span>
                    <p>Namaste! I am your Sanctuary Advisor. How can I assist you with your rituals today?</p>
                  </div>
                )}
                {messages.map((m, i) => (
                  <div key={i} style={{ 
                    alignSelf: m.role === "user" ? "flex-end" : "flex-start",
                    maxWidth: "80%",
                    background: m.role === "user" ? "var(--primary)" : "rgba(255,255,255,0.08)",
                    color: m.role === "user" ? "white" : "inherit",
                    padding: "16px 20px",
                    borderRadius: m.role === "user" ? "20px 20px 4px 20px" : "20px 20px 20px 4px",
                    boxShadow: "0 4px 12px rgba(0,0,0,0.1)",
                    fontSize: "0.9375rem"
                  }}>
                    {m.content}
                  </div>
                ))}
                {loading && (
                  <div style={{ alignSelf: "flex-start", background: "rgba(255,255,255,0.08)", padding: "12px 20px", borderRadius: "20px", fontSize: "0.8125rem", color: "var(--outline)" }}>
                    Advisor is thinking...
                  </div>
                )}
              </div>
              <div style={{ padding: "var(--space-4)", borderTop: "1px solid rgba(255,255,255,0.1)", display: "flex", gap: "12px", background: "rgba(0,0,0,0.2)" }}>
                <input 
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleChat()}
                  placeholder="Ask about your orders, schedule, or ritual guidance..."
                  style={{ flex: 1, background: "rgba(255,255,255,0.05)", border: "1px solid rgba(255,255,255,0.1)", borderRadius: "12px", padding: "12px 20px", color: "white", outline: "none" }}
                />
                <button 
                  onClick={handleChat}
                  disabled={loading}
                  style={{ background: "var(--primary)", border: "none", borderRadius: "12px", width: 48, height: 48, cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "center", color: "white" }}>
                  <span className="material-icons-outlined">send</span>
                </button>
              </div>
            </div>

            {/* Context Sidebar */}
            <div style={{ display: "flex", flexDirection: "column", gap: "var(--space-6)" }}>
              <div style={{ background: "linear-gradient(135deg, rgba(232,103,10,0.15) 0%, transparent 100%)", borderRadius: "var(--radius-2xl)", padding: "var(--space-6)", border: "1px solid rgba(232,103,10,0.2)" }}>
                <h4 style={{ color: "var(--accent-saffron)", fontWeight: 700, fontSize: "0.75rem", letterSpacing: "0.1em", marginBottom: 12 }}>SESSION SUMMARY</h4>
                <p style={{ fontSize: "0.875rem", lineHeight: 1.6, opacity: 0.8 }}>
                  {summary || "Your session is just beginning. As we chat, I'll keep track of your core objectives here."}
                </p>
              </div>
              <div style={{ background: "rgba(255,255,255,0.03)", borderRadius: "var(--radius-2xl)", padding: "var(--space-6)", border: "1px solid rgba(255,255,255,0.1)" }}>
                <h4 style={{ opacity: 0.6, fontWeight: 700, fontSize: "0.75rem", letterSpacing: "0.1em", marginBottom: 16 }}>QUICK QUERIES</h4>
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  {["My active pujas", "Next scheduled event", "Guide me for Shravan Puja", "Check my performance"].map((q, i) => (
                    <button 
                      key={i}
                      onClick={() => setInput(q)}
                      style={{ background: "rgba(255,255,255,0.05)", border: "none", padding: "10px 14px", borderRadius: "8px", textAlign: "left", fontSize: "0.8125rem", color: "inherit", cursor: "pointer", transition: "all 0.2s" }}
                      onMouseOver={(e) => e.currentTarget.style.background = "rgba(255,255,255,0.1)"}
                      onMouseOut={(e) => e.currentTarget.style.background = "rgba(255,255,255,0.05)"}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Keeping existing tabs as-is for now, but adding fading transitions */}
        {activeTab !== "chat" && (
           <div style={{ opacity: 0.3, pointerEvents: "none" }}>
              <p>Module integration pending final deployment.</p>
           </div>
        )}
      </main>
    </div>
  );
}
