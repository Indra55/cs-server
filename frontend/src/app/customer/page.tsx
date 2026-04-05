"use client";
import { useState, useEffect, useCallback, useRef, Suspense } from "react";
import styles from "./customer.module.css";
import { api } from "../../lib/api";
import { motion, AnimatePresence } from "framer-motion";
import { QRCodeCanvas } from "qrcode.react";
import html2canvas from "html2canvas";
import jsPDF from "jspdf";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { temples } from "../../data/temples";

type Role = "ai" | "user";
type Tab = "book" | "orders" | "recommendations" | "profile" | "certificates" | "temples";

interface PujaType {
  id: string;
  name: string;
  category: string;
  default_duration_min: number;
  deity: string | null;
  description: string | null;
}

function CustomerPortalContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const queryTab = searchParams.get('tab') as Tab;
  
  const [activeTab, setActiveTab] = useState<Tab>(queryTab || "book");

  useEffect(() => {
    if (queryTab) setActiveTab(queryTab);
  }, [queryTab]);
  const [pujaPage, setPujaPage] = useState(0);
  const PUJAS_PER_PAGE = 6;

  // Puja catalog
  const [pujaTypes, setPujaTypes] = useState<PujaType[]>([]);
  const [loadingCatalog, setLoadingCatalog] = useState(true);

  // Orders
  const [orders, setOrders] = useState<any[]>([]);
  const [selectedOrder, setSelectedOrder] = useState<any>(null);
  const [analysisData, setAnalysisData] = useState<any>(null);
  const [orderChecklist, setOrderChecklist] = useState<any>(null);
  const [orderSteps, setOrderSteps] = useState<any[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  // Recommendations
  const [recommendations, setRecommendations] = useState<any[]>([]);
  const [bundles, setBundles] = useState<any[]>([]);
  const [aiAdvice, setAiAdvice] = useState<any>(null);
  const [loadingRecs, setLoadingRecs] = useState(false);

  // Booking modal
  const [bookingPuja, setBookingPuja] = useState<PujaType | null>(null);
  const [bookingForm, setBookingForm] = useState({
    scheduled_time: "",
    gotra: "",
    nakshatra: "",
    sankalp_text: "",
    language: "hi",
    occasion: "",
    special_instructions: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState("");
  const [muhuratSlots, setMuhuratSlots] = useState<any[]>([]);

  // Devotee Review
  const [reviewRating, setReviewRating] = useState(0);
  const [reviewText, setReviewText] = useState("");
  const [existingReview, setExistingReview] = useState<any>(null);
  const [submittingReview, setSubmittingReview] = useState(false);

  // Chat
  const [chatMessages, setChatMessages] = useState<{ role: Role; text: string }[]>([
    { role: "ai", text: "Namaste! I'm the DivineAI assistant. I can answer questions about your puja status, explain ritual steps, or help you book a new puja." },
  ]);
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatSummary, setChatSummary] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const certificateRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [chatMessages, chatLoading]);

  const FEATHERLESS_API_KEY = "rc_68269b51b075551e6c19c516ee5ca453adb084b23dba6b80fb8702653a2576c4";
  const FEATHERLESS_MODEL = "Qwen/Qwen2.5-72B-Instruct";

  // ===== FETCH PUJA TYPES =====
  useEffect(() => {
    const fetchCatalog = async () => {
      try {
        const res = await api.get("/orders/puja-types");
        setPujaTypes(res.data || []);
      } catch (err) {
        console.error("Failed to fetch puja types:", err);
      } finally {
        setLoadingCatalog(false);
      }
    };
    fetchCatalog();
  }, []);

  // ===== FETCH ORDERS =====
  const fetchOrders = useCallback(async () => {
    setLoadingOrders(true);
    try {
      const res = await api.get("/orders");
      const fetched = res.data?.orders || [];
      setOrders(fetched);
      if (fetched.length > 0 && !selectedOrder) {
        handleSelectOrder(fetched[0]);
      }
    } catch (err) {
      console.error("Failed to fetch orders:", err);
    } finally {
      setLoadingOrders(false);
    }
  }, []);

  // Fetch orders on mount (for stats) and when switching to orders tab
  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  useEffect(() => {
    if (activeTab === "orders") {
      fetchOrders();
    }
  }, [activeTab, fetchOrders]);

  // ===== FETCH RECOMMENDATIONS =====
  useEffect(() => {
    if (activeTab === "recommendations") {
      const fetchRecs = async () => {
        setLoadingRecs(true);
        try {
          if (orders.length > 0) {
            const orderId = orders[0].order_id;
            const pujaType = orders[0].puja_type;

            // Fetch related, bundles, and AI in parallel
            const [relatedRes, bundlesRes] = await Promise.all([
              api.get(`/guidance/recommendations/related/${encodeURIComponent(pujaType)}`).catch(() => ({ data: [] })),
              api.get(`/guidance/recommendations/bundles/${orderId}`).catch(() => ({ data: [] })),
            ]);
            
            // AI is fetched separately so it doesn't block UI if slow
            api.get(`/guidance/recommendations/ai/${orderId}`)
               .then(res => setAiAdvice(res.data))
               .catch(() => setAiAdvice(null));

            setRecommendations(relatedRes.data || []);
            setBundles(bundlesRes.data || []);
          } else {
            // Fallback: use popular puja types as recommendations
            setRecommendations(pujaTypes.map(p => ({
              name: p.name,
              category: p.category,
              recommendation_reason: p.description || `A ${p.default_duration_min} minute ${p.category} ritual`,
              relevance_score: 0.85,
            })).slice(0, 3));
            setBundles([]);
            setAiAdvice(null);
          }
        } catch (err) {
          console.error("Failed to fetch recommendations:", err);
        } finally {
          setLoadingRecs(false);
        }
      };
      fetchRecs();
    }
  }, [activeTab, orders, pujaTypes]);

  // ===== SELECT ORDER =====
  const handleSelectOrder = async (order: any) => {
    setSelectedOrder(order);
    setAnalysisData(null);
    setExistingReview(null);
    setOrderChecklist(null);
    setOrderSteps([]);
    setReviewRating(0);
    setReviewText("");

    try {
      const isCompleted = order.status === "completed" || order.status === "delivered";
      
      const p1 = isCompleted ? api.get(`/orders/${order.order_id}/checkpoints`).catch(() => null) : Promise.resolve(null);
      const p2 = isCompleted ? api.get(`/features/orders/${order.order_id}/review`).catch(() => null) : Promise.resolve(null);
      const p3 = api.get(`/guidance/checklist/${order.order_id}`).catch(() => null);
      const p4 = (order.status === "confirmed" || order.status === "in_progress" || isCompleted) 
                 ? api.get(`/guidance/rituals/order/${order.order_id}`).catch(() => null) 
                 : Promise.resolve(null);

      const [analysisRes, reviewRes, checklistRes, stepsRes] = await Promise.all([p1, p2, p3, p4]);

      if (analysisRes?.data) setAnalysisData(analysisRes.data);
      if (reviewRes?.data) setExistingReview(reviewRes.data);
      if (checklistRes?.data) setOrderChecklist(checklistRes.data);
      if (stepsRes?.data?.steps) setOrderSteps(stepsRes.data.steps);
    } catch (err) {
      console.error("Failed to fetch order details:", err);
    }
  };

  const handleToggleChecklistItem = async (itemId: string, currentStatus: string) => {
    if (!orderChecklist) return;
    const newStatus = currentStatus === 'needed' ? 'already_has' : 
                      currentStatus === 'already_has' ? 'not_applicable' : 'needed';
    
    // Optimistic update
    setOrderChecklist({
      ...orderChecklist,
      items: orderChecklist.items.map((i: any) => i?.id === itemId ? { ...i, status: newStatus } : i)
    });

    try {
      await api.patch(`/guidance/checklist/items/${itemId}`, { status: newStatus });
    } catch (err: any) {
      console.error("Failed to update item status:", err);
      // Revert optimistic update omitted for brevity
    }
  };

  // ===== DOWNLOAD CERTIFICATE =====
  const handleDownloadCertificate = async () => {
    if (!certificateRef.current || !selectedOrder) return;
    
    try {
      const canvas = await html2canvas(certificateRef.current, {
        scale: 2,
        useCORS: true,
        backgroundColor: "#1D1612" // Deep primary-ish background for dark theme export
      });
      const imgData = canvas.toDataURL("image/png");
      const pdf = new jsPDF("p", "mm", "a4");
      
      const imgWidth = 210; 
      const imgHeight = (canvas.height * imgWidth) / canvas.width;
      
      pdf.addImage(imgData, "PNG", 0, 0, imgWidth, imgHeight);
      pdf.save(`DivineAI_Certificate_${selectedOrder.order_id.substring(0,8)}.pdf`);
    } catch (err) {
      console.error("Failed to generate PDF:", err);
      alert("Failed to download certificate. Please try again.");
    }
  };

  // ===== RE-BOOK =====
  const handleRebook = (order: any) => {
    const match = pujaTypes.find(p => p.name === order.puja_type);
    if (match) {
      setBookingPuja(match);
      setBookingForm({
        scheduled_time: "",
        gotra: order.gotra || "",
        nakshatra: order.nakshatra || "",
        sankalp_text: order.sankalp_text || "",
        language: order.language || "hi",
        occasion: order.occasion || "",
        special_instructions: order.special_instructions || "",
      });
    }
  };

  // ===== SUBMIT REVIEW =====
  const handleSubmitReview = async () => {
    if (!selectedOrder || reviewRating < 1) return;
    setSubmittingReview(true);
    try {
      const res = await api.post(`/features/orders/${selectedOrder.order_id}/review`, {
        rating: reviewRating,
        review_text: reviewText || undefined,
      });
      setExistingReview(res.data?.data);
      setSuccessMsg("Thank you for your review! 🙏");
      setTimeout(() => setSuccessMsg(""), 4000);
    } catch (err: any) {
      alert(err?.response?.data?.message || "Failed to submit review");
    } finally {
      setSubmittingReview(false);
    }
  };

  // ===== FETCH MUHURAT when modal opens =====
  useEffect(() => {
    if (bookingPuja) {
      api.get(`/features/muhurat/${encodeURIComponent(bookingPuja.name)}`)
        .then(res => setMuhuratSlots(res.data?.data || []))
        .catch(() => setMuhuratSlots([]));
    } else {
      setMuhuratSlots([]);
    }
  }, [bookingPuja]);

  // ===== BOOK PUJA =====
  const handleBookPuja = async () => {
    if (!bookingPuja || !bookingForm.scheduled_time) return;
    setSubmitting(true);
    try {
      await api.post("/orders", {
        puja_type: bookingPuja.name,
        scheduled_time: new Date(bookingForm.scheduled_time).toISOString(),
        language: bookingForm.language || "hi",
        gotra: bookingForm.gotra || undefined,
        nakshatra: bookingForm.nakshatra || undefined,
        sankalp_text: bookingForm.sankalp_text || undefined,
        occasion: bookingForm.occasion || undefined,
        special_instructions: bookingForm.special_instructions || undefined,
      });
      setBookingPuja(null);
      setBookingForm({
        scheduled_time: "",
        gotra: "",
        nakshatra: "",
        sankalp_text: "",
        language: "hi",
        occasion: "",
        special_instructions: "",
      });
      setSuccessMsg(`${bookingPuja.name} booked successfully! A pandit will be assigned shortly.`);
      setTimeout(() => setSuccessMsg(""), 5000);
      // Refresh orders
      setActiveTab("orders");
      fetchOrders();
    } catch (err: any) {
      alert(err.message || "Failed to book puja. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  // ===== CHAT =====
  const executeChatTool = async (toolCall: string) => {
    try {
      if (toolCall.includes("get_my_orders")) {
        const res = await api.get("/orders");
        return JSON.stringify(res.data?.orders?.slice(0, 3) || []);
      }
      if (toolCall.includes("get_my_profile")) {
        const res = await api.get("/auth/me");
        return JSON.stringify(res.data);
      }
      return "Tool not found";
    } catch (err) {
      return "Error: " + (err as Error).message;
    }
  };

  const handleSendMessage = async () => {
    if (!chatInput.trim() || chatLoading) return;
    const userMsg = chatInput.trim();
    setChatMessages((prev) => [...prev, { role: "user", text: userMsg }]);
    setChatInput("");
    setChatLoading(true);

    try {
      const systemPrompt = `You are "DivineAI", an expert spiritual assistant.
      You help devotees track their pujas and certificates.
      ${selectedOrder ? `The user is currently viewing their ${selectedOrder.puja_type} order.
      ${orderSteps.length > 0 ? `The ritual steps are: ${orderSteps.map(s => `${s.step_number}. ${s.instruction || s.name}${s.mantra ? ` (Mantra: ${s.mantra})` : ''}`).join('; ')}` : ''}` : ''}
      RULES:
      1. RESPOND IN PLAIN TEXT ONLY.
      2. No markdown, no bolding (**), no italics, no quotes ("").
      3. No headers.
      4. To query the database, respond ONLY with [CALL: tool_name].
      Available tools: [get_my_orders, get_my_profile]
      
      BE ACCURATE AND CONCISE.`;

      const context = [
        { role: "system", content: systemPrompt },
        ...chatMessages.map(m => ({ role: m.role === "ai" ? "assistant" : "user", content: m.text })),
        { role: "user", content: userMsg }
      ];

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

      if (responseContent.includes("[CALL:")) {
        const toolName = responseContent.match(/\[CALL: (.*)\]/)?.[1];
        if (toolName) {
          const obs = await executeChatTool(toolName);
          const updatedContext = [
            ...context,
            { role: "assistant", content: responseContent },
            { role: "system", content: "Observation: " + obs }
          ];
          responseContent = await callAI(updatedContext);
        }
      }

      setChatMessages((prev) => [...prev, { role: "ai", text: responseContent }]);

      if (chatMessages.length > 8) {
        const summ = await callAI([
          { role: "system", content: "Summarize this session in 1 short plain text sentence. No markdown." },
          ...chatMessages.map(m => ({ role: m.role === "ai" ? "assistant" : "user", content: m.text })),
        ]);
        setChatSummary(summ);
      }
    } catch (err) {
      setChatMessages((prev) => [...prev, { role: "ai", text: "Prayers received, but I'm having trouble connecting to the celestial network. Please try again soon." }]);
    } finally {
      setChatLoading(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "scheduled": return styles.badgeScheduled;
      case "confirmed": return styles.badgeConfirmed;
      case "in_progress": return styles.badgeInProgress;
      case "completed": return styles.badgeCompleted;
      case "cancelled": return styles.badgeCancelled;
      default: return styles.badgeScheduled;
    }
  };

  // Helper: default min datetime for the booking form (next hour)
  const getMinDateTime = () => {
    const d = new Date();
    d.setHours(d.getHours() + 1, 0, 0, 0);
    return d.toISOString().slice(0, 16);
  };

  const pujaIcons: Record<string, string> = {
    Katha: "menu_book",
    Festival: "celebration",
    General: "self_improvement",
  };

  // === PujaCard with framer-motion hover overlay ===
  function PujaCard({ puja, icon, onBook }: { puja: PujaType; icon: string; onBook: () => void }) {
    const [hovered, setHovered] = useState(false);
    return (
      <motion.div
        className={styles.pujaCard}
        onHoverStart={() => setHovered(true)}
        onHoverEnd={() => setHovered(false)}
        whileHover={{ y: -6, scale: 1.02 }}
        transition={{ type: "spring", stiffness: 300, damping: 20 }}
      >
        {/* Default content */}
        <div className={styles.pujaCardIcon}>
          <span className="material-icons-outlined">{icon}</span>
        </div>
        <div className={styles.pujaCardName}>{puja.name}</div>
        <div className={styles.pujaCardMeta}>
          <span className="material-icons-outlined">schedule</span>
          {puja.default_duration_min} min
          <span className="material-icons-outlined">category</span>
          {puja.category}
        </div>

        {/* Hover overlay — puja details */}
        <AnimatePresence>
          {hovered && (
            <motion.div
              className={styles.pujaCardOverlay}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
            >
              <div className={styles.pujaCardOverlayIcon}>
                <span className="material-icons-outlined">{icon}</span>
              </div>
              <h3 className={styles.pujaCardOverlayTitle}>{puja.name}</h3>
              {puja.deity && (
                <div className={styles.pujaCardOverlayDeity}>
                  <span className="material-icons-outlined">temple_hindu</span>
                  {puja.deity}
                </div>
              )}
              <p className={styles.pujaCardOverlayDesc}>
                {puja.description || `A ${puja.default_duration_min}-minute ${puja.category} ritual for spiritual growth and well-being.`}
              </p>
              <div className={styles.pujaCardOverlayMeta}>
                <span><span className="material-icons-outlined">schedule</span> {puja.default_duration_min} min</span>
                <span><span className="material-icons-outlined">category</span> {puja.category}</span>
              </div>
              <motion.button
                className={styles.bookBtn}
                onClick={(e) => { e.stopPropagation(); onBook(); }}
                whileHover={{ scale: 1.03 }}
                whileTap={{ scale: 0.97 }}
              >
                <span className="material-icons-outlined">book_online</span>
                Book Now
              </motion.button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Static book button (visible when not hovered) */}
        {!hovered && (
          <button className={styles.bookBtn} onClick={onBook} style={{ marginTop: 'auto' }}>
            <span className="material-icons-outlined">book_online</span>
            Book Now
          </button>
        )}
      </motion.div>
    );
  }

  return (
      <div style={{ maxWidth: 1400, margin: "0 auto" }}>
      {/* Header */}
      <div className={styles.header}>
        <h1 className={styles.title}>Devotee Experience Portal</h1>
        <p className={styles.subtitle}>
          Book pujas, track orders, get AI-verified certificates, and explore spiritual recommendations.
        </p>
      </div>

      {activeTab === "profile" && (
        <div style={{ width: '100%', marginTop: '2rem' }}>
          {/* Profile Header Card */}
          <div style={{ padding: '3rem', background: 'white', borderRadius: '16px', boxShadow: '0 4px 20px rgba(0,0,0,0.03)', marginBottom: '2rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '2rem', borderBottom: '1px solid rgba(0,0,0,0.05)', paddingBottom: '2rem', marginBottom: '2rem', flexWrap: 'wrap' }}>
              <div style={{ width: '90px', height: '90px', borderRadius: '50%', background: 'var(--primary-container)', color: 'white', display: 'flex', justifyContent: 'center', alignItems: 'center', fontSize: '2rem', fontWeight: 'bold', flexShrink: 0 }}>
                US
              </div>
              <div style={{ flex: '1 1 300px' }}>
                <h2 style={{ fontSize: '1.75rem', margin: '0 0 0.5rem 0', color: 'var(--on-surface)', fontFamily: 'var(--font-serif)' }}>Namaste, Devotee</h2>
                <p style={{ color: 'var(--on-surface-variant)', fontSize: '1rem', margin: 0 }}>Manage your persona, family gotras, and linked spiritual paths.</p>
              </div>
              <button style={{ padding: '0.75rem 1.5rem', background: 'var(--primary)', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 600, cursor: 'pointer', fontSize: '0.875rem', flexShrink: 0 }}>Edit Profile</button>
            </div>

            {/* Cards Grid — 3 columns */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '1.5rem' }}>
              <div style={{ background: 'var(--surface-container-low)', padding: '2rem', borderRadius: '12px' }}>
                <h3 style={{ borderBottom: '2px solid rgba(0,0,0,0.05)', paddingBottom: '1rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1rem' }}>
                  <span className="material-icons-outlined" style={{ color: 'var(--primary)' }}>family_restroom</span> My Family (Gotra)
                </h3>
                <p style={{ color: 'var(--on-surface-variant)', marginBottom: '0.5rem' }}><strong>Default Gotra:</strong> Kashyapa</p>
                <p style={{ color: 'var(--on-surface-variant)', marginBottom: '0.5rem' }}><strong>Default Nakshatra:</strong> Rohini</p>
                <p style={{ color: 'var(--on-surface-variant)' }}><strong>Rashi:</strong> Vrishabha</p>
                <button style={{ marginTop: '1.25rem', background: 'white', border: '1px solid var(--outline-variant)', padding: '0.5rem 1rem', borderRadius: '8px', cursor: 'pointer', fontSize: '0.8125rem', fontWeight: 600 }}>+ Add Family Member</button>
              </div>
              <div style={{ background: 'var(--surface-container-low)', padding: '2rem', borderRadius: '12px' }}>
                <h3 style={{ borderBottom: '2px solid rgba(0,0,0,0.05)', paddingBottom: '1rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1rem' }}>
                  <span className="material-icons-outlined" style={{ color: 'var(--primary)' }}>temple_hindu</span> Fast Booking Defaults
                </h3>
                <p style={{ color: 'var(--on-surface-variant)', marginBottom: '0.5rem' }}><strong>Language:</strong> Hindi / Sanskrit</p>
                <p style={{ color: 'var(--on-surface-variant)', marginBottom: '0.5rem' }}><strong>Notification:</strong> WhatsApp & Email</p>
                <p style={{ color: 'var(--on-surface-variant)' }}><strong>Preferred Pandit:</strong> Not set</p>
                <button style={{ marginTop: '1.25rem', background: 'white', border: '1px solid var(--outline-variant)', padding: '0.5rem 1rem', borderRadius: '8px', cursor: 'pointer', fontSize: '0.8125rem', fontWeight: 600 }}>Update Preferences</button>
              </div>
              <div style={{ background: 'var(--surface-container-low)', padding: '2rem', borderRadius: '12px' }}>
                <h3 style={{ borderBottom: '2px solid rgba(0,0,0,0.05)', paddingBottom: '1rem', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem', fontSize: '1rem' }}>
                  <span className="material-icons-outlined" style={{ color: 'var(--primary)' }}>shield</span> Account & Privacy
                </h3>
                <p style={{ color: 'var(--on-surface-variant)', marginBottom: '0.5rem' }}><strong>Email:</strong> devotee@divineai.in</p>
                <p style={{ color: 'var(--on-surface-variant)', marginBottom: '0.5rem' }}><strong>Phone:</strong> +91 98XXX XXXXX</p>
                <p style={{ color: 'var(--on-surface-variant)' }}><strong>Joined:</strong> March 2026</p>
                <button style={{ marginTop: '1.25rem', background: 'white', border: '1px solid var(--outline-variant)', padding: '0.5rem 1rem', borderRadius: '8px', cursor: 'pointer', fontSize: '0.8125rem', fontWeight: 600 }}>Manage Account</button>
              </div>
            </div>
          </div>

          {/* Quick Journey Stats */}
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '1.5rem' }}>
            {[
              { icon: 'check_circle', label: 'Completed Pujas', value: orders.filter(o => o.status === 'completed').length.toString(), bg: '#E8F5E9', color: '#2E7D32' },
              { icon: 'schedule', label: 'In Progress', value: orders.filter(o => ['scheduled', 'confirmed', 'in_progress'].includes(o.status)).length.toString(), bg: '#FEF3C7', color: '#92400E' },
              { icon: 'workspace_premium', label: 'Certificates Earned', value: orders.filter(o => o.status === 'completed' || o.status === 'delivered').length.toString(), bg: 'rgba(212,175,55,0.1)', color: '#D4AF37' },
              { icon: 'temple_hindu', label: 'Available Pujas', value: pujaTypes.length.toString(), bg: '#E0E7FF', color: '#3730A3' },
            ].map((stat, idx) => (
              <div key={idx} style={{ background: 'white', padding: '2rem', borderRadius: '12px', boxShadow: '0 2px 10px rgba(0,0,0,0.02)', display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
                <div style={{ width: '48px', height: '48px', borderRadius: '12px', background: stat.bg, color: stat.color, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <span className="material-icons-outlined">{stat.icon}</span>
                </div>
                <div>
                  <div style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--on-surface)' }}>{stat.value}</div>
                  <div style={{ fontSize: '0.8rem', color: 'var(--on-surface-variant)' }}>{stat.label}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === "certificates" && (
        <div style={{ width: '100%', marginTop: '2rem' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
            <div>
              <h2 style={{ fontFamily: 'var(--font-serif)', fontSize: '1.75rem', color: 'var(--primary)', marginBottom: '0.5rem' }}>Saved Certificates</h2>
              <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.9rem' }}>AI-verified ritual completion certificates from your spiritual journey.</p>
            </div>
            <button style={{ padding: '0.6rem 1.25rem', background: 'white', border: '1px solid var(--outline-variant)', borderRadius: '8px', cursor: 'pointer', fontSize: '0.8125rem', fontWeight: 600 }}>Filter by Year</button>
          </div>

          {orders.filter(o => o.status === 'completed' || o.status === 'delivered').length > 0 ? (
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1.5rem' }}>
              {orders.filter(o => o.status === 'completed' || o.status === 'delivered').map((order, idx) => (
                <div key={idx} style={{ background: 'white', padding: '2rem', borderRadius: '12px', boxShadow: '0 4px 15px rgba(0,0,0,0.03)', border: '1px solid rgba(0,0,0,0.05)', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center' }}>
                  <div style={{ width: '60px', height: '60px', background: 'rgba(212, 175, 55, 0.1)', color: '#D4AF37', borderRadius: '50%', display: 'flex', justifyContent: 'center', alignItems: 'center', marginBottom: '1rem' }}>
                    <span className="material-icons-outlined" style={{ fontSize: '2rem' }}>workspace_premium</span>
                  </div>
                  <h3 style={{ fontSize: '1.15rem', marginBottom: '0.5rem', color: 'var(--on-surface)' }}>{order.puja_type}</h3>
                  <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.8rem', marginBottom: '1.25rem' }}>Completed on {order.scheduled_time ? new Date(order.scheduled_time).toLocaleDateString() : 'Recent'}</p>
                  <button style={{ width: '100%', padding: '0.6rem', background: 'var(--primary)', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 600, cursor: 'pointer', fontSize: '0.8125rem' }} onClick={() => { setActiveTab('orders'); }}>View Certificate</button>
                </div>
              ))}
            </div>
          ) : (
            <div style={{ padding: '5rem 2rem', textAlign: 'center', color: 'var(--on-surface-variant)', background: 'white', borderRadius: '16px', boxShadow: '0 2px 10px rgba(0,0,0,0.02)' }}>
              <span className="material-icons-outlined" style={{ fontSize: '4rem', marginBottom: '1rem', display: 'block', opacity: 0.4 }}>inventory_2</span>
              <h3 style={{ fontSize: '1.25rem', marginBottom: '0.75rem', color: 'var(--on-surface)' }}>No certificates yet</h3>
              <p style={{ maxWidth: '420px', margin: '0 auto', lineHeight: 1.6 }}>Your AI-verified certificates will appear here once your booked rituals are successfully completed.</p>
              <button style={{ marginTop: '2rem', padding: '0.75rem 2rem', background: 'var(--primary)', color: 'white', border: 'none', borderRadius: '8px', fontWeight: 600, cursor: 'pointer', fontSize: '0.875rem' }} onClick={() => setActiveTab('book')}>Book Your First Puja</button>
            </div>
          )}
        </div>
      )}

      {activeTab === "temples" && (
        <div className={styles.templesDiscovery}>
          {/* Featured Temple Hero */}
          {(() => {
            const featured = temples.find(t => t.id === "TMPL002") || temples[0];
            return (
              <Link href={`/temple/${featured.id}`} style={{ textDecoration: 'none' }}>
                <div 
                  className={styles.featuredTemple} 
                  style={{ backgroundImage: `url(${featured.imageUrl})` }}
                >
                  <div className={styles.featuredOverlay}></div>
                  <div className={styles.featuredContent}>
                    <span className={styles.featuredBadge}>Featured Sanctuary</span>
                    <h2 style={{ fontSize: '3rem', fontFamily: 'var(--font-serif)', color: 'white', marginBottom: '1rem', lineHeight: 1.1 }}>
                      {featured.name}
                    </h2>
                    <p style={{ fontSize: '1.1rem', color: 'rgba(255,255,255,0.9)', marginBottom: '2rem', maxWidth: '600px', lineHeight: 1.6 }}>
                      Home of {featured.deity.split('—')[0].trim()}. Discover the spiritual legacy of this ancient {featured.tradition.split('—')[0].trim()} shrine and book AI-verified pujas.
                    </p>
                    <div style={{ display: 'flex', gap: '1.5rem', color: 'white' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span className="material-icons-outlined" style={{ color: 'var(--accent-gold)' }}>location_on</span>
                        <span style={{ fontWeight: 600 }}>{featured.location.split('—')[0].trim()}</span>
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <span className="material-icons-outlined" style={{ color: 'var(--accent-gold)' }}>history_edu</span>
                        <span style={{ fontWeight: 600 }}>{featured.tradition.split('—')[0].trim()}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </Link>
            );
          })()}

          {/* Discovery Layout: 3:1 split */}
          <div className={styles.discoveryGrid}>
            
            {/* Main Grid Area */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
              <div className={styles.sectionHeader} style={{ marginBottom: '1rem' }}>
                <h2 style={{ fontSize: '1.8rem' }}>Spiritual Exploration</h2>
                <p>Browse our verified partner temples and connect with divine traditions.</p>
              </div>

              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '2rem' }}>
                {temples.map((t) => (
                  <Link key={t.id} href={`/temple/${t.id}`} style={{ textDecoration: 'none', color: 'inherit' }}>
                    <div className={styles.templeCardPremium}>
                      <div className={styles.cardImage} style={{ backgroundImage: `url(${t.imageUrl})` }}>
                        <div style={{ position: 'absolute', top: '1rem', right: '1rem', background: 'rgba(0,0,0,0.6)', padding: '0.4rem 0.8rem', borderRadius: '4px', fontSize: '0.65rem', color: 'white', fontWeight: 700, backdropFilter: 'blur(4px)' }}>
                          {t.architecture}
                        </div>
                      </div>
                      <div className={styles.cardContent}>
                        <div className={styles.cardDeity}>{t.deity.split('—')[0].trim()}</div>
                        <h3 className={styles.cardName}>{t.name}</h3>
                        <div className={styles.cardMeta}>
                          <div className={styles.cardMetaItem}>
                            <span className="material-icons-outlined" style={{ fontSize: 16 }}>location_on</span>
                            {t.location.split(',')[0]}
                          </div>
                          <div className={styles.cardMetaItem}>
                            <span className="material-icons-outlined" style={{ fontSize: 16 }}>auto_awesome</span>
                            {t.catalogue.length} Pujas
                          </div>
                          <div className={styles.cardMetaItem}>
                            <span className="material-icons-outlined" style={{ fontSize: 16 }}>groups</span>
                            {t.priests.length} Priests
                          </div>
                        </div>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            {/* Right Sidebar Area */}
            <aside className={styles.templeSidebar}>
              
              <div className={styles.sidebarSection}>
                <h4 className={styles.sidebarTitle}>
                  <span className="material-icons-outlined" style={{ fontSize: 20 }}>filter_alt</span>
                  Discovery Filters
                </h4>
                <div style={{ marginBottom: '1.5rem' }}>
                  <p style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--outline)', textTransform: 'uppercase', marginBottom: '0.75rem' }}>By Deity</p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    {['Shiva', 'Ganesha', 'Durga', 'Vishnu', 'Hanuman'].map(tag => (
                      <span key={tag} className={styles.filterTag}>{tag}</span>
                    ))}
                  </div>
                </div>
                <div>
                  <p style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--outline)', textTransform: 'uppercase', marginBottom: '0.75rem' }}>By Tradition</p>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                    {['Vedic', 'Smartism', 'Tantric', 'Vaishnavism'].map(tag => (
                      <span key={tag} className={styles.filterTag}>{tag}</span>
                    ))}
                  </div>
                </div>
              </div>

              <div className={styles.sidebarSection}>
                <h4 className={styles.sidebarTitle}>
                  <span className="material-icons-outlined" style={{ fontSize: 20 }}>analytics</span>
                  Network Stats
                </h4>
                <div className={styles.statBadgeRow}>
                  <div className={styles.statBadge}>
                    <span className={styles.statLabel}>Partner Temples</span>
                    <span className={styles.statValue}>{temples.length}</span>
                  </div>
                  <div className={styles.statBadge}>
                    <span className={styles.statLabel}>Verified Priests</span>
                    <span className={styles.statValue}>124+</span>
                  </div>
                  <div className={styles.statBadge}>
                    <span className={styles.statLabel}>Daily Darshans</span>
                    <span className={styles.statValue}>450+</span>
                  </div>
                </div>
              </div>

              <div className={styles.sidebarSection} style={{ background: 'var(--primary)', color: 'white', border: 'none' }}>
                <h4 className={styles.sidebarTitle} style={{ color: 'white' }}>
                  <span className="material-icons-outlined">workspace_premium</span>
                  Temple Partner?
                </h4>
                <p style={{ fontSize: '0.8125rem', opacity: 0.9, marginBottom: '1rem', lineHeight: 1.5 }}>
                  Register your temple to provide AI-verified ritual experiences to thousands of devotees.
                </p>
                <button style={{ width: '100%', padding: '0.75rem', background: 'var(--accent-gold)', color: '#1a1a1a', border: 'none', borderRadius: '8px', fontWeight: 700, cursor: 'pointer', fontSize: '0.875rem' }}>
                  Apply Now
                </button>
              </div>

            </aside>

          </div>
        </div>
      )}

      {activeTab !== "profile" && activeTab !== "certificates" && activeTab !== "temples" && (
        <div className={styles.grid}>
        {/* ===== LEFT COLUMN ===== */}
        <div className={styles.leftCol}>

          {/* TAB: Book a Puja */}
          {activeTab === "book" && (
            <>
              <div className={styles.sectionHeader}>
                <h2>Available Pujas</h2>
                <p>Select a puja to book with an AI-verified, certified pandit.</p>
              </div>

              {loadingCatalog ? (
                <p style={{ padding: "2rem", textAlign: "center", color: "var(--outline)" }}>Loading puja catalog...</p>
              ) : pujaTypes.length === 0 ? (
                <div className={styles.emptyState}>
                  <span className="material-icons-outlined">temple_hindu</span>
                  <h3>No pujas available</h3>
                  <p>Check back later for new offerings.</p>
                </div>
              ) : (
                <>
                  <div className={styles.catalogGrid}>
                    {pujaTypes.slice(pujaPage * PUJAS_PER_PAGE, pujaPage * PUJAS_PER_PAGE + PUJAS_PER_PAGE).map((puja) => (
                      <PujaCard key={puja.id} puja={puja} icon={pujaIcons[puja.category] || "spa"} onBook={() => setBookingPuja(puja)} />
                    ))}
                  </div>

                  {/* Pagination */}
                  {Math.ceil(pujaTypes.length / PUJAS_PER_PAGE) > 1 && (
                    <div className={styles.pagination}>
                      <button
                        className={styles.pageArrow}
                        onClick={() => setPujaPage(p => Math.max(0, p - 1))}
                        disabled={pujaPage === 0}
                      >
                        <span className="material-icons-outlined">chevron_left</span>
                      </button>
                      {Array.from({ length: Math.ceil(pujaTypes.length / PUJAS_PER_PAGE) }).map((_, i) => (
                        <button
                          key={i}
                          className={`${styles.pageBtn} ${pujaPage === i ? styles.pageBtnActive : ""}`}
                          onClick={() => setPujaPage(i)}
                        >
                          {i + 1}
                        </button>
                      ))}
                      <button
                        className={styles.pageArrow}
                        onClick={() => setPujaPage(p => Math.min(Math.ceil(pujaTypes.length / PUJAS_PER_PAGE) - 1, p + 1))}
                        disabled={pujaPage === Math.ceil(pujaTypes.length / PUJAS_PER_PAGE) - 1}
                      >
                        <span className="material-icons-outlined">chevron_right</span>
                      </button>
                    </div>
                  )}
                </>
              )}
            </>
          )}

          {/* TAB: My Orders */}
          {activeTab === "orders" && (
            <>
              <div className={styles.sectionHeader}>
                <h2>Your Orders</h2>
                <p>Track the progress of all your booked pujas.</p>
              </div>

              {loadingOrders ? (
                <p style={{ padding: "2rem", textAlign: "center", color: "var(--outline)" }}>Loading orders...</p>
              ) : orders.length === 0 ? (
                <div className={styles.emptyState}>
                  <span className="material-icons-outlined">inbox</span>
                  <h3>No orders yet</h3>
                  <p>Head to &quot;Book a Puja&quot; to get started.</p>
                </div>
              ) : (
                <>
                  <div className={styles.orderListCard}>
                    {orders.map((o) => (
                      <div
                        key={o.order_id}
                        className={styles.orderRow}
                        onClick={() => handleSelectOrder(o)}
                        style={{ background: selectedOrder?.order_id === o.order_id ? "#faf8f6" : undefined }}
                      >
                        <div className={styles.orderRowLeft}>
                          <div className={styles.orderIcon}>
                            <span className="material-icons-outlined">spa</span>
                          </div>
                          <div className={styles.orderInfo}>
                            <div className={styles.orderName}>{o.puja_type}</div>
                            <div className={styles.orderMeta}>
                              {new Date(o.scheduled_time_utc).toLocaleDateString("en-IN", {
                                day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit",
                              })}
                            </div>
                            <div style={{ marginTop: '0.25rem', display: 'flex', alignItems: 'center', gap: '0.25rem', fontSize: '0.7rem', color: o.partner_name ? '#16A34A' : '#D97706', fontWeight: 600 }}>
                              <span className="material-icons-outlined" style={{ fontSize: '14px' }}>
                                {o.partner_name ? "person_check" : "hourglass_empty"}
                              </span>
                              {o.partner_name ? `Assigned to Pandit ${o.partner_name}` : "Finding available pandit..."}
                            </div>
                          </div>
                        </div>
                        <div className={`${styles.orderBadge} ${getStatusBadge(o.status)}`}>
                          {o.status.replace("_", " ").toUpperCase()}
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Selected Order Details */}
                  {selectedOrder && (
                    <>
                      {/* Checklist Section */}
                      {orderChecklist && orderChecklist.items?.length > 0 && (
                        <div className={styles.videoCard} style={{ marginTop: '1rem' }}>
                          <div className={styles.cardHeader}>
                            <h3>Puja Preparation Checklist</h3>
                            <span className={styles.badgeVerified}>
                              {orderChecklist.items.filter((i:any) => i && i.status !== 'needed').length}/{orderChecklist.items.filter(Boolean).length} Ready
                            </span>
                          </div>

                          <p style={{ fontSize: '0.8rem', color: 'var(--on-surface-variant)', marginBottom: '1rem' }}>
                            Mark items you already have to help your Pandit plan better.
                          </p>
                          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                            {orderChecklist.items.filter(Boolean).map((item: any) => (
                              <div key={item.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '0.75rem', background: 'var(--surface-container-low)', borderRadius: '8px', border: '1px solid var(--outline-variant)' }}>

                                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                                  <button
                                    onClick={() => handleToggleChecklistItem(item.id, item.status)}
                                    style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', display: 'flex', alignItems: 'center', color: item.status === 'already_has' ? 'var(--accent-saffron)' : 'var(--outline)' }}
                                  >
                                    <span className="material-icons-outlined">
                                      {item.status === 'already_has' ? 'check_circle' : item.status === 'not_applicable' ? 'remove_circle_outline' : 'radio_button_unchecked'}
                                    </span>
                                  </button>
                                  <div>
                                    <div style={{ fontWeight: 500, fontSize: '0.9rem', color: item.status !== 'needed' ? 'var(--on-surface-variant)' : 'var(--on-surface)', textDecoration: item.status === 'not_applicable' ? 'line-through' : 'none' }}>
                                      {item.item_name} {item.quantity && <span style={{ fontSize: '0.75rem', color: 'var(--outline)', marginLeft: '0.25rem' }}>({item.quantity})</span>}
                                    </div>
                                  </div>
                                </div>
                                {item.is_mandatory && <span style={{ fontSize: '0.65rem', background: '#FEF3C7', color: '#B45309', padding: '0.2rem 0.5rem', borderRadius: '4px', fontWeight: 600 }}>Required</span>}
                              </div>
                            ))}
                          </div>
                        </div>
                      )}

                      {(selectedOrder.status === "completed" || selectedOrder.status === "delivered") ? (
                        <>
                          <div style={{ display: 'grid', gridTemplateColumns: orderSteps.length > 0 ? '1fr 350px' : '1fr', gap: '1.5rem', alignItems: 'start' }}>
                            <div className={styles.videoCard} style={{ margin: 0 }}>
                              <div className={styles.cardHeader}>
                                <h3>AI-Generated Video Summary</h3>
                                <span className={styles.badgeVerified}>AI VERIFIED</span>
                              </div>
                              <div className={styles.videoPlaceholder} style={{ background: "black" }}>
                                {selectedOrder.video_url ? (
                                  <video 
                                    controls 
                                    style={{ width: "100%", height: "100%", borderRadius: 8 }} 
                                    src={selectedOrder.video_url} 
                                  />
                                ) : (
                                  <>
                                    <div className={styles.playIcon}>
                                      <span className="material-icons-outlined">play_arrow</span>
                                    </div>
                                    <div className={styles.videoTagsRow}>
                                      <span className={styles.vidTagDark}>AI Summary</span>
                                      {analysisData?.completenessScore && (
                                        <span className={styles.vidTagGreen}>Score: {analysisData.completenessScore}%</span>
                                      )}
                                    </div>
                                  </>
                                )}
                              </div>
                              <p className={styles.videoDesc} style={{ minHeight: 'auto' }}>
                                {analysisData?.insights || `Your ${selectedOrder.puja_type} was successfully completed and verified.`}
                              </p>
                              {analysisData?.checkpoints?.length > 0 && (
                                <div className={styles.highlightPills}>
                                  {analysisData.checkpoints.slice(0, 4).map((cp: any, i: number) => (
                                    <span key={i} className={styles.pill}>
                                      <span className="material-icons-outlined">location_on</span> {cp.name}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </div>

                            {orderSteps.length > 0 && (
                              <div className={styles.videoCard} style={{ margin: 0, maxHeight: '500px', overflowY: 'auto' }}>
                                <div className={styles.cardHeader}>
                                  <h3>Ritual Steps</h3>
                                  <span className="material-icons-outlined" style={{ fontSize: '18px', color: 'var(--accent-gold)' }}>history_edu</span>
                                </div>
                                <div className={styles.stepsTimeline} style={{ gap: '1rem' }}>
                                  {orderSteps.map((step, idx) => (
                                    <div key={idx} className={styles.stepItem}>
                                      <div className={styles.stepNumber} style={{ width: '22px', height: '22px', fontSize: '0.65rem' }}>{step.step_number}</div>
                                      <div className={styles.stepContent}>
                                        <div className={styles.stepTitle} style={{ fontSize: '0.85rem' }}>{step.instruction || step.name}</div>
                                        {step.mantra && <div style={{ fontSize: '0.7rem', color: 'var(--accent-gold)', fontStyle: 'italic', marginTop: '2px' }}>Mantra Included</div>}
                                      </div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>


                          <div ref={certificateRef} className={styles.certCard}>
                            <h3 className={styles.certCardTitle}>AI-Verified Completion Certificate</h3>
                            <div className={styles.certBody}>
                              {analysisData?.adminVerdict === "approved" && (
                                <span className={styles.certVerifiedStamp}>&#10003; VERIFIED</span>
                              )}
                              <div className={styles.certTop}>Certificate of Ritual Completion</div>
                              <h2>{selectedOrder.puja_type}</h2>
                              <p>Performed for <strong>{selectedOrder.customer_name || "You"}</strong></p>
                              
                              <div className={styles.certGrid}>
                                <div className={styles.certBlock}>
                                  <span className={styles.certLabel}>Date</span>
                                  <span className={styles.certVal}>
                                    {new Date(selectedOrder.scheduled_time_utc).toLocaleDateString()}
                                  </span>
                                </div>
                                <div className={styles.certBlock}>
                                  <span className={styles.certLabel}>Quality</span>
                                  <span className={styles.certValScore}>{analysisData?.completenessScore || 100}%</span>
                                </div>
                                <div className={styles.certBlock}>
                                  <span className={styles.certLabel}>Performed By</span>
                                  <span className={styles.certVal}>{selectedOrder.partner_name || "Temple Partner"}</span>
                                </div>
                              </div>

                              {/* QR Code Section */}
                              <div style={{ display: 'flex', justifyContent: 'center', margin: '2rem 0' }}>
                                <div style={{ background: 'white', padding: '8px', borderRadius: '8px' }}>
                                  <QRCodeCanvas 
                                    value={`${window.location.origin}/ritual/${selectedOrder.order_id}`}
                                    size={100}
                                    level="H"
                                    includeMargin={false}
                                  />
                                </div>
                              </div>
                              <p style={{ fontSize: '0.65rem', opacity: 0.6, textAlign: 'center', marginTop: '-1rem' }}>
                                Scan to verify ritual recording authenticity
                              </p>

                              <div className={styles.certActions}>
                                <button className={`btn btn-primary ${styles.downBtn}`} onClick={handleDownloadCertificate}>
                                  <span className="material-icons-outlined">download</span> Download PDF
                                </button>
                                <button className={`${styles.cancelBtn}`} onClick={() => handleRebook(selectedOrder)}>
                                  <span className="material-icons-outlined" style={{ fontSize: 16, verticalAlign: 'middle', marginRight: 4 }}>replay</span> Book Again
                                </button>
                              </div>
                            </div>
                          </div>

                          {/* Devotee Review */}
                          <div className={styles.videoCard}>
                            <div className={styles.cardHeader}>
                              <h3>Rate Your Experience</h3>
                            </div>
                            {existingReview ? (
                              <div className={styles.reviewCard} style={{ textAlign: 'center' }}>
                                <div className={styles.starsRow}>
                                  {[1, 2, 3, 4, 5].map(star => (
                                    <span key={star} className={`${styles.starBtn} ${star <= existingReview.rating ? styles.starBtnActive : ""}`}>★</span>
                                  ))}
                                </div>
                                {existingReview.review_text && (
                                  <p style={{ color: 'var(--on-surface-variant)', fontStyle: 'italic' }}>"{existingReview.review_text}"</p>
                                )}
                                <p style={{ fontSize: '0.75rem', color: 'var(--outline)', marginTop: 8 }}>Review submitted ✓</p>
                              </div>
                            ) : (
                              <div className={styles.reviewCard}>
                                <div className={styles.starsRow}>
                                  {[1, 2, 3, 4, 5].map(star => (
                                    <button
                                      key={star}
                                      onClick={() => setReviewRating(star)}
                                      className={`${styles.starBtn} ${star <= reviewRating ? styles.starBtnActive : ""}`}
                                    >
                                      ★
                                    </button>
                                  ))}
                                </div>
                                <textarea
                                  rows={2}
                                  placeholder="Share your experience (optional)..."
                                  value={reviewText}
                                  onChange={e => setReviewText(e.target.value)}
                                  className={styles.feedbackTextarea}
                                />
                                <button
                                  className={styles.submitBtn}
                                  onClick={handleSubmitReview}
                                  disabled={reviewRating < 1 || submittingReview}
                                  style={{ width: '100%', justifyContent: 'center' }}
                                >
                                  {submittingReview ? 'Submitting...' : (
                                    <><span className="material-icons-outlined">rate_review</span> Submit Review</>
                                  )}
                                </button>
                              </div>
                            )}
                          </div>
                        </>
                      ) : (
                        <div className={styles.videoCard} style={{ textAlign: "center", padding: "40px 20px" }}>
                          <span className="material-icons-outlined" style={{ fontSize: 48, color: "var(--accent-saffron)", marginBottom: 12, display: "block" }}>
                            hourglass_top
                          </span>
                          <h3 style={{ marginBottom: 8 }}>Order in Progress</h3>
                          <p style={{ fontWeight: 600, marginBottom: 4 }}>
                            {selectedOrder.puja_type} — {selectedOrder.status.replace("_", " ").toUpperCase()}
                          </p>
                          <p style={{ color: "#666", fontSize: "0.875rem", marginBottom: '1.5rem' }}>
                            Your AI-verified video summary and certificate will appear here once the ritual is completed.
                          </p>
                          
                        </div>
                      )}

                      {/* Ritual Steps & Guidance - Shared Section */}
                      {selectedOrder && (selectedOrder.status === 'confirmed' || selectedOrder.status === 'in_progress' || selectedOrder.status === 'completed' || selectedOrder.status === 'delivered') && orderSteps.length > 0 && (
                        <div className={styles.videoCard} style={{ marginTop: '1.5rem' }}>
                          <div className={styles.cardHeader}>
                            <h3>Ritual Steps & Guidance</h3>
                            <span className="material-icons-outlined" style={{ color: 'var(--accent-gold)' }}>auto_awesome</span>
                          </div>
                          <p style={{ fontSize: '0.8rem', color: 'var(--on-surface-variant)', marginBottom: '1.5rem' }}>
                            Follow the sequence of the ritual. Ask DivineAI if you need help understanding any step.
                          </p>
                          <div className={styles.stepsTimeline}>
                            {orderSteps.map((step, idx) => (
                              <div key={idx} className={styles.stepItem}>
                                <div className={styles.stepNumber}>{step.step_number}</div>
                                <div className={styles.stepContent}>
                                  <div className={styles.stepTitle}>{step.instruction || step.name}</div>
                                  {step.description && <div className={styles.stepDesc}>{step.description}</div>}
                                  {step.mantra && (
                                    <div className={styles.stepMantra}>
                                      <strong>Mantra:</strong> {typeof step.mantra === 'string' ? step.mantra : (step.mantra.raw || step.mantra.sans || step.mantra.trans)}
                                    </div>
                                  )}
                                </div>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </>
                  )}
                </>
              )}
            </>
          )}

          {/* TAB: Recommendations */}
          {activeTab === "recommendations" && (
            <>
              <div className={styles.sectionHeader}>
                <h2>Spiritual Recommendations</h2>
                <p>AI-curated suggestions based on your spiritual journey and past rituals.</p>
              </div>

              {loadingRecs ? (
                <p style={{ padding: "2rem", textAlign: "center", color: "var(--outline)" }}>Consulting the cosmos...</p>
              ) : recommendations.length === 0 && bundles.length === 0 && !aiAdvice ? (
                <div className={styles.emptyState}>
                  <span className="material-icons-outlined">auto_awesome</span>
                  <h3>No recommendations yet</h3>
                  <p>Book your first puja to get personalized suggestions.</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
                  
                  {/* AI Advice Section */}
                  {aiAdvice && (
                    <div style={{ background: 'var(--surface-container-low)', padding: '2rem', borderRadius: '1rem', border: '1px solid var(--outline-variant)' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', color: 'var(--accent-gold)' }}>
                        <span className="material-icons-outlined">auto_awesome</span>
                        <h3 style={{ fontSize: '1.2rem', fontFamily: 'var(--font-serif)' }}>AI Ritual Guidance</h3>
                      </div>
                      <p style={{ fontSize: '0.9rem', color: 'var(--on-surface-variant)', lineHeight: 1.6, marginBottom: '1rem' }}>
                        {aiAdvice.summary}
                      </p>
                      {aiAdvice.expert_tip && (
                        <div style={{ background: 'rgba(211, 165, 123, 0.1)', padding: '1rem', borderRadius: '0.5rem', borderLeft: '3px solid var(--accent-gold)' }}>
                          <span style={{ fontWeight: 600, color: 'var(--accent-gold)', fontSize: '0.8rem', display: 'block', marginBottom: '0.25rem' }}>EXPERT TIP</span>
                          <span style={{ fontSize: '0.85rem' }}>{aiAdvice.expert_tip}</span>
                        </div>
                      )}
                    </div>
                  )}

                  {/* Bundles Section */}
                  {bundles.length > 0 && (
                    <div>
                      <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem' }}>Recommended Kits for your Order</h3>
                      <div className={styles.recsGrid}>
                        {bundles.map((bundle, idx) => (
                          <div key={idx} className={styles.recCard} style={{ background: 'var(--surface)' }}>
                            <span className={styles.recCardBadge} style={{ background: 'var(--accent-saffron)', color: 'white' }}>
                              {(bundle.coverage_score * 100).toFixed(0)}% COVERAGE
                            </span>
                            <div className={styles.recCardName}>{bundle.bundle_name}</div>
                            <p className={styles.recCardReason}>
                              Contains: {bundle.matching_items.join(', ')}
                            </p>
                            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: '1rem' }}>
                              <span style={{ fontWeight: 600, color: 'var(--accent-gold)' }}>₹{bundle.price}</span>
                              <a href={bundle.source_url} target="_blank" rel="noreferrer" style={{ fontSize: '0.75rem', color: 'var(--primary)', textDecoration: 'underline' }}>View Kit</a>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Related Pujas Section */}
                  {recommendations.length > 0 && (
                    <div>
                      <h3 style={{ fontSize: '1.1rem', marginBottom: '1rem' }}>Related Ceremonies</h3>
                      <div className={styles.recsGrid}>
                        {recommendations.map((rec, idx) => (
                          <div
                            key={idx}
                            className={styles.recCard}
                            onClick={() => {
                              const match = pujaTypes.find(p => p.name === rec.recommended_puja || p.name === rec.name);
                              if (match) {
                                setBookingPuja(match);
                              }
                            }}
                          >
                            <span className={styles.recCardBadge}>
                              {rec.relevance_score ? `${(rec.relevance_score * 100).toFixed(0)}% MATCH` : "RECOMMENDED"}
                            </span>
                            <div className={styles.recCardName}>{rec.recommended_puja || rec.name}</div>
                            <p className={styles.recCardReason}>
                              {rec.recommendation_reason || rec.description || "A powerful ritual for spiritual growth."}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </div>

        {/* ===== RIGHT COLUMN ===== */}
        <div className={styles.rightCol}>
          {/* Chatbot */}
          <div className={styles.chatCard}>
              <div className={styles.chatHeader}>
                <span className="material-icons-outlined">auto_awesome</span>
                <h3>DivineAI Ritual Assistant</h3>
              </div>

              <div className={styles.chatSpace} ref={scrollRef}>
                {chatSummary && (
                  <div className={styles.summaryBox}>
                    <span className={styles.summaryLabel}>Session Summary</span>
                    {chatSummary}
                  </div>
                )}
                {chatMessages.map((msg, idx) => (
                  <div key={idx} className={`${styles.chatBubble} ${msg.role === "ai" ? styles.bubbleAi : styles.bubbleUser}`}>
                    {msg.role === "ai" && <span className={styles.summaryLabel} style={{ color: '#D3A57B', fontSize: '0.6rem' }}>DivineAI</span>}
                    {msg.text}
                  </div>
                ))}
                {chatLoading && (
                  <div className={styles.chatLoading}>
                    <span className="material-icons-outlined" style={{ fontSize: 14, animation: 'spin 2s linear infinite' }}>autorenew</span>
                    Consulting cosmic data...
                  </div>
                )}
              </div>

              <div className={styles.quickActions}>
                {["What's my status?", "Book a puja", "Recommend me"].map((q) => (
                  <button key={q} onClick={() => setChatInput(q)} className={styles.quickBtn}>
                    {q}
                  </button>
                ))}
              </div>

              <div className={styles.chatInputRow}>
                <input
                  type="text"
                  placeholder="Ask about your puja..."
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && handleSendMessage()}
                  className={styles.chatInput}
                />
                <button className={styles.sendBtn} onClick={handleSendMessage}>
                  <span className="material-icons-outlined">send</span>
                </button>
              </div>
            </div>

          {/* Status Tracker (when orders tab, and order is selected) */}
          {activeTab === "orders" && selectedOrder && (
            <div className={styles.statusCard}>
              <h3>Order Fulfillment Status</h3>
              <div className={styles.statusList}>
                {["scheduled", "confirmed", "in_progress", "completed"].map((step, i) => {
                  const statuses = ["scheduled", "confirmed", "in_progress", "completed"];
                  const currentIndex = statuses.indexOf(selectedOrder.status) !== -1
                    ? statuses.indexOf(selectedOrder.status)
                    : -1;
                  const isPast = i <= currentIndex;
                  const isCurrent = i === currentIndex;

                  return (
                    <div key={i} className={styles.statusItem} style={{ opacity: isPast ? 1 : 0.4 }}>
                      <div
                        className={styles.statusIconWrap}
                        style={{
                          background: isCurrent ? "var(--primary)" : isPast ? "#dcfce7" : "#f3f4f6",
                          color: isCurrent ? "white" : isPast ? "#16a34a" : "#9ca3af",
                        }}
                      >
                        {isPast ? (
                          <span className="material-icons-outlined">check</span>
                        ) : (
                          <span className="material-icons-outlined">hourglass_empty</span>
                        )}
                      </div>
                      <span>{step.replace("_", " ").toUpperCase()}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Quick Stats (when on book tab) */}
          {activeTab === "book" && (
            <div className={styles.statusCard}>
              <h3>Your Spiritual Journey</h3>
              <div className={styles.statusList}>
                <div className={styles.statusItem}>
                  <div className={styles.statusIconWrap} style={{ background: "#E8F5E9", color: "#2E7D32" }}>
                    <span className="material-icons-outlined">check</span>
                  </div>
                  <span>{orders.filter(o => o.status === "completed").length} Completed</span>
                </div>
                <div className={styles.statusItem}>
                  <div className={styles.statusIconWrap} style={{ background: "#FEF3C7", color: "#92400E" }}>
                    <span className="material-icons-outlined">schedule</span>
                  </div>
                  <span>{orders.filter(o => ["scheduled", "confirmed", "in_progress"].includes(o.status)).length} In Progress</span>
                </div>
                <div className={styles.statusItem}>
                  <div className={styles.statusIconWrap} style={{ background: "#E0E7FF", color: "#3730A3" }}>
                    <span className="material-icons-outlined">temple_hindu</span>
                  </div>
                  <span>{pujaTypes.length} Available Pujas</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      )}

      {/* ===== BOOKING MODAL ===== */}
      {bookingPuja && (
        <div className={styles.modalOverlay} onClick={() => setBookingPuja(null)}>
          <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
            <h2 className={styles.modalTitle}>Book {bookingPuja.name}</h2>
            <p className={styles.modalSubtitle}>
              {bookingPuja.category} • ~{bookingPuja.default_duration_min} minutes
              {bookingPuja.deity && ` • Deity: ${bookingPuja.deity}`}
            </p>

            {/* Muhurat Suggestions */}
            {muhuratSlots.length > 0 && (
              <div className={styles.muhuratSection}>
                <div className={styles.muhuratHeader}>
                  <span className="material-icons-outlined">stars</span>
                  Auspicious Times (Muhurat)
                </div>
                <div className={styles.muhuratGrid}>
                  {muhuratSlots.slice(0, 5).map((m: any, idx: number) => (
                    <button
                      key={idx}
                      type="button"
                      className={styles.muhuratChip}
                      onClick={() => {
                        const dateStr = m.date + 'T' + m.time_start;
                        setBookingForm({ ...bookingForm, scheduled_time: dateStr });
                      }}
                    >
                      <div className={styles.muhuratChipTime}>
                        {new Date(m.date).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })} • {m.time_start}–{m.time_end}
                      </div>
                      <div className={styles.muhuratChipDetails}>
                        {m.tithi} • {m.nakshatra}
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className={styles.formGroup}>
              <label>Scheduled Date & Time *</label>
              <input
                type="datetime-local"
                value={bookingForm.scheduled_time}
                min={getMinDateTime()}
                onChange={(e) => setBookingForm({ ...bookingForm, scheduled_time: e.target.value })}
              />
            </div>

            <div className={styles.formRow}>
              <div className={styles.formGroup}>
                <label>Gotra</label>
                <input
                  type="text"
                  placeholder="e.g. Kashyapa"
                  value={bookingForm.gotra}
                  onChange={(e) => setBookingForm({ ...bookingForm, gotra: e.target.value })}
                />
              </div>
              <div className={styles.formGroup}>
                <label>Nakshatra</label>
                <input
                  type="text"
                  placeholder="e.g. Ashwini"
                  value={bookingForm.nakshatra}
                  onChange={(e) => setBookingForm({ ...bookingForm, nakshatra: e.target.value })}
                />
              </div>
            </div>

            <div className={styles.formRow}>
              <div className={styles.formGroup}>
                <label>Language</label>
                <select
                  value={bookingForm.language}
                  onChange={(e) => setBookingForm({ ...bookingForm, language: e.target.value })}
                >
                  <option value="hi">Hindi</option>
                  <option value="sa">Sanskrit</option>
                  <option value="en">English</option>
                  <option value="ta">Tamil</option>
                  <option value="te">Telugu</option>
                  <option value="mr">Marathi</option>
                  <option value="bn">Bengali</option>
                  <option value="kn">Kannada</option>
                </select>
              </div>
              <div className={styles.formGroup}>
                <label>Occasion</label>
                <input
                  type="text"
                  placeholder="e.g. Birthday, Recovery"
                  value={bookingForm.occasion}
                  onChange={(e) => setBookingForm({ ...bookingForm, occasion: e.target.value })}
                />
              </div>
            </div>

            <div className={styles.formGroup}>
              <label>Sankalp Text</label>
              <textarea
                rows={2}
                placeholder="Enter the sankalp details (devotee name, purpose)..."
                value={bookingForm.sankalp_text}
                onChange={(e) => setBookingForm({ ...bookingForm, sankalp_text: e.target.value })}
              />
            </div>

            <div className={styles.formGroup}>
              <label>Special Instructions</label>
              <textarea
                rows={2}
                placeholder="Any specific mantras, dedications, or requests..."
                value={bookingForm.special_instructions}
                onChange={(e) => setBookingForm({ ...bookingForm, special_instructions: e.target.value })}
              />
            </div>

            <div className={styles.modalActions}>
              <button className={styles.cancelBtn} onClick={() => setBookingPuja(null)}>
                Cancel
              </button>
              <button
                className={styles.submitBtn}
                onClick={handleBookPuja}
                disabled={!bookingForm.scheduled_time || submitting}
              >
                {submitting ? "Booking..." : (
                  <>
                    <span className="material-icons-outlined">book_online</span>
                    Confirm Booking
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Success Toast */}
      {successMsg && (
        <div className={styles.successToast}>
          <span className="material-icons-outlined">check_circle</span>
          {successMsg}
        </div>
      )}
    </div>
  );
}

export default function CustomerPortalPage() {
  return (
    <Suspense fallback={<div className={styles.loader}>Loading Devotee Portal...</div>}>
      <CustomerPortalContent />
    </Suspense>
  );
}
