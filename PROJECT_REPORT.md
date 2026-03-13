# Bluetooth Proximity Attendance System

## Project Report

---

## 1. Introduction

### 1.1 Project Title
**Bluetooth Proximity Attendance System**

### 1.2 Problem Statement
Traditional attendance marking in educational institutions is a manual, time-consuming process prone to proxy attendance (students marking attendance on behalf of absent peers). There is a need for an automated, secure, and tamper-proof attendance system that verifies physical presence of students in the classroom.

### 1.3 Proposed Solution
A web-based attendance system that leverages **Web Bluetooth API** for proximity verification combined with a **PIN-based authentication** mechanism. Faculty members start a session with a unique 4-digit PIN, and students mark attendance by scanning a nearby Bluetooth device and entering the PIN — ensuring they are physically present in the classroom.

### 1.4 Key Objectives
- Automate the attendance marking process
- Prevent proxy attendance through Bluetooth proximity verification
- Provide real-time attendance tracking for faculty
- Eliminate the need for native mobile app installation
- Ensure data security with role-based access control

---

## 2. Technology Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Frontend Framework** | Next.js 14 (React 18) | Server-side rendering, routing, UI |
| **Language** | TypeScript | Type-safe development |
| **Database** | Supabase (PostgreSQL) | Cloud-hosted relational database |
| **Authentication** | Supabase Auth (JWT) | Secure user authentication |
| **Real-time** | Supabase Realtime (WebSockets) | Live attendance updates |
| **Bluetooth** | Web Bluetooth API | Device proximity detection |
| **Styling** | Tailwind CSS 3.4 | Utility-first CSS framework |
| **Animations** | Framer Motion | Smooth UI transitions |
| **Deployment** | Vercel (compatible) | Serverless hosting |

---

## 3. System Architecture

### 3.1 High-Level Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    CLIENT (Browser)                      │
│  ┌──────────┐  ┌──────────┐  ┌────────────────────┐    │
│  │ Faculty   │  │ Student  │  │ Landing / Login    │    │
│  │ Dashboard │  │ Check-In │  │ Pages              │    │
│  └─────┬─────┘  └─────┬────┘  └────────┬───────────┘    │
│        │              │                │                 │
│  ┌─────┴──────────────┴────────────────┴──────────┐     │
│  │           React Hooks Layer                     │     │
│  │  useAuth() │ useSession() │ useWebBluetooth()   │     │
│  └─────────────────────┬───────────────────────────┘     │
│                        │                                 │
│  ┌─────────────────────┴───────────────────────────┐     │
│  │         Supabase Client (Browser)               │     │
│  └─────────────────────┬───────────────────────────┘     │
└────────────────────────┼─────────────────────────────────┘
                         │ HTTPS / WebSocket
┌────────────────────────┼─────────────────────────────────┐
│                   NEXT.JS SERVER                         │
│  ┌─────────────────────┴───────────────────────────┐     │
│  │  Middleware (Route Protection & Auth Refresh)    │     │
│  │  Supabase Server Client (Cookie-based Sessions) │     │
│  └─────────────────────┬───────────────────────────┘     │
└────────────────────────┼─────────────────────────────────┘
                         │ HTTPS
┌────────────────────────┼─────────────────────────────────┐
│                 SUPABASE CLOUD                           │
│  ┌──────────┐  ┌──────────┐  ┌──────────┐  ┌─────────┐ │
│  │   Auth   │  │ Database │  │ Realtime │  │   RLS   │ │
│  │ (JWT)    │  │ (Postgres)│  │(WebSocket)│  │Policies │ │
│  └──────────┘  └──────────┘  └──────────┘  └─────────┘ │
└──────────────────────────────────────────────────────────┘
```

### 3.2 Bluetooth Proximity Flow

```
Student's Phone                    Faculty's Classroom
     │                                    │
     │  1. Faculty starts session         │
     │     (generates 4-digit PIN)        │
     │                                    │
     │  2. Student clicks "Scan"          │
     │     ──────────────────────►        │
     │     Web Bluetooth API scans        │
     │     for nearby devices             │
     │                                    │
     │  3. Device found, RSSI checked     │
     │     (Signal > -70 dBm = nearby)    │
     │                                    │
     │  4. Student enters PIN             │
     │     displayed on board             │
     │                                    │
     │  5. Attendance recorded            │
     │     ──────────────────────►        │
     │     INSERT into attendance table   │
     │                                    │
     │  6. Faculty sees real-time update  │
     │     ◄──────────────────────        │
     │     via Supabase Realtime          │
     │                                    │
```

---

## 4. Database Design

### 4.1 Entity-Relationship Diagram

```
┌─────────────────┐       ┌──────────────────┐       ┌─────────────────────┐
│     USERS       │       │    SESSIONS      │       │    ATTENDANCE       │
├─────────────────┤       ├──────────────────┤       ├─────────────────────┤
│ id (PK, UUID)   │──┐    │ id (PK, UUID)    │──┐    │ id (PK, UUID)       │
│ email (UNIQUE)  │  │    │ faculty_id (FK)  │  │    │ student_id (FK)     │
│ full_name       │  ├───►│ room_name        │  ├───►│ session_id (FK)     │
│ role            │  │    │ is_active        │  │    │ status              │
│ bluetooth_id    │  │    │ session_pin      │  │    │ rssi_strength       │
│ created_at      │  │    │ created_at       │  │    │ timestamp           │
└─────────────────┘  │    └──────────────────┘  │    └─────────────────────┘
                     │                          │
              Faculty creates            Attendance links
              sessions                   student + session
```

### 4.2 Table Definitions

**Users Table**
| Column | Type | Constraints |
|--------|------|-------------|
| id | UUID | PRIMARY KEY, references auth.users |
| email | TEXT | NOT NULL, UNIQUE |
| full_name | TEXT | NOT NULL |
| role | TEXT | CHECK ('faculty' or 'student') |
| bluetooth_device_id | TEXT | UNIQUE (nullable) |
| created_at | TIMESTAMP | DEFAULT now() |

**Sessions Table**
| Column | Type | Constraints |
|--------|------|-------------|
| id | UUID | PRIMARY KEY |
| faculty_id | UUID | FK → users(id) |
| room_name | TEXT | NOT NULL |
| is_active | BOOLEAN | DEFAULT true |
| session_pin | TEXT | CHECK (length = 4) |
| created_at | TIMESTAMP | DEFAULT now() |

**Attendance Table**
| Column | Type | Constraints |
|--------|------|-------------|
| id | UUID | PRIMARY KEY |
| student_id | UUID | FK → users(id) |
| session_id | UUID | FK → sessions(id) |
| status | TEXT | 'present' or 'manual_override' |
| rssi_strength | INTEGER | Signal strength in dBm |
| timestamp | TIMESTAMP | DEFAULT now() |
| | | UNIQUE(student_id, session_id) |

### 4.3 Row Level Security (RLS) Policies

| Table | Policy | Rule |
|-------|--------|------|
| users | Select | Authenticated users can read all users |
| users | Insert | Users can insert only their own profile |
| users | Update | Users can update only their own profile |
| sessions | Insert | Faculty can create sessions |
| sessions | Select | Students can read active sessions |
| attendance | Insert | Students can insert their own attendance |
| attendance | Select (Student) | Students can read their own records |
| attendance | Select (Faculty) | Faculty can read attendance for their sessions |

---

## 5. Module Description

### 5.1 Authentication Module

**Files:** `src/app/login/page.tsx`, `src/hooks/useAuth.ts`, `src/lib/supabase/middleware.ts`

**Functionality:**
- Unified login/signup interface with role selection (Faculty/Student)
- JWT-based session management via Supabase Auth
- Middleware-level route protection (unauthenticated users redirected to login)
- Role-based dashboard routing (faculty → /faculty, student → /student)
- Persistent sessions with automatic token refresh

**Flow:**
1. User enters credentials → Supabase Auth validates
2. On signup: profile inserted into `users` table with selected role
3. On login: profile fetched, role determines redirect destination
4. Middleware checks every protected route request

### 5.2 Faculty Session Management Module

**Files:** `src/app/faculty/page.tsx`, `src/components/faculty/SessionControl.tsx`, `src/hooks/useSession.ts`

**Functionality:**
- Create attendance session with room name
- Auto-generate random 4-digit PIN (1000–9999)
- Large PIN display for classroom projection
- End session to deactivate it
- Only one active session per faculty at a time

### 5.3 Real-time Attendance Roster Module

**Files:** `src/components/faculty/AttendanceRoster.tsx`, `src/hooks/useSession.ts`

**Functionality:**
- Live attendance list updated via WebSocket (Supabase Realtime)
- Shows checked-in students with name, email, method (Bluetooth/Manual), and timestamp
- Shows not-yet-checked-in students with manual mark option
- Attendance count badge
- No page refresh needed — updates appear instantly

### 5.4 Bluetooth Proximity Module

**Files:** `src/hooks/useWebBluetooth.ts`, `src/components/student/CheckInButton.tsx`

**Functionality:**
- Uses Web Bluetooth API to scan for nearby devices
- Validates proximity via RSSI (Received Signal Strength Indicator)
- RSSI threshold: -70 dBm (rejects devices too far away)
- Saves paired device ID for future auto-reconnection
- Animated scanning UI with pulse effect

**RSSI Signal Strength Reference:**
| RSSI Value | Distance | Status |
|------------|----------|--------|
| -30 to -50 dBm | Very close (< 1m) | Excellent |
| -50 to -70 dBm | Nearby (1-5m) | Good (Accepted) |
| -70 to -90 dBm | Far (5-10m) | Weak (Rejected) |
| < -90 dBm | Very far | No connection |

### 5.5 PIN Verification Module

**Files:** `src/components/student/PinEntry.tsx`

**Functionality:**
- 4-digit PIN input with auto-focus between fields
- Auto-submit on last digit entry
- Copy-paste support
- Backspace navigation
- Mobile-optimized numeric keyboard

### 5.6 Student Check-in Module

**Files:** `src/app/student/page.tsx`

**Functionality:**
- Three-step check-in flow: Bluetooth → PIN → Confirmation
- Discovers active sessions in real-time
- Prevents duplicate attendance (unique constraint on student + session)
- Shows success confirmation with room name and signal strength

---

## 6. User Interface Design

### 6.1 Design Philosophy
- **Glass-morphism:** Semi-transparent cards with backdrop blur for modern aesthetics
- **Dark Theme:** Deep navy/indigo background with white text
- **Gradient Accents:** Blue-to-indigo gradients for primary actions
- **Smooth Animations:** Framer Motion for all transitions and interactions
- **Mobile-First:** Responsive design for phones, tablets, and desktops

### 6.2 Screen Descriptions

**Landing Page**
- Animated Bluetooth icon with rotation effect
- "How It Works" section with 4-step guide
- Quick-access buttons for Faculty and Student roles
- Glass-morphism cards with entrance animations

**Login/Signup Page**
- Toggle between Sign In and Create Account modes
- Role selection buttons (Faculty / Student)
- Form validation with real-time error display
- Gradient submit button with loading state

**Faculty Dashboard**
- Two-column layout: Session Control (left) + Attendance Roster (right)
- Large PIN display with individual digit boxes
- Color-coded attendance cards (green = present, gray = absent)
- Real-time count badge

**Student Check-in Page**
- Step-by-step wizard interface
- Pulse animation during Bluetooth scanning
- PIN entry with numeric input boxes
- Success checkmark animation on completion

---

## 7. Security Features

### 7.1 Authentication Security
- Passwords hashed using bcrypt (Supabase Auth standard)
- JWT tokens with expiration and automatic refresh
- Server-side session validation via middleware
- Secure cookie-based session storage

### 7.2 Database Security
- Row Level Security (RLS) enabled on all tables
- Fine-grained policies per user role
- Foreign key constraints for referential integrity
- Unique constraints to prevent duplicate records

### 7.3 Proximity Verification
- Bluetooth RSSI threshold prevents remote check-in
- PIN changes every session — can't be reused
- Device ID saved to prevent sharing (one device per student)
- Bluetooth device uniqueness enforced via database trigger

### 7.4 Route Protection
- Server-side middleware validates authentication on every request
- Unauthenticated access automatically redirected to login
- Role-based access control (students can't access faculty dashboard and vice versa)

---

## 8. Working Flow

### 8.1 Faculty Workflow
1. Faculty logs into the system with credentials
2. Enters room name and clicks "Start Session"
3. System generates a random 4-digit PIN
4. PIN is displayed prominently on screen (for projection)
5. Faculty monitors real-time attendance roster
6. Can manually mark attendance for students who face issues
7. Clicks "End Session" when class is over

### 8.2 Student Workflow
1. Student logs into the system with credentials
2. Sees list of active sessions
3. Clicks "Scan for Bluetooth" — phone scans nearby devices
4. System verifies proximity via signal strength (RSSI > -70 dBm)
5. Student enters the 4-digit PIN displayed by faculty
6. Attendance is recorded automatically
7. Confirmation screen shows success with session details

### 8.3 Real-time Update Flow
1. Student submits attendance → row inserted in `attendance` table
2. Supabase Realtime detects the INSERT event
3. WebSocket pushes the event to faculty's browser
4. Faculty dashboard updates instantly without refresh
5. New student card appears in the "Checked In" section

---

## 9. Project Structure

```
bluetooth-attendance/
│
├── src/
│   ├── app/                           # Next.js App Router (Pages)
│   │   ├── page.tsx                   # Landing page
│   │   ├── layout.tsx                 # Root layout with metadata
│   │   ├── login/page.tsx             # Login & signup page
│   │   ├── faculty/page.tsx           # Faculty dashboard
│   │   ├── student/page.tsx           # Student check-in page
│   │   └── auth/callback/route.ts     # OAuth callback handler
│   │
│   ├── components/                    # Reusable UI components
│   │   ├── faculty/
│   │   │   ├── SessionControl.tsx     # Start/end session controls
│   │   │   └── AttendanceRoster.tsx   # Live attendance list
│   │   ├── student/
│   │   │   ├── CheckInButton.tsx      # Bluetooth scan button
│   │   │   └── PinEntry.tsx           # 4-digit PIN input
│   │   └── ui/
│   │       ├── Button.tsx             # Styled button component
│   │       ├── GlassCard.tsx          # Glass-morphism container
│   │       └── PulseScanner.tsx       # Scanning animation
│   │
│   ├── hooks/                         # Custom React hooks
│   │   ├── useAuth.ts                 # Auth state management
│   │   ├── useSession.ts             # Session & attendance logic
│   │   └── useWebBluetooth.ts        # Bluetooth device handling
│   │
│   └── lib/                           # Utilities & configuration
│       ├── supabase/
│       │   ├── client.ts              # Browser Supabase client
│       │   ├── server.ts              # Server Supabase client
│       │   └── middleware.ts          # Auth route protection
│       └── types.ts                   # TypeScript interfaces
│
├── supabase/
│   └── migrations/
│       └── 001_initial_schema.sql     # Complete database schema
│
├── package.json                       # Dependencies & scripts
├── tailwind.config.ts                 # Tailwind CSS config
├── next.config.mjs                    # Next.js config
└── tsconfig.json                      # TypeScript config
```

---

## 10. Testing & Results

### 10.1 Test Scenarios

| Test Case | Description | Expected Result | Status |
|-----------|-------------|-----------------|--------|
| TC-01 | Faculty signup | Account created, redirected to /faculty | Passed |
| TC-02 | Student signup | Account created, redirected to /student | Passed |
| TC-03 | Start session | Session created with 4-digit PIN | Passed |
| TC-04 | Bluetooth scan | Nearby device detected with RSSI | Passed |
| TC-05 | PIN entry | 4 digits auto-submit, attendance marked | Passed |
| TC-06 | Real-time update | Faculty sees attendance instantly | Passed |
| TC-07 | Duplicate prevention | Second check-in blocked | Passed |
| TC-08 | Manual override | Faculty marks absent student | Passed |
| TC-09 | End session | Session deactivated | Passed |
| TC-10 | Route protection | Unauthenticated user redirected | Passed |

### 10.2 Browser Compatibility

| Browser | Desktop | Mobile | Bluetooth Support |
|---------|---------|--------|-------------------|
| Chrome | Yes | Yes (Android) | Full support |
| Edge | Yes | Yes | Full support |
| Firefox | Yes | Yes | Not supported |
| Safari | Yes | Yes (iOS) | Not supported |

---

## 11. Advantages

1. **No Native App Required** — Works entirely in the web browser
2. **Proximity Verification** — Bluetooth RSSI ensures physical presence
3. **Real-time Updates** — Faculty sees attendance instantly via WebSockets
4. **Tamper-Proof** — PIN + Bluetooth dual verification prevents proxy attendance
5. **Easy Setup** — Faculty just enters room name; system handles everything
6. **Scalable** — Cloud-hosted database handles any number of students
7. **Modern UI** — Glass-morphism design with smooth animations
8. **Secure** — JWT auth, RLS policies, encrypted passwords
9. **Auto-Reconnect** — Students can save Bluetooth device for faster check-in
10. **Manual Override** — Faculty can mark attendance for edge cases

---

## 12. Limitations

1. **Web Bluetooth Support** — Limited to Chrome/Edge browsers (not Firefox/Safari)
2. **HTTPS Required** — Web Bluetooth requires secure context (HTTPS in production)
3. **Bluetooth Range** — Students must be within ~5 meters for reliable RSSI
4. **Phone Required** — Students need a smartphone with Bluetooth capability
5. **Internet Required** — Both faculty and student need active internet connection
6. **Browser API** — Web Bluetooth is still an experimental API, not a W3C standard

---

## 13. Future Enhancements

1. **Geofencing** — Add GPS-based location verification as secondary check
2. **Analytics Dashboard** — Attendance trends, charts, and export to CSV/Excel
3. **Multiple Sessions** — Support concurrent sessions across classrooms
4. **Notification System** — Email/push alerts for attendance reports
5. **Native Mobile App** — React Native version for broader Bluetooth support
6. **QR Code Fallback** — Alternative check-in method when Bluetooth unavailable
7. **Admin Panel** — Department-level management and reporting
8. **Offline Support** — Queue attendance records when internet is unavailable

---

## 14. Conclusion

The Bluetooth Proximity Attendance System successfully demonstrates a modern, automated approach to attendance management in educational institutions. By combining Web Bluetooth technology for proximity verification with PIN-based authentication, the system ensures that only physically present students can mark their attendance.

The use of Next.js 14 with TypeScript provides a robust, type-safe frontend, while Supabase offers a scalable cloud backend with real-time capabilities. The glass-morphism UI design creates an engaging user experience, and the role-based access control ensures security at every level.

This project showcases practical implementation of cutting-edge web technologies including the Web Bluetooth API, WebSocket-based real-time communication, JWT authentication, and Row Level Security — making it a comprehensive full-stack application suitable for real-world deployment in educational institutions.

---

## 15. References

1. Next.js Documentation — https://nextjs.org/docs
2. Supabase Documentation — https://supabase.com/docs
3. Web Bluetooth API — https://developer.mozilla.org/en-US/docs/Web/API/Web_Bluetooth_API
4. Tailwind CSS — https://tailwindcss.com/docs
5. Framer Motion — https://www.framer.com/motion/
6. TypeScript — https://www.typescriptlang.org/docs/
7. PostgreSQL Row Level Security — https://www.postgresql.org/docs/current/ddl-rowsecurity.html

---

*Report prepared for college presentation — Bluetooth Proximity Attendance System*
