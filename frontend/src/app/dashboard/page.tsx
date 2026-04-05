"use client";
import { useEffect, useState } from "react";
import styles from "./dashboard.module.css";
import Link from "next/link";
import { useAuth } from "../../context/AuthContext";
import { api } from "../../lib/api";
import { format, isWithinInterval, addDays, startOfToday, parseISO, isSameDay, startOfMonth, endOfMonth } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";

interface Order {
  order_id: string;
  puja_type: string;
  status: string;
  scheduled_time_utc: string;
  customer_name: string;
  priority: string;
  amount?: number; // Might not exist, fallback mock
  duration_mins?: number; // Might not exist, fallback mock
  location?: string; // Might not exist, fallback mock
}

interface ChecklistItem {
  id: string;
  item_name: string;
  quantity: string;
  status: string; // 'needed', 'already_has', 'not_applicable'
}

interface Notification {
  _id: string;
  type: string;
  message: string;
  created_at: string;
}

export default function DashboardPage() {
  const { user, profile, loading: authLoading } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [pendingAssignments, setPendingAssignments] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [samagri, setSamagri] = useState<ChecklistItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'upcoming' | 'past' | 'cancelled'>('upcoming');

  const today = startOfToday();

  // Data Fetching
  const fetchAllData = async () => {
    try {
      const [ordersRes, pendingRes, notifRes] = await Promise.all([
        api.get("/orders"),
        api.get("/assignments/pending").catch(() => ({ success: true, data: [] })),
        api.get("/notifications").catch(() => ({ success: true, data: [] })) // graceful fallback
      ]);
      
      const allOrders: Order[] = ordersRes.success ? ordersRes.data.orders : [];
      setOrders(allOrders);
      setPendingAssignments(pendingRes.success ? pendingRes.data : []);

      if (notifRes.success) {
        setNotifications(Array.isArray(notifRes.data) ? notifRes.data : []);
      }

      const todaysUpcoming = allOrders.filter(o => 
        isSameDay(parseISO(o.scheduled_time_utc), today) && 
        ['scheduled', 'confirmed'].includes(o.status)
      ).sort((a,b) => new Date(a.scheduled_time_utc).getTime() - new Date(b.scheduled_time_utc).getTime());

      // Fetch samagri for the next upcoming order (prioritize today)
      const nextOrder = todaysUpcoming.length > 0 
        ? todaysUpcoming[0] 
        : allOrders.filter(o => ['scheduled', 'confirmed'].includes(o.status))
            .sort((a,b) => new Date(a.scheduled_time_utc).getTime() - new Date(b.scheduled_time_utc).getTime())[0];

      if (nextOrder) {
         const checklistRes = await api.get(`/guidance/checklist/${nextOrder.order_id}`).catch(() => null);
         if (checklistRes && checklistRes.success) {
           setSamagri(checklistRes.data?.items?.filter((i: any) => i) || []);
         }
      }

    } catch (error) {
      console.error("Dashboard fetch failed:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (user) fetchAllData();
  }, [user]);

  const handleAccept = async (id: string) => {
    try {
      await api.patch(`/assignments/${id}/accept`, {});
      fetchAllData();
    } catch (err: any) {
      alert("Failed to accept puja: " + err.message);
    }
  };

  const handleReject = async (id: string) => {
    if (!confirm("Are you sure you want to decline this request?")) return;
    try {
      await api.patch(`/assignments/${id}/reject`, { reason: "Declined by partner" });
      fetchAllData();
    } catch (err: any) {
      alert("Failed to reject puja: " + err.message);
    }
  };

  // Derived Metrics
  const nextWeek = addDays(today, 7);
  const pujasThisWeek = orders.filter(o => isWithinInterval(parseISO(o.scheduled_time_utc), { start: today, end: nextWeek }) && o.status !== 'cancelled').length;
  const pendingRequests = orders.filter(o => o.status === 'scheduled').length;
  
  // Earnings (Mock fallback if column missing)
  const monthlyEarnings = orders
    .filter(o => o.status === 'completed' && isWithinInterval(parseISO(o.scheduled_time_utc), { start: startOfMonth(today), end: endOfMonth(today) }))
    .reduce((sum, o) => sum + (o.amount || Math.floor(Math.random() * 2000 + 1000)), 0);

  // Tab Filtering
  const filteredOrders = orders.filter(o => {
    if (activeTab === 'upcoming') return ['scheduled', 'confirmed', 'in_progress'].includes(o.status);
    if (activeTab === 'past') return o.status === 'completed';
    if (activeTab === 'cancelled') return o.status === 'cancelled';
    return false;
  }).sort((a,b) => {
    if (activeTab === 'past') return new Date(b.scheduled_time_utc).getTime() - new Date(a.scheduled_time_utc).getTime();
    return new Date(a.scheduled_time_utc).getTime() - new Date(b.scheduled_time_utc).getTime();
  }).slice(0, 5); // Limit to top 5 for view

  // Today Timeline
  const todaysTimeline = orders
    .filter(o => isSameDay(parseISO(o.scheduled_time_utc), today) && o.status !== 'cancelled')
    .sort((a,b) => new Date(a.scheduled_time_utc).getTime() - new Date(b.scheduled_time_utc).getTime());

  // Chart Data
  const pujaCounts = orders.reduce((acc, o) => {
      acc[o.puja_type] = (acc[o.puja_type] || 0) + 1;
      return acc;
  }, {} as Record<string, number>);
  const topPujas = Object.entries(pujaCounts).sort((a,b) => b[1] - a[1]).slice(0, 4);

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed': return { class: styles.badgeConfirmed, label: 'COMPLETED' };
      case 'in_progress': return { class: styles.badgeConfirmed, label: 'IN PROGRESS' };
      case 'scheduled': return { class: styles.badgePending, label: 'PENDING ALLOC' };
      case 'confirmed': return { class: styles.badgeConfirmed, label: 'CONFIRMED' };
      case 'cancelled': return { class: styles.badgeCancelled, label: 'CANCELLED' };
      default: return { class: styles.badgeNew, label: 'NEW REQUEST' };
    }
  };

  const containerVariants = {
    hidden: { opacity: 0 },
    show: { opacity: 1, transition: { staggerChildren: 0.1 } }
  };
  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    show: { opacity: 1, y: 0, transition: { type: "spring" as const, stiffness: 300, damping: 24 } }
  };

  if (authLoading || loading) {
    return <div className={styles.page} style={{ display: 'flex', alignItems: 'center', justifyContent: 'center' }}>Loading Sanctuary Platform...</div>;
  }

  return (
    <div className={styles.page}>
      
      {/* 1. Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className={styles.headerArea}>
        <div className={styles.greetingInfo}>
          <h1 className={styles.title}>Suprabhat, {user?.full_name?.split(' ')[0] || 'Pandit Ji'}</h1>
          <p className={styles.subtitle}>Overview for {format(today, "MMMM yyyy")}</p>
        </div>
        <Link href="/partner/schedule" className="btn btn-primary" style={{ height: 'max-content' }}>
           VIEW ALL BOOKINGS
        </Link>
      </motion.div>

      {/* New Requests Section */}
      {pendingAssignments.length > 0 && (
        <motion.div 
          initial={{ opacity: 0, height: 0 }} 
          animate={{ opacity: 1, height: 'auto' }}
          style={{ marginBottom: '2rem' }}
        >
          <h2 className={styles.widgetTitle} style={{ marginBottom: '1rem', color: '#B45309' }}>
            New Puja Requests ({pendingAssignments.length})
          </h2>
          {pendingAssignments.map((assign) => (
            <div key={assign.assignment_id} className={styles.requestCard}>
              <div className={styles.requestInfo}>
                <div className={styles.requestIcon}>
                  <span className="material-icons-outlined">celebration</span>
                </div>
                <div className={styles.requestMain}>
                  <h3>{assign.puja_type}</h3>
                  <div className={styles.requestMeta}>
                    {assign.customer_name} • {format(parseISO(assign.scheduled_time_utc), "EEEE, dd MMM @ HH:mm")} • {assign.language === 'hi' ? 'Hindi' : 'English'}
                  </div>
                </div>
              </div>
              <div className={styles.requestActions}>
                <button className={styles.rejectBtn} onClick={() => handleReject(assign.assignment_id)}>
                  Decline
                </button>
                <button className={styles.acceptBtn} onClick={() => handleAccept(assign.assignment_id)}>
                  <span className="material-icons-outlined">check</span> Accept Puja
                </button>
              </div>
            </div>
          ))}
        </motion.div>
      )}

      {/* 2. Metrics Row */}
      <motion.div variants={containerVariants} initial="hidden" animate="show" className={styles.metricsGrid}>
        <motion.div variants={itemVariants} className={styles.metricCard}>
          <span className={styles.metricHeader}>Pujas This Week</span>
          <span className={styles.metricValue}>{pujasThisWeek}</span>
          <span className={styles.metricDelta}><span className="material-icons-outlined" style={{ fontSize: '1rem' }}>trending_up</span> +2 vs last week</span>
        </motion.div>
        <motion.div variants={itemVariants} className={styles.metricCard}>
          <span className={styles.metricHeader}>Pending Requests</span>
          <span className={styles.metricValue}>{pendingRequests}</span>
          <span className={`${styles.metricDelta} ${styles.neutral}`}><span className="material-icons-outlined" style={{ fontSize: '1rem' }}>schedule</span> needs approval</span>
        </motion.div>
        <motion.div variants={itemVariants} className={styles.metricCard}>
          <span className={styles.metricHeader}>Monthly Earnings</span>
          <span className={styles.metricValue}>₹{monthlyEarnings.toLocaleString()}</span>
          <span className={styles.metricDelta}><span className="material-icons-outlined" style={{ fontSize: '1rem' }}>trending_up</span> +15% MoM</span>
        </motion.div>
        <motion.div variants={itemVariants} className={styles.metricCard}>
          <span className={styles.metricHeader}>Average Rating</span>
          <span className={styles.metricValue}>{((profile?.quality_score || 98) / 10).toFixed(1)}/10</span>
          <span className={`${styles.metricDelta} ${styles.neutral}`}><span className="material-icons-outlined" style={{ fontSize: '1rem' }}>star</span> from 142 reviews</span>
        </motion.div>
      </motion.div>

      {/* Main Row: Bookings & Timeline */}
      <div className={styles.mainGrid}>
         
         {/* 3. Bookings Panel */}
         <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.2 }} className={styles.bookingsPanel}>
            <div className={styles.panelHeader}>
              <h2>Bookings</h2>
              <div className={styles.tabs}>
                {(['upcoming', 'past', 'cancelled'] as const).map(tab => (
                   <button 
                     key={tab}
                     className={`${styles.tabBtn} ${activeTab === tab ? styles.active : ''}`}
                     onClick={() => setActiveTab(tab)}
                   >
                     {tab.toUpperCase()}
                   </button>
                ))}
              </div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column' }}>
               <AnimatePresence mode="wait">
                  <motion.div key={activeTab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.2 }}>
                     {filteredOrders.length === 0 ? (
                       <p style={{ padding: '2rem 0', color: 'var(--on-surface-variant)', textAlign: 'center' }}>No {activeTab} bookings found.</p>
                     ) : (
                       filteredOrders.map(order => {
                         const badge = getStatusBadge(order.status);
                         return (
                           <Link href={`/order-detail?id=${order.order_id}`} key={order.order_id} className={styles.orderRow}>
                              <div className={styles.pujaIcon}><span className="material-icons-outlined">spa</span></div>
                              <div>
                                 <div className={styles.pujaName}>{order.puja_type}</div>
                                 <div className={styles.familyName}>{order.customer_name} • {order.location || 'Local Sanctuary'}</div>
                              </div>
                              <div>
                                 <div className={styles.cellLabel}>Date</div>
                                 <div className={styles.cellValue}>{format(parseISO(order.scheduled_time_utc), "dd MMM, HH:mm")}</div>
                              </div>
                              <div>
                                 <div className={styles.cellLabel}>Duration</div>
                                 <div className={styles.cellValue}>{order.duration_mins || 90} mins</div>
                              </div>
                              <div>
                                 <div className={styles.cellLabel}>Dakshina</div>
                                 <div className={styles.cellValue}>₹{order.amount || 2100}</div>
                              </div>
                              <div className={`${styles.badge} ${badge.class}`}>{badge.label}</div>
                           </Link>
                         )
                       })
                     )}
                  </motion.div>
               </AnimatePresence>
            </div>
         </motion.div>

         {/* 4. Today's Timeline */}
         <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.3 }} className={styles.timelinePanel}>
            <h2 className={styles.widgetTitle} style={{ marginBottom: '0.5rem' }}>Today's Timeline</h2>
            <div className={styles.timelineContainer}>
               <div className={styles.timelineLine}></div>
               
               {todaysTimeline.length === 0 ? (
                 <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.875rem' }}>No orders scheduled for today.</p>
               ) : (
                 todaysTimeline.map((order, idx) => {
                    const time = parseISO(order.scheduled_time_utc);
                    return (
                      <div key={order.order_id}>
                        {/* Travel slot */}
                        <div className={styles.timeSlot}>
                           <div className={`${styles.slotDot} ${styles.travel}`}></div>
                           <div className={styles.slotTime}>{format(new Date(time.getTime() - 45*60000), "HH:mm")} - {format(time, "HH:mm")}</div>
                           <div className={styles.slotTitle}>Travel to Venue</div>
                           <div className={styles.slotDesc}>Estimated 45 min drive</div>
                        </div>
                        {/* Puja slot */}
                        <div className={styles.timeSlot}>
                           <div className={styles.slotDot}></div>
                           <div className={styles.slotTime}>{format(time, "HH:mm")}</div>
                           <div className={styles.slotTitle}>{order.puja_type}</div>
                           <div className={styles.slotDesc}>
                             {order.customer_name}'s Order &nbsp;&bull;&nbsp; 
                             <Link href={`/order-detail?id=${order.order_id}`} style={{ color: 'var(--primary)', fontWeight: 600, fontSize: '0.7rem' }}>
                               VIEW STEPS
                             </Link>
                           </div>
                        </div>
                      </div>
                    )
                 })
               )}
            </div>
         </motion.div>
      </div>

      {/* Bottom Grid: 3 columns */}
      <motion.div variants={containerVariants} initial="hidden" animate="show" className={styles.bottomGrid}>
         
         {/* 5. Samagri Checklist */}
         <motion.div variants={itemVariants} className={styles.widgetCard}>
            <div className={styles.panelHeader} style={{ marginBottom: '1rem' }}>
              <span className={styles.widgetTitle} style={{ marginBottom: 0 }}>Samagri Checklist</span>
              {todaysTimeline[0] && (
                <Link href={`/order-detail?id=${todaysTimeline[0].order_id}`} style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--primary)' }}>FULL LIST</Link>
              )}
            </div>
            <div className={styles.inventoryList}>
               {samagri.length === 0 ? (
                 <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.875rem' }}>No immediate samagri needs.</p>
               ) : (
                 samagri.slice(0, 4).map(item => (
                   <div key={item.id} className={styles.inventoryItem}>
                      <span className={styles.invName}>{item.item_name} <span style={{opacity:0.6, fontSize:'0.75rem'}}>x{item.quantity}</span></span>
                      {item.status === 'already_has' ? <span className={`${styles.invStatus} ${styles.ok}`}>STOCKED</span> : <span className={`${styles.invStatus} ${styles.low}`}>NEEDED</span>}
                   </div>
                 ))
               )}
            </div>
         </motion.div>

         {/* 6 & 7. Analytics: Charts & Table combined */}
         <motion.div variants={itemVariants} className={styles.widgetCard}>
            <span className={styles.widgetTitle}>Puja Demographics</span>
            <div style={{ marginBottom: '2rem' }}>
               {topPujas.length === 0 ? <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.875rem' }}>Not enough data.</p> : null}
               {topPujas.map(([name, count], i) => (
                 <div key={name} className={styles.barRow}>
                    <div className={styles.barLabel}><span>{name}</span><span>{count}</span></div>
                    <div className={styles.barTrack}>
                       <motion.div initial={{ width: 0 }} animate={{ width: `${(count / orders.length) * 100}%` }} transition={{ duration: 1, delay: 0.5 }} className={styles.barFill}></motion.div>
                    </div>
                 </div>
               ))}
            </div>

            <span className={styles.widgetTitle}>Earnings By Type</span>
            <table className={styles.dataTable}>
               <thead><tr><th>PUJA</th><th>COUNT</th><th>REVENUE</th></tr></thead>
               <tbody>
                 {topPujas.slice(0, 3).map(([name, count]) => (
                   <tr key={`tbl-${name}`}><td>{name}</td><td>{count}</td><td>₹{count * 2100}</td></tr>
                 ))}
                 <tr className={styles.totalRow}><td>TOTAL</td><td>{orders.filter(o=>o.status==='completed').length}</td><td>₹{monthlyEarnings.toLocaleString()}</td></tr>
               </tbody>
            </table>
         </motion.div>

         {/* 9. Notifications (Calendar mocked visually as part of schedule) */}
         <motion.div variants={itemVariants} className={styles.widgetCard}>
            <span className={styles.widgetTitle}>Recent Activity</span>
            <div className={styles.feedList}>
               {notifications.length === 0 ? (
                 <p style={{ color: 'var(--on-surface-variant)', fontSize: '0.875rem' }}>No new notifications.</p>
               ) : (
                 notifications.slice(0, 5).map(notif => (
                   <div key={notif._id} className={styles.feedItem}>
                      <span className={`material-icons-outlined ${styles.feedIcon}`}>{notif.type === 'booking' ? 'book_online' : 'notifications'}</span>
                      <div className={styles.feedBody}>
                         <div className={styles.feedText}>{notif.message}</div>
                         <div className={styles.feedTime}>{format(new Date(notif.created_at), "MMM d, HH:mm")}</div>
                      </div>
                   </div>
                 ))
               )}
            </div>
         </motion.div>

      </motion.div>
    </div>
  );
}
