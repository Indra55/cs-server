const axios = require('axios');

const BASE_URL = 'http://localhost:3000';

const testSuite = async () => {
    console.log('--------------------------------------------------');
    console.log('🚀 Starting Axios-based E2E Test Suite');
    console.log('--------------------------------------------------');

    const suffix = Date.now();
    const users = {
        admin: { full_name: 'Admin User', email: `admin_${suffix}@test.com`, password: 'test123', role: 'admin' },
        customer: { full_name: 'Customer Ram', email: `ram_${suffix}@test.com`, password: 'test123', role: 'customer' },
        partner1: { full_name: 'Pandit Sharma', email: `sharma_${suffix}@test.com`, password: 'test123', role: 'partner' },
        partner2: { full_name: 'Pandit Gupta', email: `gupta_${suffix}@test.com`, password: 'test123', role: 'partner' }
    };

    const tokens = {};
    const userIds = {};

    try {
        // 1. SIGNUP & LOGIN
        console.log('--- Phase 1: Authentication ---');
        for (const [key, user] of Object.entries(users)) {
            await axios.post(`${BASE_URL}/auth/signup`, user);
            const loginResp = await axios.post(`${BASE_URL}/auth/login`, {
                email: user.email,
                password: user.password,
                role: user.role
            });
            tokens[key] = loginResp.data.data.accessToken;
            console.log(`✅ Logged in as ${user.role} (${user.email})`);
        }

        // Get User IDs
        for (const key of Object.keys(tokens)) {
            const meResp = await axios.get(`${BASE_URL}/auth/me`, {
                headers: { Authorization: `Bearer ${tokens[key]}` }
            });
            userIds[key] = meResp.data.data.id;
        }

        // 2. PARTNER ONBOARDING
        console.log('\n--- Phase 2: Partner Onboarding ---');
        const onboardingData = [
            { key: 'partner1', data: { phone: '9876543210', region: 'Delhi NCR', city: 'Delhi', languages: ['hi', 'en'], puja_capabilities: ['Satyanarayan Katha', 'Ganesh Puja'], experience_years: 10 } },
            { key: 'partner2', data: { phone: '9876543211', region: 'Delhi NCR', city: 'Delhi', languages: ['hi', 'en'], puja_capabilities: ['Satyanarayan Katha', 'Ganesh Puja'], experience_years: 5 } }
        ];

        for (const { key, data } of onboardingData) {
            await axios.post(`${BASE_URL}/partners/profile`, data, {
                headers: { Authorization: `Bearer ${tokens[key]}` }
            });
            console.log(`✅ Completed profile for ${key}`);
        }

        // 3. ORDER & ASSIGNMENT
        console.log('\n--- Phase 3: Order Lifecycle & Rejection ---');
        const orderResp = await axios.post(`${BASE_URL}/orders`, {
            puja_type: 'Satyanarayan Katha',
            scheduled_time: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
            priority: 'high',
            idempotency_key: require('crypto').randomUUID()
        }, {

            headers: { Authorization: `Bearer ${tokens.customer}` }
        });

        const orderId = orderResp.data.data.order_id;
        console.log(`✅ Order created ID: ${orderId}`);

        // Verify Partner 1 has assignment
        let pendingP1 = await axios.get(`${BASE_URL}/assignments/pending`, {
            headers: { Authorization: `Bearer ${tokens.partner1}` }
        });
        
        let assignmentP1 = pendingP1.data.data.find(a => a.order_id === orderId);
        if (!assignmentP1) throw new Error('Partner 1 should have received assignment');
        console.log('✅ Partner 1 received pending assignment');

        // Partner 1 Rejects
        await axios.patch(`${BASE_URL}/assignments/${assignmentP1.assignment_id}/reject`, {
            reason: 'Feeling sick'
        }, {
            headers: { Authorization: `Bearer ${tokens.partner1}` }
        });
        console.log('✅ Partner 1 rejected assignment');

        // Verify Partner 2 has assignment now
        let pendingP2 = await axios.get(`${BASE_URL}/assignments/pending`, {
            headers: { Authorization: `Bearer ${tokens.partner2}` }
        });
        let assignmentP2 = pendingP2.data.data.find(a => a.order_id === orderId);
        if (!assignmentP2) throw new Error('Partner 2 should have received assignment after rejection');
        console.log('✅ Partner 2 received pending assignment');

        // Partner 2 Accepts
        await axios.patch(`${BASE_URL}/assignments/${assignmentP2.assignment_id}/accept`, {}, {
            headers: { Authorization: `Bearer ${tokens.partner2}` }
        });
        console.log('✅ Partner 2 accepted assignment');

        // 4. STATUS TRANSITIONS
        console.log('\n--- Phase 4: Status Transitions ---');
        await axios.patch(`${BASE_URL}/orders/${orderId}/status`, { status: 'in_progress' }, {
            headers: { Authorization: `Bearer ${tokens.partner2}` }
        });
        console.log('✅ Transition: Confirmed -> In Progress');

        await axios.patch(`${BASE_URL}/orders/${orderId}/status`, { status: 'completed' }, {
            headers: { Authorization: `Bearer ${tokens.partner2}` }
        });
        console.log('✅ Transition: In Progress -> Completed');

        // 6. CHECKLIST LIFECYCLE
        console.log('\n--- Phase 6: Checklist Lifecycle ---');
        const checklistResp = await axios.get(`${BASE_URL}/guidance/checklist/${orderId}`, {
            headers: { Authorization: `Bearer ${tokens.partner2}` }
        });
        const checklist = checklistResp.data.data;
        if (!checklist || checklist.items.length === 0) throw new Error('Checklist should have been generated');
        console.log(`✅ Checklist retrieved with ${checklist.items.length} items`);

        // Pandit approves
        await axios.patch(`${BASE_URL}/guidance/checklist/${orderId}/approve`, {}, {
            headers: { Authorization: `Bearer ${tokens.partner2}` }
        });
        console.log('✅ Checklist approved by Pandit');

        // Customer marks an item
        const firstItem = checklist.items[0];
        await axios.patch(`${BASE_URL}/guidance/checklist/items/${firstItem.id}`, {
            status: 'already_has',
            note: 'I have this at home'
        }, {
            headers: { Authorization: `Bearer ${tokens.customer}` }
        });
        console.log(`✅ Customer marked item "${firstItem.item_name}" as already_has`);

        // Verify update
        const updatedChecklistResp = await axios.get(`${BASE_URL}/guidance/checklist/${orderId}`, {
            headers: { Authorization: `Bearer ${tokens.customer}` }
        });
        const updatedItem = updatedChecklistResp.data.data.items.find(i => i.id === firstItem.id);
        if (updatedItem.status !== 'already_has') throw new Error('Item status update not reflected');
        console.log('✅ Checklist item update verified');

        // 7. RECOMMENDATION PLATFORM
        console.log('\n--- Phase 7: Recommendation Platform ---');
        
        // Bundle Recommendations
        const bundlesResp = await axios.get(`${BASE_URL}/guidance/recommendations/bundles/${orderId}`, {
            headers: { Authorization: `Bearer ${tokens.customer}` }
        });
        if (bundlesResp.data.data.length > 0) {
            console.log(`✅ Retrieved ${bundlesResp.data.data.length} suggested bundles for order`);
            const topBundle = bundlesResp.data.data[0];
            console.log(`💡 Top recommendation: ${topBundle.bundle_name} (${Math.round(topBundle.coverage_score * 100)}% coverage)`);
        }

        // Related Pujas
        const relatedResp = await axios.get(`${BASE_URL}/guidance/recommendations/related/Ganesha Puja`, {
            headers: { Authorization: `Bearer ${tokens.customer}` }
        });
        if (relatedResp.data.data.length > 0) {
            console.log(`✅ Retrieved ${relatedResp.data.data.length} related pujas for Ganesha Puja`);
        }

        // Item Usage Lookup
        const itemUsageResp = await axios.get(`${BASE_URL}/guidance/recommendations/item-usage/Gangajal`, {
            headers: { Authorization: `Bearer ${tokens.customer}` }
        });
        if (itemUsageResp.data.data.length > 0) {
            console.log(`✅ Reverse lookup: Gangajal is used in ${itemUsageResp.data.data.length} different pujas`);
        }

        // AI Advisor
        const aiResp = await axios.get(`${BASE_URL}/guidance/recommendations/ai/${orderId}`, {
            headers: { Authorization: `Bearer ${tokens.customer}` }
        });
        if (aiResp.data.success) {
            console.log('✅ AI Advisor: Ritual advice received');
            console.log(`📝 Summary: ${aiResp.data.data.summary}`);
            console.log(`✨ Expert Tip: ${aiResp.data.data.expert_tip}`);
        }

        console.log('\n--------------------------------------------------');
        console.log('🏆 All Axios E2E Tests Passed (including Guidance Agent Intelligence)!');
        console.log('--------------------------------------------------');

    } catch (error) {
        console.error('\n❌ Test Suite Failed!');
        if (error.response) {
            console.error('Response Status:', error.response.status);
            console.error('Response Data:', JSON.stringify(error.response.data, null, 2));
        } else {
            console.error('Message:', error.message);
        }
        process.exit(1);
    }
};

testSuite();
