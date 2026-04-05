const { 
  getRecommendedBundles, 
  getRelatedPujas, 
  getPujasByItem,
  getAIAdvice
} = require('../services/recommendation.service');

/**
 * GET /guidance/recommendations/bundles/:orderId
 * Suggest kits for a specific order
 */
const getBundles = async (req, res) => {
  try {
    const { orderId } = req.params;
    const bundles = await getRecommendedBundles(orderId);
    
    return res.status(200).json({
      success: true,
      message: 'Recommended bundles retrieved',
      data: bundles
    });
  } catch (error) {
    console.error('GetBundles Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * GET /guidance/recommendations/related/:pujaType
 * Suggest other related pujas
 */
const getRelated = async (req, res) => {
  try {
    const { pujaType } = req.params;
    const related = await getRelatedPujas(pujaType);
    
    return res.status(200).json({
      success: true,
      message: 'Related pujas retrieved',
      data: related
    });
  } catch (error) {
    console.error('GetRelated Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * GET /guidance/recommendations/item-usage/:itemName
 * Find which pujas use a specific item
 */
const getItemUsage = async (req, res) => {
  try {
    const { itemName } = req.params;
    const usage = await getPujasByItem(itemName);
    
    return res.status(200).json({
      success: true,
      message: `Pujas using ${itemName} retrieved`,
      data: usage
    });
  } catch (error) {
    console.error('GetItemUsage Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

/**
 * GET /guidance/recommendations/ai/:orderId
 * Get AI-powered ritual advice
 */
const getAIRecommendations = async (req, res) => {
  try {
    const { orderId } = req.params;
    const advice = await getAIAdvice(orderId);
    
    if (!advice) {
      return res.status(503).json({ success: false, message: 'AI advisor is currently unavailable' });
    }

    return res.status(200).json({
      success: true,
      message: 'AI ritual advice retrieved',
      data: advice
    });
  } catch (error) {
    console.error('GetAIRecommendations Error:', error);
    return res.status(500).json({ success: false, message: 'Internal server error' });
  }
};

module.exports = {
  getBundles,
  getRelated,
  getItemUsage,
  getAIRecommendations
};
