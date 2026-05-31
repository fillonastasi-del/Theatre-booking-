const db = require('../db/connection');

// GET /showtimes?showId=
exports.getAll = async (req, res) => {
  try {
    const { showId } = req.query;
    let sql = `
      SELECT st.*, s.title AS show_title,
             (st.total_seats - COUNT(rs.seat_id)) AS available_seats
      FROM showtimes st
      JOIN shows s ON st.show_id = s.show_id
      LEFT JOIN seats rs ON rs.showtime_id = st.showtime_id AND rs.is_available = 0
      WHERE 1=1`;
    const params = [];
    if (showId) { sql += ' AND st.show_id = ?'; params.push(showId); }
    sql += ' GROUP BY st.showtime_id ORDER BY st.start_time';
    const [rows] = await db.query(sql, params);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};
