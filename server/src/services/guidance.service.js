const pool = require('../db/pool');

/**
 * Get step-by-step instructions for a specific puja type
 */
const getPujaSteps = async (pujaId) => {
  const result = await pool.query(
    'SELECT step_number, instruction FROM puja_steps WHERE puja_id = $1 ORDER BY step_number ASC',
    [pujaId]
  );
  return result.rows;
};

/**
 * Get steps associated with an existing order
 */
const getStepsForOrder = async (orderId) => {
  // 1. Check if order_steps exist
  const result = await pool.query(
    `SELECT step_number, name as instruction, description, mantra, substeps, is_completed,
            video_title, is_critical, estimated_minutes, recording_guide, verification
     FROM order_steps WHERE order_id = $1 ORDER BY step_number ASC`,
    [orderId]
  );
  
  if (result.rows.length > 0) {
    const parentQuery = await pool.query('SELECT puja_type FROM orders WHERE order_id = $1', [orderId]);
    return {
      puja_name: parentQuery.rows[0]?.puja_type || "Custom Ritual",
      steps: result.rows
    };
  }

  // 2. Hydrate from global puja_steps if missing
  const orderQ = await pool.query('SELECT puja_type FROM orders WHERE order_id = $1', [orderId]);
  if (orderQ.rows.length === 0) return null;
  const pujaType = orderQ.rows[0].puja_type;

  // Find registry ID mapping
  const registryQuery = await pool.query('SELECT id FROM puja_registry WHERE name ILIKE $1 OR description ILIKE $1 LIMIT 1', [`%${pujaType.split(' ')[0]}%`]);
  
  if (registryQuery.rows.length > 0) {
    const regId = registryQuery.rows[0].id;
    // Fetch templates
    const templates = await pool.query('SELECT * FROM puja_steps WHERE puja_id = $1 ORDER BY step_number ASC', [regId]);

    if (templates.rows.length > 0) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        for (const step of templates.rows) {
          await client.query(`
            INSERT INTO order_steps (
              order_id, step_number, name, description, mantra, substeps,
              video_title, is_critical, estimated_minutes, recording_guide, verification
            )
            VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
          `, [
            orderId, 
            step.step_number, 
            step.name, 
            step.description || '', 
            step.mantra ? JSON.stringify(step.mantra) : null, 
            step.substeps ? JSON.stringify(step.substeps) : null,
            step.video_title,
            step.is_critical,
            step.estimated_minutes,
            step.recording_guide ? JSON.stringify(step.recording_guide) : null,
            step.verification ? JSON.stringify(step.verification) : null
          ]);
        }
        await client.query('COMMIT');
        
        // Refetch after hydration
        const hydrateFetch = await pool.query(
          `SELECT step_number, name as instruction, description, mantra, substeps, is_completed,
                  video_title, is_critical, estimated_minutes, recording_guide, verification 
           FROM order_steps WHERE order_id = $1 ORDER BY step_number ASC`,
          [orderId]
        );
        return { puja_name: pujaType, steps: hydrateFetch.rows };
      } catch (err) {
        await client.query('ROLLBACK');
        console.error('Hydration error:', err);
      } finally {
        client.release();
      }
    }
  }

  // Fallback to minimal array if no templates exist
  return {
    puja_name: pujaType,
    steps: [{ step_number: 1, instruction: `Prepare space for ${pujaType}` }]
  };
};

/**
 * Bulk Override Custom Steps
 */
const updateOrderSteps = async (orderId, newStepsArray) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query('DELETE FROM order_steps WHERE order_id = $1', [orderId]);
    
    for (let i = 0; i < newStepsArray.length; i++) {
       const step = newStepsArray[i];
       const stNum = i + 1; // force sequential
       await client.query(`
         INSERT INTO order_steps (order_id, step_number, name, description, is_completed, substeps)
         VALUES ($1, $2, $3, $4, $5, $6)
       `, [orderId, stNum, step.instruction, step.description || '', step.is_completed || false, step.substeps || null]);
    }
    
    await client.query('COMMIT');
    return true;
  } catch(e) {
    await client.query('ROLLBACK');
    throw e;
  } finally {
    client.release();
  }
};

module.exports = {
  getPujaSteps,
  getStepsForOrder,
  updateOrderSteps
};
