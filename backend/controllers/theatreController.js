const db = require('../db/connection');

// GET /theatres
exports.getAll = async (req, res) => {
  try {
    const { name, location } = req.query;
    let sql = 'SELECT * FROM theatres WHERE 1=1';
    const params = [];
    if (name)     { sql += ' AND name LIKE ?';     params.push(`%${name}%`); }
    if (location) { sql += ' AND location LIKE ?'; params.push(`%${location}%`); }
    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// GET /theatres/:id
exports.getOne = async (req, res) => {
  try {
    const [rows] = await db.query('SELECT * FROM theatres WHERE theatre_id = ?', [req.params.id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Theatre not found' });
    res.json(rows[0]);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
