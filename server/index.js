require('dotenv').config();
const app = require('./src/app');
const { startWorker } = require('./src/workers/embedding.worker');

const PORT = process.env.PORT || 3000;

// Initialize critical database tables
require('./src/services/order_analysis.service').ensureTable().catch(err => {
  console.error("Failed to ensure order_analysis table:", err);
});
require('./src/services/pandit_checklist.service').ensureTable().catch(err => {
  console.error("Failed to ensure pandit_checklists table:", err);
});

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
  // Start the background worker for polling PyServer status
  startWorker();
});
