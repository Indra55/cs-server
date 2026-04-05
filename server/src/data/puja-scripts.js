const pool = require('../db/pool');

const getDefaultChecklist = async (pujaType) => {
  const result = await pool.query('SELECT default_checklist FROM puja_registry WHERE name = $1 AND is_active = true', [pujaType]);
  return result.rows[0]?.default_checklist || null;
};

const getAllPujaTypes = async () => {
  const result = await pool.query('SELECT name FROM puja_registry WHERE is_active = true');
  return result.rows.map(row => row.name);
};

module.exports = {
  getDefaultChecklist,
  getAllPujaTypes
};
