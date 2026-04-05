const pool = require('../db/pool');
const { callFeatherlessAI } = require('../utils/featherless.utils');

/**
 * Get item bundles (kits) that match the requirements of a specific order
 * Returns bundles ranked by how many required items they cover
 */
async function getRecommendedBundles(orderId) {
  const query = `
    WITH order_items AS (
      SELECT ci.item_name
      FROM checklist_items ci
      JOIN order_checklists oc ON oc.id = ci.checklist_id
      WHERE oc.order_id = $1 AND ci.status = 'needed'
    ),
    bundle_scores AS (
      SELECT 
        b.id as bundle_id,
        b.name as bundle_name,
        b.price,
        b.source_url,
        COUNT(oi.item_name) as match_count,
        (SELECT COUNT(*) FROM order_items) as total_needed,
        json_agg(ic.name) as matching_items
      FROM bundles b
      JOIN bundle_items bi ON bi.bundle_id = b.id
      JOIN item_catalog ic ON ic.id = bi.item_id
      JOIN order_items oi ON LOWER(oi.item_name) = LOWER(ic.name)
      GROUP BY b.id
    )
    SELECT *,
           (match_count::float / NULLIF(total_needed, 0)) as coverage_score
    FROM bundle_scores
    WHERE match_count > 0
    ORDER BY coverage_score DESC;
  `;

  const res = await pool.query(query, [orderId]);
  
  // Fallback: If no specific bundles match, return generic top bundles
  if (res.rows.length === 0) {
    const fallbackRes = await pool.query(`
      SELECT b.id as bundle_id, b.name as bundle_name, b.price, b.source_url,
             0 as match_count, 1 as total_needed, 0.0 as coverage_score,
             '[]'::json as matching_items
      FROM bundles b
      LIMIT 2
    `);
    return fallbackRes.rows;
  }

  return res.rows;
}

/**
 * Get other pujas related to the current one
 */
async function getRelatedPujas(pujaType) {
  const query = `
    SELECT pr_target.name as recommended_puja,
           pr_target.description,
           rec.recommendation_reason,
           rec.relevance_score
    FROM puja_recommendations rec
    JOIN puja_registry pr_source ON pr_source.id = rec.puja_id
    JOIN puja_registry pr_target ON pr_target.id = rec.recommended_puja_id
    WHERE pr_source.name = $1
    ORDER BY rec.relevance_score DESC;
  `;

  const res = await pool.query(query, [pujaType]);
  
  // Fallback: If no related pujas found for this specific type, return general popular ones
  if (res.rows.length === 0) {
    const fallbackRes = await pool.query(`
      SELECT name as recommended_puja, description, 
             'Highly recommended spiritual observance' as recommendation_reason,
             0.8 as relevance_score
      FROM puja_registry
      WHERE name IN ('Ganesh Puja', 'Lakshmi Puja', 'Rudra Abhishek')
      LIMIT 3
    `);
    return fallbackRes.rows;
  }

  return res.rows;
}

/**
 * Get all pujas that use a specific item (Reverse Lookup)
 */
async function getPujasByItem(itemName) {
  const query = `
    SELECT pr.name as puja_name, pi.quantity, pi.is_mandatory
    FROM puja_items pi
    JOIN puja_registry pr ON pr.id = pi.puja_id
    WHERE LOWER(pi.item_name) = LOWER($1)
    ORDER BY pi.is_mandatory DESC;
  `;
  const res = await pool.query(query, [itemName]);
  return res.rows;
}

/**
 * AI-Powered Ritual Advice
 * Combines static data with dynamic AI reasoning
 */
async function getAIAdvice(orderId) {
  // 1. Fetch static recommendations as context
  const orderRes = await pool.query('SELECT puja_type FROM orders WHERE order_id = $1', [orderId]);
  if (orderRes.rows.length === 0) return null;
  const pujaType = orderRes.rows[0].puja_type;

  const bundles = await getRecommendedBundles(orderId);
  const related = await getRelatedPujas(pujaType);

  // 2. Construct AI Prompt
  const systemPrompt = `You are a professional Hindu ritual advisor for a puja fulfillment platform.
Your goal is to help users prepare for their ceremony.
Based on their current order and available kits/related pujas, provide a personalized recommendation.
Respond ONLY with a valid JSON object matching this schema:
{
  "summary": "Brief summary of the advice",
  "recommended_kits": [{"name": "string", "reason": "string"}],
  "related_pujas": [{"name": "string", "reason": "string"}],
  "expert_tip": "A spiritual or practical tip for this specific puja"
}
No markdown, no explanation — just the JSON.`;

  const userPrompt = `Order: ${pujaType} (Order ID: ${orderId.substring(0,8)})
Available Kits matching this order: ${JSON.stringify(bundles.map(b => ({ name: b.bundle_name, coverage: b.coverage_score })))}
Standard Related Pujas: ${JSON.stringify(related.map(r => r.recommended_puja))}

Analyze this data and provide the best advice for the user. Mention specifically why a particular kit is recommended (e.g., its coverage of required items).`;

  const aiResponse = await callFeatherlessAI(systemPrompt, userPrompt, { temperature: 0.6 });

  if (!aiResponse) return null;

  try {
    const jsonMatch = aiResponse.match(/\{[\s\S]*\}/);
    return jsonMatch ? JSON.parse(jsonMatch[0]) : null;
  } catch (err) {
    console.error('[AIAdvice] Failed to parse AI response:', aiResponse);
    return null;
  }
}

module.exports = {
  getRecommendedBundles,
  getRelatedPujas,
  getPujasByItem,
  getAIAdvice
};
