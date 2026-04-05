-- Community Schema Migration

CREATE TABLE IF NOT EXISTS communities (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) UNIQUE NOT NULL,
    description TEXT,
    cover_image TEXT,
    created_by UUID REFERENCES users(id), -- Admin
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS community_members (
    community_id UUID REFERENCES communities(id) ON DELETE CASCADE,
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    role VARCHAR(50) DEFAULT 'member', -- member, pandit, admin
    joined_at TIMESTAMPTZ DEFAULT NOW(),
    PRIMARY KEY (community_id, user_id)
);

CREATE TABLE IF NOT EXISTS community_posts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    community_id UUID REFERENCES communities(id) ON DELETE CASCADE,
    author_id UUID REFERENCES users(id) ON DELETE SET NULL,
    content TEXT,
    post_type VARCHAR(50) DEFAULT 'text', -- text, image, broadcast
    media_url TEXT, -- For images OR the Satsang join link
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Note: We removed post_rsvps based on user feedback. The broadcast will just contain a 'join_link' inside media_url or content.
