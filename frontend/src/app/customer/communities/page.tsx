'use client';

import React, { useState, useEffect, useRef } from 'react';
import { api } from '@/lib/api';
import styles from './communities.module.css';
import { 
  Users, 
  MessageSquare, 
  Send, 
  Image as ImageIcon, 
  Plus, 
  Search,
  Sparkles,
  ChevronRight,
  Info,
  Lock,
  X
} from 'lucide-react';
import { BackgroundBeams } from '@/components/ui/background-beams';

interface Community {
  id: string;
  name: string;
  description: string;
  cover_image: string;
  member_count: string;
  is_member: boolean;
}

interface Post {
  id: string;
  content: string;
  author_name: string;
  author_role: string;
  media_url: string;
  created_at: string;
  post_type: string;
}

const CustomerCommunitiesPage = () => {
  const [communities, setCommunities] = useState<Community[]>([]);
  const [activeCommunity, setActiveCommunity] = useState<Community | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [newPost, setNewPost] = useState('');
  const [uploading, setUploading] = useState(false);
  const [pendingImage, setPendingImage] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const feedRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchCommunities();
  }, []);

  useEffect(() => {
    if (activeCommunity?.is_member) {
      fetchPosts(activeCommunity.id);
      const interval = setInterval(() => {
        fetchPosts(activeCommunity.id);
      }, 5000);
      return () => clearInterval(interval);
    } else {
      setPosts([]);
    }
  }, [activeCommunity]);

  useEffect(() => {
    if (feedRef.current) {
      feedRef.current.scrollTop = feedRef.current.scrollHeight;
    }
  }, [posts]);

  const fetchCommunities = async () => {
    try {
      const res = await api.get('/communities');
      setCommunities(res.data);
      if (res.data.length > 0 && !activeCommunity) {
        const joined = res.data.find((c:Community) => c.is_member);
        setActiveCommunity(joined || res.data[0]);
      } else if (activeCommunity) {
        const updated = res.data.find((c:Community) => c.id === activeCommunity.id);
        if (updated) setActiveCommunity(updated);
      }
    } catch (err: any) {
      console.error(err);
      setError("Failed to load communities.");
    } finally {
      setLoading(false);
    }
  };

  const fetchPosts = async (communityId: string) => {
    try {
      const res = await api.get(`/communities/${communityId}/posts`);
      setPosts(res.data);
    } catch (err: any) {
      console.error(err);
    }
  };

  const handleJoin = async () => {
    if (!activeCommunity) return;
    try {
      setUploading(true);
      await api.post(`/communities/${activeCommunity.id}/join`, {});
      await fetchCommunities();
    } catch (err: any) {
      alert("Failed to join circle: " + (err.message || "Unknown error"));
    } finally {
      setUploading(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert("Please select an image file.");
      return;
    }

    setPendingImage(file);
    const reader = new FileReader();
    reader.onloadend = () => {
      setImagePreview(reader.result as string);
    };
    reader.readAsDataURL(file);
  };

  const clearPendingImage = () => {
    setPendingImage(null);
    setImagePreview(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleSendPost = async () => {
    if ((!newPost.trim() && !pendingImage) || !activeCommunity) return;
    
    try {
      setUploading(true);
      if (pendingImage) {
        // Multipart send
        const formData = new FormData();
        formData.append('image', pendingImage);
        formData.append('content', newPost.trim() || 'Shared an image');
        formData.append('post_type', 'image');
        await api.post(`/communities/${activeCommunity.id}/posts`, formData);
      } else {
        // Standard text send
        await api.post(`/communities/${activeCommunity.id}/posts`, {
          content: newPost,
          post_type: 'text'
        });
      }
      
      setNewPost('');
      clearPendingImage();
      fetchPosts(activeCommunity.id);
    } catch (err: any) {
      alert("Failed to send message: " + (err.message || "Unknown error"));
    } finally {
      setUploading(false);
    }
  };

  if (loading) {
    return (
      <div className={styles.container}>
        <div className={styles.emptyState}>
          <div className={styles.emptyOrb} />
          <p>Aligning with the collective...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <BackgroundBeams />
      
      <header className={styles.header}>
        <h1>Divine Sanctuary</h1>
        <p>Join the collective resonance of seekers worldwide</p>
      </header>

      <div className={styles.layout}>
        <aside className={styles.sidebar}>
          <div style={{ padding: '0 0.5rem', marginBottom: '1rem', opacity: 0.6 }}>
            <span style={{ fontSize: '0.75rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.1em' }}>
              Sacred Circles
            </span>
          </div>
          {communities.map(c => (
            <div 
              key={c.id} 
              className={`${styles.communityCard} ${activeCommunity?.id === c.id ? styles.active : ''}`}
              onClick={() => {
                setActiveCommunity(c);
                clearPendingImage();
              }}
            >
              <h3 className={styles.cardTitle}>{c.name}</h3>
              <p className={styles.cardDesc}>{c.description}</p>
              <div className={styles.stats}>
                <span>{c.member_count} Souls</span>
                {c.is_member ? (
                  <span style={{ color: '#fbbf24' }}>Joined</span>
                ) : (
                  <span style={{ color: '#e6b992', fontWeight: 700 }}>Join</span>
                )}
              </div>
            </div>
          ))}
        </aside>

        <main className={styles.mainSection}>
          {activeCommunity ? (
            <>
              <div className={styles.contentHeader}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <h2 style={{ margin: 0 }}>{activeCommunity.name}</h2>
                    <span className={styles.stats} style={{ opacity: 0.4 }}>• {activeCommunity.member_count} Members</span>
                  </div>
                  <div className={styles.actions}>
                    <button className={styles.iconBtn}><Search size={20} /></button>
                    <button className={styles.iconBtn}><Info size={20} /></button>
                  </div>
                </div>
              </div>

              {activeCommunity.is_member ? (
                <>
                  <div className={styles.feed} ref={feedRef}>
                    {posts.length > 0 ? (
                      posts.map((post) => (
                        <div 
                          key={post.id} 
                          className={`${styles.post} ${post.author_name === "You" ? styles.postSelf : ''}`}
                        >
                          <div className={styles.author}>
                            {post.author_name} • <span style={{ opacity: 0.7 }}>{post.author_role || 'Seeker'}</span>
                          </div>
                          <div className={styles.postContent}>{post.content}</div>
                          {post.media_url && (
                            <div className={styles.postMedia}>
                              <img src={post.media_url} alt="Post attachment" />
                            </div>
                          )}
                          <div style={{ fontSize: '0.65rem', opacity: 0.4, marginTop: '0.5rem', textAlign: 'right' }}>
                            {new Date(post.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className={styles.emptyState}>
                        <Sparkles size={48} style={{ color: '#fbbf24', marginBottom: '1rem', opacity: 0.5 }} />
                        <h3>The void awaits your voice</h3>
                        <p>Be the first to share your resonance in {activeCommunity.name}.</p>
                      </div>
                    )}
                  </div>

                  <div className={styles.composeContainer}>
                    {imagePreview && (
                      <div className={styles.previewContainer}>
                        <img src={imagePreview} alt="Pending upload" className={styles.imagePreview} />
                        <button className={styles.removeBtn} onClick={clearPendingImage}>
                          <X size={16} />
                        </button>
                      </div>
                    )}
                    <div className={styles.compose}>
                      <button 
                        className={styles.iconBtn} 
                        onClick={() => fileInputRef.current?.click()}
                        title="Share Image"
                      >
                        <ImageIcon size={20} />
                      </button>
                      <input 
                        type="file" 
                        hidden 
                        ref={fileInputRef} 
                        onChange={handleFileSelect}
                        accept="image/*"
                      />
                      <textarea 
                        className={styles.input}
                        placeholder={pendingImage ? "Add a meditative caption..." : "Share your spiritual insight..."}
                        value={newPost}
                        onChange={(e) => setNewPost(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' && !e.shiftKey) {
                            e.preventDefault();
                            handleSendPost();
                          }
                        }}
                        rows={1}
                      />
                      <button 
                        className={styles.sendBtn}
                        onClick={handleSendPost}
                        disabled={uploading || (!newPost.trim() && !pendingImage)}
                      >
                        <Send size={20} />
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <div className={styles.membershipOverlay}>
                  <div className={styles.emptyOrb} />
                  <Lock size={48} style={{ color: '#fbbf24', marginBottom: '1.5rem', opacity: 0.6 }} />
                  <h3 className={styles.cardTitle}>Collective Access Required</h3>
                  <p style={{ maxWidth: '400px', margin: '0 auto', opacity: 0.7 }}>
                    This circle is private to its members. Join the resonance to view insights, broadcasts, and connect with other seekers.
                  </p>
                  <button 
                    className={styles.joinBtn}
                    onClick={handleJoin}
                    disabled={uploading}
                  >
                    {uploading ? "Aligning..." : `Join ${activeCommunity.name}`}
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className={styles.emptyState}>
              <div className={styles.emptyOrb} />
              <h3>Select a Circle</h3>
              <p>Connect with seekers and elders in the divine resonant field.</p>
            </div>
          )}
        </main>
      </div>
    </div>
  );
};

export default CustomerCommunitiesPage;
