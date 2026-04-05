"use client";

import { useEffect, useState, useRef } from "react";
import { api } from "@/lib/api";
import styles from "../../customer/communities/communities.module.css"; // Reuse the same styles

export default function PartnerCommunitiesPage() {
  const [communities, setCommunities] = useState<any[]>([]);
  const [activeCommunity, setActiveCommunity] = useState<any>(null);
  const [posts, setPosts] = useState<any[]>([]);
  const [newMessage, setNewMessage] = useState("");
  const [selectedImage, setSelectedImage] = useState<File | null>(null);
  const [isBroadcast, setIsBroadcast] = useState(false);
  const [broadcastLink, setBroadcastLink] = useState("");
  const [loading, setLoading] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchCommunities();
  }, []);

  const fetchCommunities = async () => {
    try {
      const res = await api.get("/communities");
      setCommunities(res.data);
      setLoading(false);
    } catch (err) {
      console.error("Error fetching communities:", err);
      setLoading(false);
    }
  };

  const fetchPosts = async (communityId: string) => {
    try {
      const res = await api.get(`/communities/${communityId}/posts`);
      setPosts(res.data);
      setTimeout(() => {
        if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }, 100);
    } catch (err) {
      console.error("Error fetching posts:", err);
    }
  };

  useEffect(() => {
    if (activeCommunity) {
      fetchPosts(activeCommunity.id);
      const interval = setInterval(() => fetchPosts(activeCommunity.id), 5000);
      return () => clearInterval(interval);
    }
  }, [activeCommunity]);

  const handleJoin = async (communityId: string) => {
    try {
      await api.post(`/communities/${communityId}/join`, {});
      await fetchCommunities();
    } catch (err) {
      console.error("Error joining community", err);
    }
  };

  const handleSendMessage = async () => {
    if ((!newMessage.trim() && !selectedImage) || !activeCommunity) return;
    
    try {
      const formData = new FormData();
      if (newMessage.trim()) formData.append("content", newMessage);
      if (selectedImage) formData.append("image", selectedImage);
      if (isBroadcast) {
        formData.append("post_type", "broadcast");
        if (broadcastLink) formData.append("link", broadcastLink);
      }

      setNewMessage("");
      setSelectedImage(null);
      setIsBroadcast(false);
      setBroadcastLink("");

      await api.post(`/communities/${activeCommunity.id}/posts`, formData, {
        headers: { "Content-Type": "multipart/form-data" }
      });
      fetchPosts(activeCommunity.id);
    } catch (err) {
      console.error("Error sending message:", err);
    }
  };

  return (
    <div style={{ padding: "3rem", background: "#f8f9fa" }}>
      <div className={styles.container}>
        <div className={styles.sidebar}>
          <div className={styles.sidebarHeader}>
            <h2>Pandit Communities</h2>
            <p>Connect and broadcast to devotees</p>
          </div>
          
          {loading ? (
            <p style={{ padding: "1rem", color: "var(--outline)" }}>Loading...</p>
          ) : (
            <div className={styles.communityList}>
              {communities.map(c => (
                <div 
                  key={c.id} 
                  className={`${styles.communityCard} ${activeCommunity?.id === c.id ? styles.activeCard : ''}`}
                  onClick={() => c.is_member ? setActiveCommunity(c) : null}
                >
                  <div className={styles.communityInfo}>
                    <h3>{c.name}</h3>
                    <p>{c.member_count} Members</p>
                  </div>
                  {!c.is_member && (
                    <button className={styles.joinBtn} onClick={(e) => { e.stopPropagation(); handleJoin(c.id); }}>
                      Join
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div className={styles.mainChat}>
          {activeCommunity ? (
            <>
              <div className={styles.chatHeader}>
                <h2>{activeCommunity.name}</h2>
                <p>{activeCommunity.description}</p>
              </div>

              <div className={styles.chatFeed} ref={scrollRef}>
                {posts.map((post) => (
                  <div key={post.id} className={`${styles.messageWrap} ${post.author_name === "You" || post.author_role === "pandit" ? styles.msgSelf : ''}`}>
                    {post.post_type === 'broadcast' ? (
                      <div className={styles.broadcastCard}>
                        <div className={styles.broadcastHeader}>
                          <span className="material-icons-outlined">campaign</span>
                          <strong>Broadcast • {post.author_name}</strong>
                        </div>
                        <p>{post.content}</p>
                        {post.media_url && (
                          <a href={post.media_url} target="_blank" rel="noreferrer" className={styles.attendBtn}>
                            Join Event
                          </a>
                        )}
                      </div>
                    ) : (
                      <div className={styles.messageContent}>
                        <span className={styles.msgAuthor}>{post.author_name}</span>
                        {post.media_url && <img src={post.media_url} alt="Shared image" className={styles.msgImage} />}
                        {post.content && <p>{post.content}</p>}
                        <span className={styles.msgTime}>
                          {new Date(post.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </span>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className={styles.chatInputArea}>
                {selectedImage && (
                  <div className={styles.imagePreview}>
                    <span>Image attached: {selectedImage.name}</span>
                    <button onClick={() => setSelectedImage(null)}>✕</button>
                  </div>
                )}
                
                {isBroadcast && (
                  <div style={{ padding: "0.5rem", background: "var(--surface-container-low)", borderRadius: "8px", display: "flex", gap: "0.5rem", flexDirection: "column" }}>
                    <div style={{ fontSize: "0.85rem", fontWeight: 600, color: "var(--accent-saffron)" }}>Creating Broadcast</div>
                    <input 
                      type="url" 
                      placeholder="Event Join Link (Satsang URL, Meet, etc.)" 
                      value={broadcastLink}
                      onChange={(e) => setBroadcastLink(e.target.value)}
                      className={styles.textInput}
                      style={{ fontSize: "0.85rem" }}
                    />
                  </div>
                )}

                <div className={styles.inputControls}>
                  <button 
                    onClick={() => setIsBroadcast(!isBroadcast)} 
                    style={{ background: isBroadcast ? "var(--accent-saffron)" : "var(--surface-container)", color: isBroadcast ? "white" : "var(--on-surface)", border: "none", padding: "0.5rem 1rem", borderRadius: "20px", fontSize: "0.8rem", fontWeight: 600, cursor: "pointer" }}
                  >
                    <span className="material-icons-outlined" style={{ fontSize: "1.1rem", verticalAlign: "middle", marginRight: "4px" }}>campaign</span>
                    Broadcast
                  </button>

                  <label className={styles.iconBtn}>
                    <input type="file" accept="image/*" onChange={(e) => setSelectedImage(e.target.files?.[0] || null)} hidden disabled={isBroadcast} />
                    <span className="material-icons-outlined" style={{ opacity: isBroadcast ? 0.3 : 1 }}>image</span>
                  </label>

                  <input 
                    type="text" 
                    value={newMessage}
                    onChange={(e) => setNewMessage(e.target.value)}
                    onKeyDown={(e) => e.key === 'Enter' ? handleSendMessage() : null}
                    placeholder={isBroadcast ? "Broadcast Description..." : "Share your thoughts..."} 
                    className={styles.textInput}
                  />
                  <button className={styles.sendBtn} onClick={handleSendMessage}>
                    <span className="material-icons-outlined">send</span>
                  </button>
                </div>
              </div>
            </>
          ) : (
            <div className={styles.noSelection}>
              <span className="material-icons-outlined" style={{ fontSize: 64, color: 'var(--outline-variant)' }}>forum</span>
              <h2>Select a Community</h2>
              <p>Join a community from the left to start interacting.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
