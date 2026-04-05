const pool = require('./src/db/pool');
const { updateOrderStatus } = require('./src/controllers/vendor.controller');

async function testVendorOrderStatus() {
    try {
        console.log("---- Testing updateOrderStatus Controller ----");

        // We create a mock request and response payload
        // Assume req.user.id is 'vendor-uuid-123' and req.user.role is 'vendor'
        const req = {
            params: { orderId: 'test-order-123' },
            body: { status: 'dispatched' },
            user: { id: 'vendor-uuid-123', role: 'vendor' }
        };

        const res = {
            status: function(code) {
                this.statusCode = code;
                return this;
            },
            json: function(payload) {
                console.log(`[Response] Status: ${this.statusCode}:`, payload);
            }
        };

        // Mock the DB call that verifies ownership
        pool.query = async (query, args) => {
           if (query.includes('SELECT vendor_id FROM orders')) {
               return { rows: [{ vendor_id: 'vendor-uuid-123' }] };
           }
           if (query.includes('UPDATE orders')) {
               return { rows: [{ order_id: 'test-order-123', fulfillment_status: 'dispatched', vendor_id: 'vendor-uuid-123' }] };
           }
           return { rows: [] };
        };

        await updateOrderStatus(req, res);
        
        console.log("---- Test Completed ----");
    } catch(err) {
        console.error("Test execution failed: ", err);
    }
}

testVendorOrderStatus();
