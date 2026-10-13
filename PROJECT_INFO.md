# Timely - Interval Timer & Focus Stack Manager

## 🎯 Project Overview

**Timely** is a full-stack productivity web application that helps users manage focus sessions through customizable interval timers and item stacks. The app features a gamification system with streak tracking, user profiles with avatars, and persistent session history to boost productivity and maintain consistent work habits.

---

## 🚀 Live Demo

- **Frontend:** https://timely-jet.vercel.app
- **Backend API:** Deployed on Render

---

## ✨ Key Features

### 🎮 Core Functionality
- **Stack Management:** Create, edit, and organize multiple focus stacks with custom items
- **Interval Timer:** Configurable timer with customizable durations (5 seconds to 1 hour)
- **Session Player:** Interactive player that cycles through stack items with visual and audio feedback
- **Drag & Swap:** Intuitive item reordering within stacks

### 👤 User Experience
- **Passwordless Authentication:** Secure token-based login system
- **Profile Customization:** Choose from 12 unique avatar icons and custom usernames
- **Streak Tracking:** Daily streak system to encourage consistency
- **User Statistics:** Track total sessions, time spent, and items completed
- **Dark Mode:** Full dark/light theme support with system preference detection

### ⚡ Productivity Features
- **Keyboard Shortcuts:** Create and use custom text shortcuts for rapid item creation
- **Vibration Feedback:** Configurable haptic feedback (0-5 intensity levels)
- **Audio Notifications:** Multiple sound options (ding, bell, chime) for timer completion
- **Session History:** Persistent tracking of all completed sessions
- **Completion Modal:** Celebratory feedback with points and session summary

---

## 🛠️ Technical Stack

### Frontend
- **React 19** - Modern UI library with latest features
- **Vite 7** - Next-generation build tool for fast development
- **React Router v7** - Client-side routing
- **Tailwind CSS 3** - Utility-first CSS framework
- **Framer Motion 12** - Advanced animations and transitions
- **Lucide React** - Beautiful icon system
- **Axios** - HTTP client for API communication

### Backend
- **Node.js & Express 5** - Server framework
- **MongoDB & Mongoose 9** - NoSQL database with ODM
- **JWT** - JSON Web Token authentication
- **bcryptjs** - Password hashing for secure token storage
- **Helmet** - Security middleware
- **CORS** - Cross-origin resource sharing
- **Express Rate Limit** - API rate limiting
- **Express Validator** - Request validation middleware
- **Cookie Parser** - Cookie handling

### Security & Performance
- **Token-based authentication** with JWT
- **bcrypt password hashing** for secure credentials
- **Rate limiting** to prevent abuse
- **Helmet.js** for HTTP security headers
- **MongoDB sanitization** to prevent injection attacks
- **Input validation** on all endpoints
- **Custom request logging** middleware

---

## 📊 Database Schema

### User Model
```javascript
{
  hashedToken: String (bcrypt hashed),
  tokenPrefix: String (indexed for fast lookup),
  username: String (2-30 chars),
  avatar: String (avatar1-avatar12),
  streak: {
    current: Number,
    lastActive: Date,
    longest: Number
  },
  stats: {
    totalSessions: Number,
    totalTime: Number,
    totalItems: Number
  },
  shortcuts: [{ key: String, text: String }]
}
```

### Stack Model
```javascript
{
  user: ObjectId (ref: User),
  name: String (max 100 chars),
  note: String (max 500 chars),
  defaultDuration: Number (5-3600 seconds),
  preferences: {
    vibrations: Number (0-5),
    sound: String (enum: none, ding, bell, chime)
  },
  items: [{
    order: Number,
    text: String (max 500 chars),
    createdAt: Date
  }],
  isArchived: Boolean,
  lastPlayed: Date,
  playCount: Number
}
```

### Session Model
```javascript
{
  user: ObjectId (ref: User),
  stack: ObjectId (ref: Stack),
  completedItems: [{
    text: String,
    duration: Number
  }],
  totalDuration: Number,
  settings: { vibrations, sound, duration },
  date: Date
}
```

---

## 🏗️ Architecture & Design Patterns

### Frontend Architecture
- **Component-Based Structure:** Organized into auth, dashboard, layout, player, and stack modules
- **Custom Hooks:** `useAuth`, `useTimer` for reusable logic
- **Context API:** Global authentication state management
- **Protected Routes:** Route guards for authenticated pages
- **Responsive Design:** Mobile-first approach with Tailwind breakpoints

### Backend Architecture
- **MVC Pattern:** Separation of routes, controllers, and models
- **Middleware Chain:** Authentication, validation, rate limiting, and logging
- **RESTful API Design:** Standard HTTP methods and status codes
- **Error Handling:** Centralized error handler middleware
- **Database Indexing:** Optimized queries with compound indexes

### Key Technical Implementations
1. **Passwordless Auth:** Unique token generation and secure storage
2. **Streak Algorithm:** Daily activity tracking with timezone handling
3. **Swap Logic:** Array-based item reordering with order property synchronization
4. **Timer System:** Accurate countdown with pause/resume functionality
5. **Vibration API:** Progressive vibration patterns using Web Vibration API
6. **Audio System:** Preloaded sound assets with playback control

---

## 📁 Project Structure

```
timely/
├── frontend/
│   ├── public/
│   │   ├── sounds/          # Audio files (bell, chime, ding)
│   │   └── avatars/         # Avatar placeholders
│   ├── src/
│   │   ├── components/
│   │   │   ├── auth/        # Login, Register, Profile modals
│   │   │   ├── dashboard/   # Stack cards, Create modal
│   │   │   ├── layout/      # Navbar, Footer, Button, Modal
│   │   │   ├── player/      # Timer display, Points, Completion
│   │   │   └── stack/       # Stack items, Shortcuts
│   │   ├── context/         # Auth context
│   │   ├── hooks/           # useAuth, useTimer
│   │   ├── pages/           # Home, Dashboard, Stack, Player
│   │   ├── utils/           # API client, Helpers
│   │   └── main.jsx         # App entry point
│   └── package.json
│
├── backend/
│   ├── src/
│   │   ├── controllers/     # Auth, User, Stack controllers
│   │   ├── middleware/      # Auth, Validation, Rate limit, Logger
│   │   ├── models/          # User, Stack, Session models
│   │   ├── routes/          # API route definitions
│   │   ├── utils/           # Token generator, Helpers
│   │   ├── app.js           # Express app configuration
│   │   └── server.js        # Server startup
│   └── package.json
│
└── PROJECT_INFO.md          # This file
```

---

## 🔌 API Endpoints

### Authentication
- `POST /api/auth/register` - Create new user account
- `POST /api/auth/login` - Login with token
- `POST /api/auth/logout` - Logout user

### User Management
- `GET /api/user/profile/stats` - Get user statistics
- `PATCH /api/user/profile` - Update username and avatar
- `GET /api/user/shortcuts` - Get user shortcuts
- `POST /api/user/shortcuts` - Create new shortcut
- `PUT/PATCH /api/user/shortcuts/:key` - Update shortcut
- `DELETE /api/user/shortcuts/:key` - Delete shortcut

### Stack Management
- `GET /api/stacks` - Get all user stacks
- `GET /api/stacks/:id` - Get single stack
- `POST /api/stacks` - Create new stack
- `PATCH /api/stacks/:id` - Update stack
- `DELETE /api/stacks/:id` - Delete stack
- `PATCH /api/stacks/:id/items/order` - Swap item positions

### Session Tracking
- `POST /api/stacks/:id/sessions` - Save completed session
- `GET /api/stacks/sessions` - Get session history

---

## 🎨 UI/UX Features

### Visual Design
- **Gradient Accents:** Green to yellow gradient theme throughout
- **Smooth Animations:** Framer Motion transitions for modals, cards, and page changes
- **Glass Morphism:** Backdrop blur effects on navigation
- **Hover States:** Interactive feedback on all clickable elements
- **Loading States:** Skeleton screens and spinners for async operations

### Accessibility
- **ARIA Labels:** Proper semantic HTML and ARIA attributes
- **Keyboard Navigation:** Full keyboard support
- **Focus Management:** Clear focus indicators
- **Responsive Typography:** Scalable text sizes
- **Color Contrast:** WCAG-compliant color combinations

### Mobile Optimization
- **Touch Friendly:** Large tap targets
- **Mobile Menu:** Collapsible navigation
- **Swipe Gestures:** Intuitive mobile interactions
- **Vibration API:** Mobile haptic feedback
- **Responsive Layouts:** Breakpoint-optimized designs

---

## 🚦 Getting Started

### Prerequisites
- Node.js 18+
- MongoDB database
- npm or yarn

### Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd timely
```

2. **Install frontend dependencies**
```bash
cd frontend
npm install
```

3. **Install backend dependencies**
```bash
cd ../backend
npm install
```

4. **Set up environment variables**

Backend `.env`:
```env
PORT=4000
MONGODB_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
FRONTEND_URL=http://localhost:5173
NODE_ENV=development
```

Frontend `.env`:
```env
VITE_API_URL=http://localhost:4000/api
```

5. **Run the development servers**

Terminal 1 (Backend):
```bash
cd backend
npm run dev
```

Terminal 2 (Frontend):
```bash
cd frontend
npm run dev
```

6. **Access the application**
- Frontend: http://localhost:5173
- Backend: http://localhost:4000

---

## 🔐 Security Features

1. **Authentication:** JWT-based token authentication with httpOnly cookies
2. **Password Security:** bcrypt hashing with salt rounds
3. **Rate Limiting:** Prevents brute force attacks (50 requests per 15 minutes)
4. **Input Validation:** Express-validator on all inputs
5. **MongoDB Sanitization:** Prevents NoSQL injection
6. **CORS Protection:** Whitelist-based origin validation
7. **Helmet.js:** Security headers (CSP, XSS protection, etc.)
8. **Token Prefix System:** Fast user lookup without exposing full tokens

---

## 📈 Performance Optimizations

### Frontend
- **Code Splitting:** React lazy loading for routes
- **Memoization:** React.memo and useMemo for expensive computations
- **Debouncing:** Input debouncing for API calls
- **Optimistic Updates:** Instant UI feedback before API confirmation
- **Image Optimization:** Lazy loading and proper sizing

### Backend
- **Database Indexing:** Compound indexes on frequently queried fields
- **Connection Pooling:** MongoDB connection reuse
- **Response Caching:** Appropriate cache headers
- **Payload Compression:** gzip compression middleware
- **Query Optimization:** Lean queries and field selection

---

## 🧪 Development Features

- **Hot Module Replacement (HMR):** Instant feedback during development
- **ESLint:** Code quality and consistency
- **Request Logging:** Detailed API request/response logs
- **Error Handling:** Comprehensive error messages in development mode
- **Validation Middleware:** Automatic request validation with clear error messages

---

## 🎯 Future Enhancements

- [ ] Social features (share stacks, leaderboards)
- [ ] Calendar view for session history
- [ ] Export session data (CSV, PDF)
- [ ] Stack templates and community sharing
- [ ] Advanced statistics and charts
- [ ] Pomodoro timer integration
- [ ] Mobile app (React Native)
- [ ] Collaborative stacks
- [ ] Voice commands
- [ ] Integration with productivity tools (Notion, Todoist)

---

## 📝 Technical Challenges Solved

1. **Swap Logic Bug:** Fixed array index vs order property mismatch in item reordering
2. **Modal Positioning:** Resolved navbar container constraint issue with React fragments
3. **Streak Calculation:** Implemented timezone-aware daily streak tracking
4. **Token Management:** Created secure passwordless authentication system
5. **Real-time Timer:** Accurate countdown with pause/resume functionality
6. **State Synchronization:** Optimistic UI updates with backend confirmation

---

## 👨‍💻 Developer

**Your Name**
- Portfolio: [your-portfolio.com]
- GitHub: [github.com/yourusername]
- LinkedIn: [linkedin.com/in/yourprofile]

---

## 📄 License

This project is licensed under the MIT License - see the LICENSE file for details.

---

## 🙏 Acknowledgments

- Sound effects from [source]
- Icons from Lucide React
- UI inspiration from modern productivity apps
- Community feedback and testing

---

*Built with ❤️ using React, Node.js, and MongoDB*
