const db = require('../db/connection');

// GET /shows
exports.getAll = async (req, res) => {
  try {
    const { theatreId, title } = req.query;
    let sql = `
      SELECT s.*, t.name AS theatre_name, t.location
      FROM shows s
      JOIN theatres t ON s.theatre_id = t.theatre_id
      WHERE 1=1`;
    const params = [];
    if (theatreId) { sql += ' AND s.theatre_id = ?'; params.push(theatreId); }
    if (title)     { sql += ' AND s.title LIKE ?';   params.push(`%${title}%`); }
    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET /shows/:id
exports.getOne = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT s.*, t.name AS theatre_name, t.location
      FROM shows s
      JOIN theatres t ON s.theatre_id = t.theatre_id
      WHERE s.show_id = ?`, [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Show not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
