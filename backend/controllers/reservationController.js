const db = require('../db/connection');

// GET /user/reservations  — current user's bookings
exports.getUserReservations = async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT r.reservation_id, r.status, r.created_at,
             r.showtime_id, st.start_time, st.show_id,
             s.title AS show_title, s.poster_url,
             t.name AS theatre_name, t.location,
             GROUP_CONCAT(se.seat_number ORDER BY se.seat_number) AS seats,
             GROUP_CONCAT(se.seat_id ORDER BY se.seat_number)     AS seat_ids
      FROM reservations r
      JOIN showtimes st ON r.showtime_id = st.showtime_id
      JOIN shows s      ON st.show_id    = s.show_id
      JOIN theatres t   ON s.theatre_id  = t.theatre_id
      LEFT JOIN reservation_seats rs ON rs.reservation_id = r.reservation_id
      LEFT JOIN seats se             ON rs.seat_id        = se.seat_id
      WHERE r.user_id = ?
      GROUP BY r.reservation_id
      ORDER BY r.created_at DESC`,
      [req.user.user_id]
    );
    res.json(rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
};

// POST /reservations  — create booking
exports.create = async (req, res) => {
  const { showtime_id, seat_ids } = req.body;
  if (!showtime_id || !Array.isArray(seat_ids) || seat_ids.length === 0)
    return res.status(400).json({ error: 'showtime_id and seat_ids[] required' });

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    // Lock & verify seats are still available
    const [seats] = await conn.query(
      'SELECT seat_id, is_available FROM seats WHERE seat_id IN (?) AND showtime_id = ? FOR UPDATE',
      [seat_ids, showtime_id]
    );
    const unavailable = seats.filter(s => !s.is_available);
    if (unavailable.length > 0) {
      await conn.rollback();
      return res.status(409).json({ error: 'Some seats are no longer available', seats: unavailable.map(s => s.seat_id) });
    }

    // Create reservation
    const [result] = await conn.query(
      'INSERT INTO reservations (user_id, showtime_id) VALUES (?, ?)',
      [req.user.user_id, showtime_id]
    );
    const reservationId = result.insertId;

    // Link seats
    const seatRows = seat_ids.map(id => [reservationId, id]);
    await conn.query('INSERT INTO reservation_seats (reservation_id, seat_id) VALUES ?', [seatRows]);

    // Mark seats as unavailable
    await conn.query('UPDATE seats SET is_available = 0 WHERE seat_id IN (?)', [seat_ids]);

    await conn.commit();
    res.status(201).json({ message: 'Reservation created', reservation_id: reservationId });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
};

// PUT /reservations/:id  — modify a future booking's seats
//  Frees the previously held seats and reserves the newly chosen ones,
//  all inside one transaction so the seat map never ends up inconsistent.
exports.modify = async (req, res) => {
  const { seat_ids } = req.body;
  if (!Array.isArray(seat_ids) || seat_ids.length === 0)
    return res.status(400).json({ error: 'seat_ids[] required' });

  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    // 1) Reservation must exist, belong to the user, and be active
    const [rows] = await conn.query(
      `SELECT r.*, st.start_time
       FROM reservations r
       JOIN showtimes st ON r.showtime_id = st.showtime_id
       WHERE r.reservation_id = ? AND r.user_id = ?`,
      [req.params.id, req.user.user_id]
    );
    if (rows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ error: 'Reservation not found' });
    }
    const reservation = rows[0];
    if (reservation.status === 'cancelled') {
      await conn.rollback();
      return res.status(400).json({ error: 'Cannot modify a cancelled reservation' });
    }
    if (new Date(reservation.start_time) <= new Date()) {
      await conn.rollback();
      return res.status(400).json({ error: 'Cannot modify a past showtime' });
    }

    // 2) Free the seats currently held by this reservation
    const [current] = await conn.query(
      'SELECT seat_id FROM reservation_seats WHERE reservation_id = ?',
      [req.params.id]
    );
    const currentIds = current.map(r => r.seat_id);
    if (currentIds.length > 0)
      await conn.query('UPDATE seats SET is_available = 1 WHERE seat_id IN (?)', [currentIds]);

    // 3) Lock the newly requested seats and ensure they're free & in this showtime
    const [seats] = await conn.query(
      'SELECT seat_id, is_available FROM seats WHERE seat_id IN (?) AND showtime_id = ? FOR UPDATE',
      [seat_ids, reservation.showtime_id]
    );
    if (seats.length !== seat_ids.length) {
      await conn.rollback();
      return res.status(400).json({ error: 'Some seats do not belong to this showtime' });
    }
    const unavailable = seats.filter(s => !s.is_available);
    if (unavailable.length > 0) {
      await conn.rollback();
      return res.status(409).json({ error: 'Some seats are no longer available', seats: unavailable.map(s => s.seat_id) });
    }

    // 4) Swap the seat links and mark the new seats as taken
    await conn.query('DELETE FROM reservation_seats WHERE reservation_id = ?', [req.params.id]);
    const seatRows = seat_ids.map(id => [req.params.id, id]);
    await conn.query('INSERT INTO reservation_seats (reservation_id, seat_id) VALUES ?', [seatRows]);
    await conn.query('UPDATE seats SET is_available = 0 WHERE seat_id IN (?)', [seat_ids]);

    await conn.commit();
    res.json({ message: 'Reservation updated', reservation_id: Number(req.params.id) });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
};

// DELETE /reservations/:id  — cancel booking
exports.cancel = async (req, res) => {
  const conn = await db.getConnection();
  try {
    await conn.beginTransaction();

    const [rows] = await conn.query(
      'SELECT * FROM reservations WHERE reservation_id = ? AND user_id = ?',
      [req.params.id, req.user.user_id]
    );
    if (rows.length === 0) {
      await conn.rollback();
      return res.status(404).json({ error: 'Reservation not found' });
    }
    if (rows[0].status === 'cancelled') {
      await conn.rollback();
      return res.status(400).json({ error: 'Already cancelled' });
    }

    // Free seats
    const [rSeats] = await conn.query(
      'SELECT seat_id FROM reservation_seats WHERE reservation_id = ?',
      [req.params.id]
    );
    const seatIds = rSeats.map(r => r.seat_id);
    if (seatIds.length > 0)
      await conn.query('UPDATE seats SET is_available = 1 WHERE seat_id IN (?)', [seatIds]);

    await conn.query(
      "UPDATE reservations SET status = 'cancelled' WHERE reservation_id = ?",
      [req.params.id]
    );

    await conn.commit();
    res.json({ message: 'Reservation cancelled' });
  } catch (err) {
    await conn.rollback();
    res.status(500).json({ error: err.message });
  } finally {
    conn.release();
  }
};
