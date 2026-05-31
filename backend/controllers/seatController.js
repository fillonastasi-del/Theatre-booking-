const db = require('../db/connection');

// GET /seats?showtimeId=
exports.getByShowtime = async (req, res) => {
  const { showtimeId } = req.query;
  if (!showtimeId) return res.status(400).json({ error: 'showtimeId required' });
  try {
    const [rows] = await db.query(
      'SELECT * FROM seats WHERE showtime_id = ? ORDER BY seat_number',
      [showtimeId]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
