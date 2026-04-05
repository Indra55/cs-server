"use client";
import { useEffect, useState } from "react";
import { FullScreenCalendar } from "@/components/ui/fullscreen-calendar";
import { api } from "@/lib/api";
import { format, parseISO, startOfDay } from "date-fns";
import styles from "../partner.module.css";

interface Order {
  order_id: string;
  puja_type: string;
  status: string;
  scheduled_time_utc: string;
  customer_name: string;
}

interface CalendarEvent {
  id: string;
  name: string;
  time: string;
  datetime: string;
}

interface CalendarData {
  day: Date;
  events: CalendarEvent[];
}

export default function SchedulePage() {
  const [calendarData, setCalendarData] = useState<CalendarData[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const res = await api.get("/orders");
        if (res.data?.orders) {
          const orders: Order[] = res.data.orders;
          
          const grouped = orders.reduce((acc: Record<string, CalendarData>, order) => {
            const date = startOfDay(parseISO(order.scheduled_time_utc));
            const dateKey = date.toISOString();
            
            if (!acc[dateKey]) {
              acc[dateKey] = { day: date, events: [] };
            }
            
            acc[dateKey].events.push({
              id: order.order_id,
              name: order.puja_type,
              time: format(parseISO(order.scheduled_time_utc), "HH:mm"),
              datetime: order.scheduled_time_utc
            });
            
            return acc;
          }, {});

          setCalendarData(Object.values(grouped));
        }
      } catch (error) {
        console.error("Failed to fetch schedule data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchOrders();
  }, []);

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center text-muted-foreground bg-transparent">
        <div className="flex flex-col items-center gap-4">
          <span className="material-icons-outlined animate-spin" style={{ fontSize: '3rem', color: '#D2691E' }}>auto_awesome</span>
          <p className="font-serif text-xl">Consulting the Panchang...</p>
        </div>
      </div>
    );
  }

  const todayOrders = calendarData.find(d => isSameDay(d.day, new Date()))?.events.length || 0;

  return (
    <div className={styles.mainSection}>
      <div className={styles.editorialHeader}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
          <div>
            <h1 className={styles.editorialTitle}>Pandit's Daily Schedule</h1>
            <p className={styles.editorialSubtitle}>
              Manage your upcoming rituals, verify ritualistic timings, and track spiritual fulfillment across the lunar cycle.
            </p>
          </div>
          <div className={styles.panchangBar}>
            <div className={styles.panchangItem}>
               <span className="material-icons-outlined">brightness_4</span>
               Shukla Paksha
            </div>
            <div style={{ height: '20px', width: '1px', background: 'rgba(74, 55, 40, 0.1)' }} />
            <div className={styles.panchangItem}>
               <span className="material-icons-outlined">stars</span>
               Ashwini Nakshatra
            </div>
            <div style={{ height: '20px', width: '1px', background: 'rgba(74, 55, 40, 0.1)' }} />
            <div className={styles.panchangItem}>
               <span className="material-icons-outlined">history_toggle_off</span>
               Brahma Muhurta: 04:24 AM
            </div>
          </div>
        </div>
      </div>

      <div className={styles.statsBar}>
        <div className={styles.statCard}>
          <div className={styles.statLabel}>Rituals Today</div>
          <div className={styles.statValue}>{todayOrders || "0"}</div>
          <div style={{ fontSize: '0.75rem', color: '#2E7D32', fontWeight: 600 }}>+ 2 new bookings</div>
        </div>
        <div className={styles.statCard}>
          <div className={styles.statLabel}>Next Ritual</div>
          <div className={styles.statValue}>11:30 AM</div>
          <div style={{ fontSize: '0.75rem', color: '#7D6B5D' }}>Maha Ganapati Puja</div>
        </div>
      </div>
      
      <div className={styles.calendarWrapper}>
        <FullScreenCalendar data={calendarData} />
      </div>
    </div>
  );
}

const isSameDay = (d1: Date, d2: Date) => {
  return d1.getFullYear() === d2.getFullYear() &&
         d1.getMonth() === d2.getMonth() &&
         d1.getDate() === d2.getDate();
};
