"use client";
import { useEffect, useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import styles from "./order.module.css";
import Link from "next/link";
import { api } from "../../lib/api";
import { format } from "date-fns";

import { useAuth } from "../../context/AuthContext";

interface Order {
  order_id: string;
  puja_type: string;
  status: string;
  recording_status?: string;
  scheduled_time_utc: string;
  customer_name: string;
  partner_name: string;
  partner_id: string;
  customer_id: string;
  gotra: string;
  sankalp_text: string;
  nakshatra: string;
  birth_date: string;
  birth_place: string;
  priority: string;
}

interface RitualStep {
  step_number: number;
  instruction: string;
  description?: string;
  mantra?: any;
  substeps?: any;
  is_completed?: boolean;
}

interface SamagriItem {
  id: string;
  item_name: string;
  quantity: string;
  is_mandatory: boolean;
  status: "needed" | "already_has" | "not_applicable";
}

interface Vendor {
  id: string;
  full_name: string;
  phone: string;
}

function OrderDetailContent() {
  const { user } = useAuth();
  const searchParams = useSearchParams();
  const id = searchParams.get("id");
  const [order, setOrder] = useState<Order | null>(null);
  const [steps, setSteps] = useState<RitualStep[]>([]);
  const [samagri, setSamagri] = useState<SamagriItem[]>([]);
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [selectedVendorId, setSelectedVendorId] = useState("");
  const [loading, setLoading] = useState(true);
  const [checkedSteps, setCheckedSteps] = useState<number[]>([]);
  const [fulfillmentResult, setFulfillmentResult] = useState<{ message: string } | null>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [isSavingFlow, setIsSavingFlow] = useState(false);
  const [draggedItemIndex, setDraggedItemIndex] = useState<number | null>(null);
  const [isStepWiseMode, setIsStepWiseMode] = useState(false);
  const [activeStepUpload, setActiveStepUpload] = useState<number | null>(null);

  useEffect(() => {
    if (!id) return;

    const fetchData = async () => {
      setLoading(true);
      try {
        const orderRes = await api.get(`/orders/${id}`);
        if (orderRes.success) setOrder(orderRes.data);

        try {
          const stepsRes = await api.get(`/guidance/rituals/order/${id}`);
          if (stepsRes.success) setSteps(stepsRes.data.steps || []);
        } catch (stepErr) { console.warn("No steps found."); }

        if (user?.role === 'partner') {
          try {
             const samagriRes = await api.get(`/guidance/checklist/${id}`);
             if (samagriRes.success) setSamagri(samagriRes.data.items || []);
          } catch (samagriErr) { console.warn("No checklist generated for this puja type."); }
        }

        if (user?.role === 'admin' || (orderRes.success && user?.id === orderRes.data.customer_id)) {
          try {
            const vendorsRes = await api.get('/auth/vendors');
            if (vendorsRes.success) setVendors(vendorsRes.data);
          } catch (vendorErr) { console.warn("Failed to fetch vendors."); }
        }
      } catch (error) {
        console.error("Critical Order detail fetch failed:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchData();

    // Set up SSE for tracking async video embedding
    const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000";
    const sse = new EventSource(`${apiUrl}/orders/${id}/embedding-updates`);
    
    sse.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data);
        if (data.status === 'duplicate_detected') {
          alert("🚨 DUPLICATE DETECTED! The uploaded video matches an existing ritual.");
          setOrder(prev => prev ? { ...prev, recording_status: 'duplicate_detected' } : prev);
        } else if (data.status === 'verified') {
          alert("✅ Video processing completed and verified! No duplicates found.");
          setOrder(prev => prev ? { ...prev, recording_status: 'verified' } : prev);
        } else if (data.status === 'failed') {
          alert("❌ Video processing failed: " + data.error);
          setOrder(prev => prev ? { ...prev, recording_status: 'failed' } : prev);
        }
      } catch (e) {
        // Ignore JSON parse errors (like ping)
      }
    };
    
    return () => sse.close();
  }, [id, user]);

  const toggleStep = (index: number) => {
    setCheckedSteps(prev => prev.includes(index) ? prev.filter(s => s !== index) : [...prev, index]);
  };

  const handleDragStart = (index: number) => setDraggedItemIndex(index);
  
  const handleDragOver = (e: React.DragEvent, index: number) => {
    e.preventDefault();
    if (draggedItemIndex === null || draggedItemIndex === index) return;
    const updatedSteps = [...steps];
    const draggedItem = updatedSteps[draggedItemIndex];
    updatedSteps.splice(draggedItemIndex, 1);
    updatedSteps.splice(index, 0, draggedItem);
    setSteps(updatedSteps);
    setDraggedItemIndex(index);
  };

  const handleDragEnd = () => setDraggedItemIndex(null);

  const addNewStep = () => {
     setSteps([...steps, { step_number: steps.length + 1, instruction: "New Custom Procedure", description: "" }]);
  };

  const deleteStep = (index: number) => {
     setSteps(steps.filter((_, i) => i !== index));
  };

  const updateStepText = (index: number, key: 'instruction' | 'description', val: string) => {
     const next = [...steps];
     next[index][key] = val;
     setSteps(next);
  };

  const saveCustomFlow = async () => {
    setIsSavingFlow(true);
    try {
      await api.patch(`/guidance/rituals/order/${id}/steps`, { steps });
      alert("Custom step sequence explicitly saved and mapped to this unique order!");
    } catch(e) {
      console.error(e);
      alert("Failed to explicitly override the execution flow.");
    } finally {
      setIsSavingFlow(false);
    }
  };

  const handleSamagriToggle = async (itemId: string, currentStatus: string) => {
    const newStatus = currentStatus === 'already_has' ? 'needed' : 'already_has';
    try {
      const res = await api.patch(`/guidance/checklist/items/${itemId}`, { status: newStatus });
      if (res.success) {
        setSamagri(prev => prev.map(item => item.id === itemId ? { ...item, status: newStatus } : item));
      }
    } catch (error) {
      console.error("Failed to update samagri status:", error);
    }
  };

  const handleRequestFulfillment = async () => {
    if (!selectedVendorId) return alert("Please select a vendor first.");
    try {
      const res = await api.post(`/guidance/fulfillment/${id}/notify`, { vendorId: selectedVendorId });
      if (res.success) {
        setFulfillmentResult({ message: res.data.whatsapp_message });
        alert("Fulfillment request sent to vendor!");
      }
    } catch (error) {
      console.error("Fulfillment request failed:", error);
    }
  };

  const handleUploadClick = () => {
    const input = document.getElementById("ritual-upload") as HTMLInputElement;
    input?.click();
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !id) return;

    setIsUploading(true);
    const formData = new FormData();
    formData.append("video", file);

    try {
      const res = await api.upload(`/orders/${id}/upload`, formData);
      if (res.success) {
        setOrder(res.data);
        alert("Ritual recording uploaded successfully! Ritual marked as COMPLETED.");
      }
    } catch (error: any) {
      console.error("Upload failed:", error);
      alert(error?.message || "Failed to upload recording.");
    } finally {
      setIsUploading(false);
    }
  };

  if (loading) return <div className={styles.page} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Loading Sanctuary Context...</div>;
  if (!order) return <div className={styles.page}>Order not found.</div>;

  const isCustomerOrAdmin = user?.role === 'admin' || user?.id === order.customer_id;
  const isPartner = user?.role === 'partner' && user?.id === order.partner_id;
  const hasNeededItems = samagri.some(i => i?.status === 'needed');

  return (
    <div className={styles.page}>
      
      <div className={styles.header}>
        <div className={styles.headerTop}>
          <div className={styles.headerMeta}>
              ORDER #{order.order_id.substring(0, 8).toUpperCase()} &nbsp;&bull;&nbsp; PRIORITY: {order.priority.toUpperCase()}
           </div>
         </div>
        <h1 className={styles.title}>{order.puja_type}</h1>
        <div className={styles.headerTagsRow}>
           <div className={styles.tagsGroup}>
             <span className={styles.tagPriority}>{order.status.toUpperCase()}</span>
             {order.recording_status === 'duplicate_detected' && (
               <span style={{ padding: '0.4rem 0.8rem', background: '#D32F2F', color: '#fff', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.05em' }}>
                 DUPLICATE VIDEO DETECTED
               </span>
             )}
             {order.recording_status === 'verified' && (
               <span style={{ padding: '0.4rem 0.8rem', background: '#2E7D32', color: '#fff', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.05em' }}>
                 VERIFIED UNIQUE
               </span>
             )}
             {order.recording_status === 'uploaded' && (
               <span style={{ padding: '0.4rem 0.8rem', background: 'var(--muted)', color: 'var(--on-surface-variant)', border: '1px solid var(--outline)', borderRadius: '4px', fontSize: '0.75rem', fontWeight: 700, letterSpacing: '0.05em' }}>
                 PROCESSING VIDEO
               </span>
             )}
             {!order.recording_status && (
               <span className={styles.tagAwaiting}>AWAITING EXECUTION</span>
             )}
           </div>
           <div className={styles.langGroup}>
             <span className={styles.langLabel}>LANGUAGE:</span>
             <span className={styles.langActive}>HI</span>
             <span className={styles.lang}>SAN</span>
             <span className={styles.lang}>EN</span>
           </div>
        </div>
      </div>

      <div className={styles.mainGrid}>
        
        {/* Left Column */}
        <div className={styles.leftCol}>
          
          <div className={styles.infoRow}>
            <div className={styles.devoteeCard}>
               <h3 className={styles.cardSectionTitle}>DEVOTEE INFORMATION</h3>
               <div className={styles.infoGrid}>
                 <div>
                   <span className={styles.infoLabel}>FULL NAME</span>
                   <span className={styles.infoVal}>{order.customer_name}</span>
                 </div>
                 <div>
                   <span className={styles.infoLabel}>GOTRA</span>
                   <span className={styles.infoVal}>{order.gotra || "Not Specified"}</span>
                 </div>
               </div>
               <div className={styles.sankalpBlock}>
                 <span className={styles.infoLabel}>SANKALP (INTENTION)</span>
                 <p className={styles.sankalpText}>
                   {order.sankalp_text || "General wellbeing and spiritual prosperity."}
                 </p>
               </div>
            </div>

            <div className={styles.celestialCard}>
              <h3 className={styles.cardSectionTitle}>CELESTIAL<br/>ALIGNMENT</h3>
              <div className={styles.celestialData}>
                <span className={styles.infoLabel}>NAKSHATRA</span>
                <span className={styles.infoVal}>{order.nakshatra || "Analyzing..."}</span>
              </div>
              <div className={styles.celestialData}>
                <span className={styles.infoLabel}>BIRTH DETAILS</span>
                <span className={styles.infoValSmall}>
                  {order.birth_date ? format(new Date(order.birth_date), "dd MMM yyyy") : "N/A"}<br/>
                  {order.birth_place || "Varanasi, UP"}
                </span>
              </div>
            </div>
          </div>

          <div className={styles.flowCard}>
             <div className={styles.flowHeader} style={{ alignItems: 'flex-start' }}>
               <div>
                 <h2 className={styles.flowTitle}>Ritual Execution Flow</h2>
                 <p className={styles.flowSubtitle} style={{ marginTop: '4px' }}>Interactive Builder: Drag to reorder, click to edit inline.</p>
               </div>
               {isPartner && (
                 <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', justifyContent: 'flex-end', marginLeft: 'auto' }}>
                   <button className="btn" onClick={addNewStep} style={{ background: 'transparent', border: '1px solid var(--outline)', fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}>+ NEW STEP</button>
                   <button className="btn btn-primary" onClick={saveCustomFlow} disabled={isSavingFlow} style={{ fontSize: '0.75rem', padding: '0.25rem 0.5rem' }}>
                     {isSavingFlow ? "SAVING..." : "SAVE FLOW"}
                   </button>
                 </div>
               )}
             </div>

             <div className={styles.checklist}>
               {steps.map((step, idx) => (
                 <div 
                   key={idx} 
                   className={styles.checkItem}
                   draggable={isPartner}
                   onDragStart={() => handleDragStart(idx)}
                   onDragOver={(e) => handleDragOver(e, idx)}
                   onDragEnd={handleDragEnd}
                   style={{ cursor: isPartner ? 'grab' : 'default', opacity: draggedItemIndex === idx ? 0.5 : 1, transition: 'all 0.2s', borderLeft: '4px solid transparent' }}
                 >
                   <div style={{ display: 'flex', flexDirection: 'column', gap: '0.25rem', alignItems: 'center', color: 'var(--outline)' }}>
                     {isPartner && <span className="material-icons-outlined" style={{ fontSize: '1rem', cursor: 'grab' }}>drag_indicator</span>}
                     <div className={styles.stepNumWrap} style={{ margin: 0, width: '26px', height: '26px', fontSize: '0.75rem' }}>
                       <span className={styles.stepNum}>{idx + 1}</span>
                     </div>
                   </div>

                   <div className={styles.stepContent} style={{ flex: 1 }}>
                     {isPartner ? (
                       <>
                         <input 
                           value={step.instruction} 
                           onChange={(e) => updateStepText(idx, 'instruction', e.target.value)}
                           style={{ background: 'transparent', border: 'none', borderBottom: '1px dashed var(--outline)', fontWeight: 700, fontSize: '0.9rem', width: '100%', outline: 'none', color: 'var(--on-surface)' }}
                           placeholder="Step Name"
                         />
                         <textarea 
                           value={step.description || ""}
                           onChange={(e) => updateStepText(idx, 'description', e.target.value)}
                           placeholder="Add specific instructions..."
                           style={{ background: 'transparent', border: 'none', fontSize: '0.8rem', width: '100%', outline: 'none', color: 'var(--on-surface-variant)', resize: 'none', minHeight: '1.5rem', marginTop: '4px' }}
                         />
                       </>
                     ) : (
                       <>
                         <h4>{step.instruction}</h4>
                         {step.description && <p>{step.description}</p>}
                       </>
                     )}
                     
                     {step.mantra && (
                       <div style={{ background: 'var(--muted)', padding: '0.75rem', borderRadius: '6px', marginTop: '0.5rem', fontSize: '0.85rem', fontFamily: 'var(--font-serif)', borderLeft: '3px solid var(--accent-gold)' }}>
                         <span style={{ color: 'var(--accent-gold)', fontWeight: 600, display: 'block', marginBottom: '4px', fontFamily: 'var(--font-sans)', fontSize: '0.65rem', textTransform: 'uppercase', letterSpacing: '0.05em' }}>SACRED MANTRA / श्लोक</span>
                         {typeof step.mantra === 'string' ? (JSON.parse(step.mantra).raw || JSON.parse(step.mantra).sans || JSON.parse(step.mantra).trans) : (step.mantra.raw || step.mantra.sans || step.mantra.trans)}
                       </div>
                     )}
                     
                     {step.substeps && (
                        <div style={{ marginTop: '0.5rem', paddingLeft: '0.5rem', borderLeft: '2px solid var(--outline)' }}>
                          {(typeof step.substeps === 'string' ? JSON.parse(step.substeps) : step.substeps).map((sub: any, sIdx: number) => (
                             <p key={sIdx} style={{ fontSize: '0.75rem', color: 'var(--on-surface-variant)', marginBottom: '4px' }}>• {sub.name}</p>
                          ))}
                        </div>
                     )}
                   </div>
                   
                   {isStepWiseMode && (
                     <div style={{ marginLeft: '1rem', display: 'flex', alignItems: 'center' }}>
                       <button 
                         className="btn" 
                         style={{ fontSize: '0.65rem', padding: '0.4rem 0.6rem', background: 'var(--muted)', border: '1px solid var(--outline)', display: 'flex', alignItems: 'center', gap: '4px' }}
                         onClick={() => alert(`Recording for step ${idx + 1}...`)}
                       >
                         <span className="material-icons-outlined" style={{ fontSize: '0.9rem' }}>videocam</span>
                         RECORD
                       </button>
                     </div>
                   )}

                   <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                     <div className={checkedSteps.includes(idx) ? styles.checkDone : styles.checkEmpty} onClick={() => toggleStep(idx)} style={{ cursor: 'pointer' }}>
                       {checkedSteps.includes(idx) ? <span className="material-icons-outlined">check_circle</span> : <div className={styles.circle}></div>}
                     </div>
                     {isPartner && (
                       <span className="material-icons-outlined" onClick={() => deleteStep(idx)} style={{ fontSize: '1.25rem', color: '#D32F2F', cursor: 'pointer', padding: '0.5rem', opacity: 0.7 }}>delete_outline</span>
                     )}
                   </div>
                 </div>
               ))}
               
               {steps.length === 0 && (
                 <p style={{ padding: '1.5rem', color: 'var(--secondary)', fontSize: '0.875rem', textAlign: 'center' }}>No steps initialized. Add new steps to build the ritual timeline.</p>
               )}
             </div>
          </div>

          {/* Samagri Checklist Section */}
          <div className={styles.flowCard} style={{ marginTop: '2rem' }}>
             <div className={styles.flowHeader}>
               <div>
                 <h2 className={styles.flowTitle}>Samagri & Preparations</h2>
                 <p className={styles.flowSubtitle}>Verify resources before starting</p>
               </div>
               <span className="material-icons-outlined">inventory_2</span>
             </div>

             <div className={styles.checklist}>
               {samagri.length === 0 ? (
                 <p style={{ padding: '1rem', color: 'var(--secondary)', fontSize: '0.875rem' }}>No samagri items listed for this puja.</p>
               ) : (
                 samagri.filter(Boolean).map((item) => (
                   <div key={item.id} className={styles.checkItem} onClick={() => handleSamagriToggle(item.id, item.status)} style={{ cursor: 'pointer' }}>
                     <div className={styles.stepNumWrap}>
                        <span className="material-icons-outlined" style={{ fontSize: '1rem', color: item.is_mandatory ? 'var(--accent-gold)' : 'var(--outline)' }}>
                          {item.is_mandatory ? 'star' : 'radio_button_unchecked'}
                        </span>
                     </div>
                     <div className={styles.stepContent}>
                       <h4>{item.item_name}</h4>
                       <p>Quantity Required: {item.quantity}</p>
                     </div>
                     <div className={item.status === 'already_has' ? styles.checkDone : styles.checkEmpty}>
                       {item.status === 'already_has' ? (
                          <span className="material-icons-outlined">check_circle</span>
                       ) : (
                          <div className={styles.circle}></div>
                       )}
                     </div>
                   </div>
                 ))
               )}
             </div>

             {isCustomerOrAdmin && hasNeededItems && (
               <div style={{ padding: '1.5rem', borderTop: '1px solid var(--outline)', background: 'var(--muted)', borderRadius: '0 0 12px 12px' }}>
                 <h4 style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--secondary)', marginBottom: '0.5rem', textTransform: 'uppercase' }}>Fulfillment Request</h4>
                 <div style={{ display: 'flex', gap: '1rem' }}>
                   <select 
                     className="input" 
                     style={{ flex: 1 }}
                     value={selectedVendorId}
                     onChange={(e) => setSelectedVendorId(e.target.value)}
                   >
                     <option value="">Select a Delivery Vendor</option>
                     {vendors.map(v => (
                       <option key={v.id} value={v.id}>{v.full_name} ({v.phone})</option>
                     ))}
                   </select>
                   <button className="btn btn-primary" onClick={handleRequestFulfillment}>
                     REQUEST DELIVERY
                   </button>
                 </div>
               </div>
             )}
          </div>

          {fulfillmentResult && (
            <div className={styles.flowCard} style={{ marginTop: '2rem', border: '1px solid var(--accent-gold)' }}>
               <div className={styles.flowHeader}>
                 <div>
                   <h2 className={styles.flowTitle} style={{ color: 'var(--accent-gold)' }}>Vendor WhatsApp Message</h2>
                   <p className={styles.flowSubtitle}>AI-Generated fulfillment notification</p>
                 </div>
                 <span className="material-icons-outlined" style={{ color: 'var(--accent-gold)' }}>chat</span>
               </div>
               <div style={{ padding: '1.5rem', background: '#FFFDF5', borderRadius: '0 0 12px 12px' }}>
                 <pre style={{ whiteSpace: 'pre-wrap', fontFamily: 'inherit', fontSize: '0.875rem', color: '#5D4037' }}>
                   {fulfillmentResult.message}
                 </pre>
                 <button className="btn btn-secondary" style={{ marginTop: '1rem', width: '100%' }} onClick={() => setFulfillmentResult(null)}>
                   DISMISS
                 </button>
               </div>
            </div>
          )}

        </div>

        {/* Right Column */}
        <div className={styles.rightCol}>
           
           <div className={styles.specsCard}>
             <h3 className={styles.specsTitle}>DELIVERABLE SPECS</h3>
             
             <div className={styles.specList}>
               <div className={styles.specItem}>
                 <span className="material-icons-outlined">movie</span>
                 <div className={styles.specText}>
                   <h4>Video Format</h4>
                   <p>MP4, 4K Resolution (min 1080p)</p>
                 </div>
               </div>
               <div className={styles.specItem}>
                 <span className="material-icons-outlined">timer</span>
                 <div className={styles.specText}>
                   <h4>Duration</h4>
                   <p>12–15 Minutes Highlights</p>
                 </div>
               </div>
               <div className={styles.specItem}>
                 <span className="material-icons-outlined">camera_alt</span>
                 <div className={styles.specText}>
                   <h4>Imagery</h4>
                   <p>5 High-Res Ritual Frames</p>
                 </div>
               </div>
             </div>

             <input 
               type="file" 
               id="ritual-upload" 
               style={{ display: 'none' }} 
               accept="video/*" 
               onChange={handleFileChange}
             />
             <button 
               className={styles.uploadBtn} 
               onClick={handleUploadClick}
               disabled={isUploading}
             >
               <span className="material-icons-outlined">cloud_upload</span>
               {isUploading ? "UPLOADING..." : "Begin Continuous Upload"}
             </button>
             <button 
               className={styles.uploadBtn} 
               onClick={() => setIsStepWiseMode(!isStepWiseMode)}
               style={{ background: isStepWiseMode ? 'var(--accent-gold)' : 'transparent', border: '1px solid var(--outline)', color: isStepWiseMode ? '#1a1a1a' : '#ffffff', marginTop: '0.5rem' }}
             >
               <span className="material-icons-outlined text-white">{isStepWiseMode ? "close" : "playlist_add_check"}</span>
               {isStepWiseMode ? "Cancel Step-wise" : "Record Step-wise"}
             </button>
           </div>

           <div className={styles.rejectionCard}>
             <div className={styles.rejHeader}>
               <span className="material-icons-outlined">warning</span>
               <h3>REJECTION TRIGGERS</h3>
             </div>
             <ul className={styles.rejList}>
               <li>Incorrect pronunciation of Gotra or Devotee Name.</li>
               <li>Visual presence of modern electronics (phones/watches) on the altar.</li>
               <li>Audio levels peaking or wind noise during Mantra recitation.</li>
             </ul>
             <button className={styles.ghostBtn}>
               FLAG ORDER FOR REVIEW
             </button>
           </div>

           <div className={styles.referenceFootage}>
             <span className={styles.refBadge}>REFERENCE FOOTAGE</span>
           </div>

        </div>

      </div>

    </div>
  );
}

export default function OrderDetailPage() {
  return (
    <Suspense fallback={<div>Loading Sanctuary Context...</div>}>
      <OrderDetailContent />
    </Suspense>
  );
}
