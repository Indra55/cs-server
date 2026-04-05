const express = require('express');
const cookieParser = require('cookie-parser');
const authRoutes = require('./routes/auth.routes');
const audioRoutes = require('./routes/audio.routes');
const sarvamRoutes = require('./routes/sarvam.routes');
const partnerRoutes = require('./routes/partner.routes');
const orderRoutes = require('./routes/order.routes');
const assignmentRoutes = require('./routes/assignment.routes');
const scheduleRoutes = require('./routes/schedule.routes');
const notificationRoutes = require('./routes/notification.routes');
const checklistRoutes = require('./routes/checklist.routes');
const recommendationRoutes = require('./routes/recommendation.routes');
const vendorRoutes = require('./routes/vendor.routes');
const guidanceRoutes = require('./routes/guidance.routes');
const cors = require('cors');

const app = express();

app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:3000',
  credentials: true
}));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// Basic request logging middleware
app.use((req, res, next) => {
  const start = Date.now();
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl || req.url} ${res.statusCode} - ${duration}ms`);
  });
  next();
});

// Health check
app.get('/health', (req, res) => {
  res.json({ success: true, message: 'Server is running', data: { timestamp: new Date().toISOString() } });
});

// Routes
app.use('/auth', authRoutes);
app.use('/audio', audioRoutes);
app.use('/sarvam', sarvamRoutes);
app.use('/partners', partnerRoutes);
app.use('/orders', orderRoutes);
app.use('/assignments', assignmentRoutes);
app.use('/schedule', scheduleRoutes);
app.use('/notifications', notificationRoutes);
app.use('/guidance/checklist', checklistRoutes);
app.use('/guidance/recommendations', recommendationRoutes);
app.use('/puja-scripts', require('./routes/puja-scripts.routes'));
app.use('/admin', require('./routes/admin.routes'));
app.use('/whatsapp', require('./routes/whatsapp.routes'));
app.use('/guidance/rituals', guidanceRoutes);
app.use('/guidance', vendorRoutes);
app.use('/partners/vendor', vendorRoutes);
app.use('/whatsapp', require('./routes/whatsapp.routes'));
app.use('/features', require('./routes/features.routes'));
app.use('/vapi', require('./routes/vapi.routes'));
app.use('/communities', require('./routes/community.routes'));

// Global Error Handler
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    message: 'Something went wrong!',
    data: null
  });
});

module.exports = app;