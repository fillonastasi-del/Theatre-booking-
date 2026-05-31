# 🎭 Theatre Booking App — CN6035

A full-stack mobile application for reserving seats at theatre shows, built with **React Native**, **Node.js/Express**, and **MariaDB**.

---

## Architecture

```
┌──────────────────────┐        REST API (JSON)       ┌──────────────────────┐
│   React Native App   │  ◄────────────────────────►  │  Node.js + Express   │
│   (Mobile Client)    │       JWT Auth Bearer        │      (Backend)       │
└──────────────────────┘                              └──────────┬───────────┘
                                                                 │
                                                      ┌──────────▼───────────┐
                                                      │       MariaDB        │
                                                      │     (Database)       │
                                                      └──────────────────────┘
```

---

## Prerequisites

- Node.js v18+
- npm v9+
- MariaDB 10.6+
- Expo CLI (`npm install -g expo-cli`)
- Android emulator or physical device with Expo Go app

---

## Installation

### 1. Database

```bash
# Log into MariaDB
mysql -u root -p

# Run the schema
source /path/to/database/schema.sql
```

### 2. Backend

```bash
cd backend
npm install

# Copy environment config
cp .env.example .env
# Edit .env with your DB credentials and a strong JWT_SECRET

npm run dev    # development (nodemon)
# or
npm start      # production
```

The API will be available at `http://localhost:3000`.

### 3. Frontend

```bash
cd frontend
npm install

# If using Android emulator, the default BASE_URL in src/api/api.js is correct.
# For a physical device, update BASE_URL to your machine's local IP:
#   e.g. http://192.168.1.50:3000

npx expo start
```

Scan the QR code with **Expo Go** (Android/iOS) or press `a` for Android emulator.

---

## API Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/auth/register` | ❌ | Register a new user |
| POST | `/auth/login` | ❌ | Login, returns JWT |
| GET | `/theatres` | ❌ | List theatres (filter: `name`, `location`) |
| GET | `/theatres/:id` | ❌ | Get theatre details |
| GET | `/shows` | ❌ | List shows (filter: `theatreId`, `title`) |
| GET | `/shows/:id` | ❌ | Get show details |
| GET | `/showtimes?showId=` | ❌ | List showtimes for a show |
| GET | `/seats?showtimeId=` | ❌ | List seats for a showtime |
| POST | `/reservations` | ✅ | Create a reservation |
| DELETE | `/reservations/:id` | ✅ | Cancel a reservation |
| GET | `/reservations/user/reservations` | ✅ | Get current user's reservations |

---

## Features

- 🔐 JWT authentication with secure token storage (`expo-secure-store`)
- 🎭 Browse shows as a polished poster gallery (with graceful image fallbacks) + search/filter
- 🖼 Cinematic dark UI with a consistent design system (`src/theme.js`)
- 🗓 View available showtimes with real-time seat availability
- 💺 Visual auditorium seat map with category colour-coding (VIP / Standard / Balcony) and live total
- ✅ Atomic seat booking with database-level locking (prevents double-booking)
- 🎟️ "My tickets" history with cancel option for future reservations
- 🔄 Pull-to-refresh + clear success/error feedback on every screen
- 📱 API base URL **auto-detected** from the Expo dev host — runs on a real phone with no editing

> The seat map for every showtime is generated automatically by the schema
> (a 5×10 grid: rows A–B = VIP, C–D = Standard, E = Balcony), so booking
> works out of the box. The `mysql2` driver works with both **MariaDB** and **MySQL**.

---

## Project Structure

```
theatre-booking/
├── database/
│   └── schema.sql              # MariaDB schema + sample data
├── backend/
│   ├── server.js               # Express app entry point
│   ├── .env.example            # Environment variable template
│   ├── db/connection.js        # MariaDB connection pool
│   ├── middleware/auth.js      # JWT verification middleware
│   ├── controllers/            # Business logic
│   │   ├── authController.js
│   │   ├── theatreController.js
│   │   ├── showController.js
│   │   ├── showtimeController.js
│   │   ├── seatController.js
│   │   └── reservationController.js
│   └── routes/                 # Express routers
│       ├── auth.js
│       ├── theatres.js
│       ├── shows.js
│       ├── showtimes.js
│       ├── seats.js
│       └── reservations.js
└── frontend/
    ├── App.js                  # Root component
    └── src/
        ├── api/api.js          # Axios client + all API calls
        ├── context/AuthContext.js  # Global auth state
        ├── navigation/AppNavigator.js
        └── screens/
            ├── LoginScreen.js
            ├── RegisterScreen.js
            ├── HomeScreen.js
            ├── ShowDetailScreen.js
            ├── BookingScreen.js
            └── ProfileScreen.js
```

---

## Testing with Postman

Import and test endpoints manually:

1. `POST /auth/register` → `{ "name": "Test", "email": "test@test.com", "password": "123456" }`
2. `POST /auth/login` → copy the `token` from response
3. Add header `Authorization: Bearer <token>` to protected requests
4. `POST /reservations` → `{ "showtime_id": 1, "seat_ids": [1, 2] }`

---

## Course Info

**Course:** CN6035 — Mobile & Distributed Systems  
**Submission:** Week 13 — 31 May 2026
