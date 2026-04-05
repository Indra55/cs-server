"use client";
import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useAuth } from "@/context/AuthContext";
import { format, parseISO } from "date-fns";
import styles from "./vendor.module.css";
import Link from "next/link";

interface VendorOrder {
  order_id: string;
  puja_type: string;
  status: string;
  scheduled_time_utc: string;
  customer_name: string;
  customer_address: string;
}

interface FulfillmentItem {
  item_name: string;
  quantity: string;
}

export default function VendorDashboard() {
  const { user } = useAuth();
  const [orders, setOrders] = useState<VendorOrder[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedOrder, setSelectedOrder] = useState<string | null>(null);
  const [fulfillmentItems, setFulfillmentItems] = useState<FulfillmentItem[]>([]);
  const [loadingItems, setLoadingItems] = useState(false);
  const [customerPhone, setCustomerPhone] = useState<string | null>(null);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  useEffect(() => {
    const fetchOrders = async () => {
      try {
        const res = await api.get("/partners/vendor/orders");
        if (res.success) {
          setOrders(res.data);
        }
      } catch (error) {
        console.error("Failed to fetch vendor orders:", error);
      } finally {
        setLoading(false);
      }
    };

    if (user?.role === "vendor") {
      fetchOrders();
    }
  }, [user]);

  const viewFulfillment = async (orderId: string) => {
    setSelectedOrder(orderId);
    setLoadingItems(true);
    try {
      const res = await api.get(`/guidance/fulfillment/${orderId}`);
      if (res.success) {
        setFulfillmentItems(res.data.items);
        setCustomerPhone(res.data.customer_phone);
      }
    } catch (error) {
      console.error("Failed to fetch fulfillment items:", error);
    } finally {
      setLoadingItems(false);
    }
  };

  const markAsDispatched = async () => {
    if (!selectedOrder) return;
    setIsUpdatingStatus(true);
    try {
      const res = await api.patch(`/partners/vendor/orders/${selectedOrder}/status`, { status: "dispatched" });
      if (res.success) {
         // Update the local list
         setOrders(orders.map(o => o.order_id === selectedOrder ? { ...o, status: "dispatched" } : o));
      }
    } catch (error) {
      console.error("Failed to mark order as dispatched:", error);
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  if (loading) return <div className={styles.loading}>Loading Fulfillment Queue...</div>;

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.title}>Vendor Fulfillment Portal</h1>
        <p className={styles.subtitle}>Manage ritual samagri deliveries and logistics.</p>
      </div>

      <div className={styles.contentGrid}>
        <div className={styles.ordersList}>
          <h2 className={styles.sectionTitle}>Assigned Deliveries ({orders.length})</h2>
          <div className={styles.cardsStack}>
            {orders.map((order) => (
              <div 
                key={order.order_id} 
                className={`${styles.orderCard} ${selectedOrder === order.order_id ? styles.activeCard : ""}`}
                onClick={() => viewFulfillment(order.order_id)}
              >
                <div className={styles.cardHeader}>
                  <span className={styles.orderId}>#{order.order_id.substring(0, 8)}</span>
                  <span className={styles.statusBadge}>{order.status.replace(/_/g, " ").toUpperCase()}</span>
                </div>
                <h3 className={styles.pujaType}>{order.puja_type}</h3>
                <div className={styles.cardDetail}>
                  <span className="material-icons-outlined">person</span>
                  {order.customer_name}
                </div>
                <div className={styles.cardDetail}>
                  <span className="material-icons-outlined">place</span>
                  {order.customer_address}
                </div>
                <div className={styles.cardDetail}>
                  <span className="material-icons-outlined">schedule</span>
                  {format(parseISO(order.scheduled_time_utc), "dd MMM, HH:mm")}
                </div>
              </div>
            ))}
            {orders.length === 0 && (
              <div className={styles.emptyState}>No orders assigned for fulfillment yet.</div>
            )}
          </div>
        </div>

        <div className={styles.detailsPanel}>
          {selectedOrder ? (
            <div className={styles.fulfillmentDetails}>
              <div className={styles.panelHeader}>
                <h2>Fulfillment List</h2>
                <button className="btn btn-ghost btn-sm" onClick={() => setSelectedOrder(null)}>
                  <span className="material-icons-outlined">close</span>
                </button>
              </div>

              {loadingItems ? (
                <div className={styles.panelLoading}>Fetching items...</div>
              ) : (
                <div className={styles.itemsList}>
                   <div className={styles.deliveryInfo}>
                      <h4>Delivery Address</h4>
                      <p>{orders.find(o => o.order_id === selectedOrder)?.customer_address}</p>
                   </div>
                   
                   <div className={styles.itemsGrid}>
                      <div className={styles.gridHeader}>
                        <span>ITEM NAME</span>
                        <span>QUANTITY</span>
                      </div>
                      {fulfillmentItems.map((item, idx) => (
                        <div key={idx} className={styles.gridRow}>
                           <span className={styles.itemName}>{item.item_name}</span>
                           <span className={styles.itemQty}>{item.quantity}</span>
                        </div>
                      ))}
                   </div>

                   <div className={styles.actions}>
                      <button 
                        className="btn btn-primary w-full"
                        onClick={markAsDispatched}
                        disabled={isUpdatingStatus}
                      >
                        <span className="material-icons-outlined">check_circle</span>
                        {isUpdatingStatus ? "UPDATING..." : "MARK AS DISPATCHED"}
                      </button>
                      {customerPhone && (
                        <a 
                          href={`https://wa.me/${customerPhone}?text=Hello, this is your DivineLedger vendor updating you on your ritual samagri delivery for order ${selectedOrder.substring(0, 8)}.`}
                          target="_blank" 
                          rel="noopener noreferrer"
                          className="btn btn-secondary w-full" 
                          style={{ marginTop: '0.75rem', display: 'flex', justifyContent: 'center' }}
                        >
                          <span className="material-icons-outlined">chat</span>
                          CONTACT CUSTOMER (WHATSAPP)
                        </a>
                      )}
                   </div>
                </div>
              )}
            </div>
          ) : (
            <div className={styles.detailsPlaceholder}>
               <span className="material-icons-outlined">shopping_cart</span>
               <p>Select an order from the list to view fulfillment details.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
