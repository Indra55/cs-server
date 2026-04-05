const { getPujaSteps, getStepsForOrder } = require('../services/guidance.service');

const getStepsByPuja = async (req, res) => {
  try {
    const { pujaId } = req.params;
    const steps = await getPujaSteps(pujaId);
    
    if (steps.length === 0) {
      return res.status(404).json({ success: false, message: 'No steps found for this puja type' });
    }

    res.json({ success: true, data: steps });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const getStepsByOrder = async (req, res) => {
  try {
    const { orderId } = req.params;
    const data = await getStepsForOrder(orderId);
    
    if (!data) {
      return res.status(404).json({ success: false, message: 'Steps not found for this order' });
    }

    res.json({ success: true, data });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

const patchStepsByOrder = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { steps } = req.body;
    if (!steps || !Array.isArray(steps)) {
      return res.status(400).json({ success: false, message: 'Steps array is required' });
    }
    const { updateOrderSteps } = require('../services/guidance.service');
    await updateOrderSteps(orderId, steps);
    res.json({ success: true, message: 'Steps updated successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: error.message });
  }
};

module.exports = {
  getStepsByPuja,
  getStepsByOrder,
  patchStepsByOrder
};
