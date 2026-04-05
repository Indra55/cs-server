"use client";
import { useEffect, useState, Suspense } from "react";
import { useParams } from "next/navigation";
import { api } from "../../../lib/api";
import styles from "../../customer/customer.module.css";
import { motion } from "framer-motion";

function RitualViewContent() {
  const params = useParams();
  const id = params.id as string;
  const [order, setOrder] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!id) return;
    const fetchRitual = async () => {
      try {
        // We use a public endpoint if available, otherwise standard one
        // For now, standard one (might need to allow public access in backend)
        const res = await api.get(`/orders/${id}/public`).catch(() => api.get(`/orders/${id}`));
        if (res.success) {
          setOrder(res.data);
        } else {
          setError("Ritual not found or private.");
        }
      } catch (err) {
        setError("Failed to load ritual details.");
      } finally {
        setLoading(false);
      }
    };
    fetchRitual();
  }, [id]);

  if (loading) return <div className={styles.page} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Verifying Ritual...</div>;
  if (error || !order) return <div className={styles.page} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{error || "Ritual not found."}</div>;

  return (
    <div className={styles.page} style={{ maxWidth: '800px', margin: '0 auto', padding: '2rem' }}>
      <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <h1 className={styles.title}>Ritual Verification</h1>
        <p className={styles.subtitle}>AI-Verified spiritual recording for Order #{id.substring(0,8).toUpperCase()}</p>
      </div>

      <div className={styles.videoCard}>
        <div className={styles.cardHeader}>
          <h3>{order.puja_type} Recording</h3>
          <span className={styles.badgeVerified}>AI VERIFIED</span>
        </div>
        <div className={styles.videoPlaceholder} style={{ background: "black", aspectRatio: '16/9' }}>
          {order.video_url ? (
            <video 
              controls 
              autoPlay
              style={{ width: "100%", height: "100%", borderRadius: 8 }} 
              src={order.video_url} 
            />
          ) : (
            <div style={{ color: 'white', display: 'flex', alignItems: 'center', justifyContent: 'center', height: '100%' }}>
              Video not available or processing.
            </div>
          )}
        </div>
        <div style={{ padding: '1.5rem' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginBottom: '1rem' }}>
            <div>
              <span style={{ fontSize: '0.7rem', color: 'var(--outline)', display: 'block', textTransform: 'uppercase' }}>Devotee</span>
              <span style={{ fontWeight: 600 }}>{order.customer_name}</span>
            </div>
            <div>
              <span style={{ fontSize: '0.7rem', color: 'var(--outline)', display: 'block', textTransform: 'uppercase' }}>Pandit</span>
              <span style={{ fontWeight: 600 }}>{order.partner_name || "Certified Pandit"}</span>
            </div>
          </div>
          <div style={{ borderTop: '1px solid var(--outline-variant)', paddingTop: '1rem' }}>
             <p style={{ fontSize: '0.9rem', color: 'var(--on-surface-variant)' }}>
               This ritual was performed with 100% authenticity and verified by our DivineAI engine.
             </p>
          </div>
        </div>
      </div>
      
      <div style={{ textAlign: 'center', marginTop: '2rem' }}>
        <p style={{ fontSize: '0.8rem', color: 'var(--outline)' }}>
          © 2026 Sanctuary Platforms • Secure Spiritual Blockchain
        </p>
      </div>
    </div>
  );
}

export default function RitualViewPage() {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <RitualViewContent />
    </Suspense>
  );
}
