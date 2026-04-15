# StudySync — Smart Study Group Matcher

A production-ready full-stack web app that intelligently matches college students with compatible study partners.

---

## Tech Stack

| Layer | Choice | Why |
|---|---|---|
| Frontend | Next.js 14 App Router + TypeScript | File-based routing, RSC, great DX |
| Styling | Tailwind CSS + ShadCN-style components | Fast, consistent dark UI |
| State | Zustand (persisted) | Lightweight, no boilerplate |
| Backend | Next.js Route Handlers | Co-located API, no separate server needed |
| Database | MongoDB + Mongoose | Flexible schema, great for social graphs |
| Auth | **JWT (custom)** | Stateless, works with Socket.io, no OAuth complexity needed for MVP |
| Real-time | Socket.io (custom Node server) | Full-duplex, rooms, typing indicators |
| Validation | Zod | Runtime + compile-time safety |
| Forms | React Hook Form + Zod resolver | Performant, type-safe forms |

> **Why JWT over NextAuth?** NextAuth adds OAuth complexity and session DB overhead. Since we need Socket.io auth too (token passed on connect), a single JWT strategy is simpler and more consistent across HTTP + WebSocket layers.

---

## Folder Structure

```
studysync/
├── app/
│   ├── (auth)/              # Login / Signup pages (no sidebar)
│   ├── (dashboard)/         # Protected pages with sidebar
│   │   ├── dashboard/       # Overview + stats
│   │   ├── matches/         # Top 5 matches with score breakdown
│   │   ├── groups/          # Create / view study groups
│   │   ├── chat/[groupId]/  # Real-time group chat
│   │   ├── sessions/        # Schedule + view sessions
│   │   ├── profile/         # Edit profile (drives matching)
│   │   └── notifications/   # All notifications
│   ├── api/                 # Route Handlers
│   │   ├── auth/            # signup, login, me
│   │   ├── users/           # profile CRUD, public profile
│   │   ├── matches/         # compute + accept/reject
│   │   ├── groups/          # CRUD + join + messages
│   │   ├── sessions/        # schedule + status + rate
│   │   ├── notifications/   # list + mark read
│   │   └── suggestions/     # smart group/user suggestions
│   ├── layout.tsx           # Root layout (dark mode, Toaster)
│   └── page.tsx             # Landing page
├── components/
│   ├── ui/                  # Button, Card, Badge, Input, Avatar, Progress…
│   ├── dashboard/           # Sidebar, SuggestionsPanel
│   ├── matching/            # MatchCard, ScoreBar
│   └── shared/              # NotificationBell, MobileNav
├── hooks/
│   ├── useAuthStore.ts      # Zustand auth state (persisted)
│   ├── useApi.ts            # Axios instance with auth header
│   ├── useSocket.ts         # Persistent Socket.io connection
│   └── useToast.ts          # Toast notification hook
├── lib/
│   ├── auth/jwt.ts          # Sign / verify / extract JWT
│   ├── db/mongoose.ts       # Singleton DB connection
│   ├── matching/algorithm.ts # Weighted scoring engine
│   └── utils/               # API helpers, cn(), mailer
├── models/                  # Mongoose schemas
│   ├── User.ts
│   ├── Match.ts
│   ├── Group.ts
│   ├── Message.ts
│   ├── Session.ts
│   └── Notification.ts
├── types/index.ts           # Shared TypeScript interfaces
├── server.js                # Custom Node server (Next.js + Socket.io)
└── .env.local               # Environment variables
```

---

## Matching Algorithm

**Total score: 100 points**

| Factor | Weight | Logic |
|---|---|---|
| Subject overlap | **40 pts** | Jaccard similarity of subject sets |
| Availability overlap | **30 pts** | Total overlapping minutes (capped at 4h = full score) |
| Skill complementarity | **20 pts** | Same level = 20, 1 apart = 15, 2 apart (mentor pair) = 20 |
| Goal alignment | **10 pts** | 5 pts per shared goal, capped at 10 |

The skill scoring uses a **U-curve**: same level (peer study) and max difference (mentorship) both score highest. One level apart scores slightly lower.

Each match includes a human-readable **explanation array**:
```
"You both study DBMS and DSA (2 shared subjects)"
"You're both free on Mon 18:00–20:00"
"Advanced can mentor Beginner — ideal study pair"
"Shared goals: exam preparation, revision"
```

---

## API Routes

```
POST   /api/auth/signup
POST   /api/auth/login
GET    /api/auth/me

GET    /api/users/profile
PUT    /api/users/profile
GET    /api/users/[userId]

GET    /api/matches              # compute + return top 5
PATCH  /api/matches/[matchId]    # accept | reject

GET    /api/groups               # user's groups
POST   /api/groups               # create group
GET    /api/groups/[groupId]
DELETE /api/groups/[groupId]
POST   /api/groups/[groupId]/join
GET    /api/groups/[groupId]/messages
POST   /api/groups/[groupId]/messages

GET    /api/sessions             # upcoming sessions
POST   /api/sessions             # schedule session
PATCH  /api/sessions/[sessionId] # update status/link
DELETE /api/sessions/[sessionId]
POST   /api/sessions/[sessionId]/rate

GET    /api/notifications
PATCH  /api/notifications        # mark all read

GET    /api/suggestions          # smart group + user suggestions
```

---

## Real-time Architecture

```
Browser ──WebSocket──► Custom Node server (server.js)
                              │
                    Socket.io Server
                              │
              ┌───────────────┼───────────────┐
         group:{id}      user:{id}       (rooms)
              │               │
         new-message    new-notification
         user-typing    member-joined
```

- `server.js` wraps Next.js with a raw `http.Server` + `Socket.io`
- `global.io` is set on the Node process so API route handlers can emit events
- Each user joins their personal room (`user:{id}`) for notifications
- Each chat page joins the group room (`group:{id}`) for messages

---

## Database Indexes

```js
User:    { subjects: 1 }, { skillLevel: 1 }, { college: 1 }, { "availability.day": 1 }
Match:   { users: 1 } (unique), { score: -1 }
Group:   { members: 1 }, { subject: 1 }
Message: { group: 1, createdAt: -1 }
Session: { group: 1, scheduledAt: 1 }, { status: 1, scheduledAt: 1 }
Notification: { user: 1, read: 1, createdAt: -1 }
```

---

## Getting Started

```bash
# 1. Install dependencies
npm install --legacy-peer-deps

# 2. Set up environment
cp .env.local .env.local   # edit MONGODB_URI and JWT_SECRET

# 3. Run development server (Next.js + Socket.io)
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

---

## Environment Variables

```env
MONGODB_URI=mongodb://localhost:27017/studysync
JWT_SECRET=your-super-secret-key
NEXTAUTH_URL=http://localhost:3000
NEXT_PUBLIC_SOCKET_URL=http://localhost:3000

# Optional — email notifications
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your@email.com
SMTP_PASS=your-app-password
```
