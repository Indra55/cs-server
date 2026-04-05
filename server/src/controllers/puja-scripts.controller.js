const { getDefaultChecklist, getAllPujaTypes } = require('../data/puja-scripts');

/**
 * GET /puja-scripts/:pujaType
 */
const getPujaScripts = async (req, res) => {
  const pujaType = decodeURIComponent(req.params.pujaType);
  const checklist = await getDefaultChecklist(pujaType);

  if (!checklist) {
    return res.status(404).json({
      success: false,
      error: "Puja type not found",
      available: await getAllPujaTypes()
    });
  }

  return res.status(200).json({
    success: true,
    pujaType: pujaType,
    sections: checklist
  });
};

/**
 * GET /puja-scripts
 */
const getPujaTypes = async (req, res) => {
  return res.status(200).json({
    success: true,
    pujaTypes: await getAllPujaTypes()
  });
};

module.exports = {
  getPujaScripts,
  getPujaTypes
};
