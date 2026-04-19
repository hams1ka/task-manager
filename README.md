#                                                          TaskFlow — Task Manager API & Timeline

A full-stack task management application built with **Node.js**, **Express**, **PostgreSQL**, and **React.js**, featuring a Kanban board, interactive timeline, analytics dashboard, AI-powered task generation, and secure JWT authentication.

![TaskFlow Banner](https://img.shields.io/badge/Stack-Node.js%20%7C%20Express%20%7C%20PostgreSQL%20%7C%20React-6366f1?style=for-the-badge)
![License](https://img.shields.io/badge/License-MIT-22c55e?style=for-the-badge)
![Status](https://img.shields.io/badge/Status-Active-22c55e?style=for-the-badge)

---

##  Table of Contents

- [Overview](#overview)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [System Architecture](#system-architecture)
- [Database Schema](#database-schema)
- [API Reference](#api-reference)
- [Getting Started](#getting-started)
- [Environment Variables](#environment-variables)
- [Project Structure](#project-structure)
- [Keyboard Shortcuts](#keyboard-shortcuts)

---

## Overview

TaskFlow is a production-grade task management platform designed to help individuals track, organize, and visualize their work. It provides a drag-and-drop Kanban board, a Gantt-style timeline view, a real-time analytics dashboard, AI-generated task suggestions, subtask checklists, and comment threads — all secured behind JWT-based authentication.

---

## Features

### Core
- **JWT Authentication** — Secure register/login with bcrypt password hashing and token-based sessions
- **Full CRUD** — Create, read, update, and delete tasks with priority tagging and date ranges
- **Kanban Board** — Drag-and-drop tasks across To Do, In Progress, and Done columns
- **Timeline View** — Gantt-style visual bars showing task duration grouped by status
- **Analytics Dashboard** — Bar chart, pie chart, and line chart breakdowns with a productivity score

### Task Management
- **Subtasks** — Add checklists inside each task with a completion progress bar
- **Comments/Notes** — Log updates and notes directly on tasks with timestamps
- **Priority Tagging** — Low, Medium, High with color-coded glow badges
- **Overdue Detection** — Automatic badge and countdown showing days overdue or remaining
- **Undo Delete** — 5-second undo window after deleting a task

### UX & Productivity
- **AI Task Generator** — Describe a goal, Claude AI breaks it into structured tasks automatically
- **Search & Filter** — Live search with priority and status filters
- **Sort Options** — Sort by priority, due date, or creation date
- **CSV Export** — One-click download of all tasks as a spreadsheet
- **Keyboard Shortcuts** — `N` new task, `/` search, `Esc` close modal
- **Completion Burst** — Particle animation triggered when a task is marked Done
- **Overdue Notifications** — Toast alert on login if tasks are past their due date

---

## Tech Stack

### Backend
| Technology | Purpose |
|---|---|
| Node.js | Runtime environment |
| Express.js | REST API framework |
| PostgreSQL | Relational database |
| bcryptjs | Password hashing (salt rounds: 12) |
| jsonwebtoken | JWT session tokens (7-day expiry) |
| dotenv | Environment variable management |
| nodemon | Development auto-restart |

### Frontend
| Technology | Purpose |
|---|---|
| React.js | UI framework |
| React Router DOM | Client-side routing |
| Axios | HTTP client with JWT interceptor |
| @hello-pangea/dnd | Drag-and-drop Kanban |
| Recharts | Analytics charts |
| date-fns | Date formatting and calculations |
| papaparse | CSV export |
| lucide-react | Icon library |

---

## System Architecture

```
┌─────────────────────────────────────────────────────┐
│                    CLIENT (React)                    │
│  ┌──────────┐  ┌──────────┐  ┌────────────────────┐ │
│  │  Login/  │  │ Kanban / │  │     Analytics      │ │
│  │ Register │  │ Timeline │  │     Dashboard      │ │
│  └──────────┘  └──────────┘  └────────────────────┘ │
│              Axios + JWT Interceptor                 │
└─────────────────────┬───────────────────────────────┘
                      │ HTTP REST
┌─────────────────────▼───────────────────────────────┐
│                EXPRESS API (Port 5000)               │
│  ┌─────────────────┐   ┌───────────────────────────┐│
│  │  /api/auth      │   │  /api/tasks               ││
│  │  POST /register │   │  GET    /                 ││
│  │  POST /login    │   │  POST   /                 ││
│  └─────────────────┘   │  PUT    /:id              ││
│                        │  DELETE /:id              ││
│  JWT Middleware         │  GET    /:id/subtasks     ││
│  ┌─────────────────┐   │  POST   /:id/subtasks     ││
│  │ Verify Token    │   │  PUT    /subtasks/:sid    ││
│  │ Attach user.id  │   │  DELETE /subtasks/:sid    ││
│  └─────────────────┘   │  GET    /:id/comments     ││
│                        │  POST   /:id/comments     ││
│                        │  DELETE /comments/:cid    ││
│                        └───────────────────────────┘│
└─────────────────────┬───────────────────────────────┘
                      │ pg Pool
┌─────────────────────▼───────────────────────────────┐
│              PostgreSQL Database                     │
│  ┌──────────┐  ┌──────────┐  ┌──────────────────┐  │
│  │  users   │  │  tasks   │  │ subtasks/comments│  │
│  └──────────┘  └──────────┘  └──────────────────┘  │
└─────────────────────────────────────────────────────┘
```

---

## Database Schema

```sql
-- Users table
CREATE TABLE users (
  id          SERIAL PRIMARY KEY,
  name        VARCHAR(100) NOT NULL,
  email       VARCHAR(150) UNIQUE NOT NULL,
  password    VARCHAR(255) NOT NULL,        -- bcrypt hashed
  created_at  TIMESTAMP DEFAULT NOW()
);

-- Tasks table
CREATE TABLE tasks (
  id          SERIAL PRIMARY KEY,
  user_id     INTEGER REFERENCES users(id) ON DELETE CASCADE,
  title       VARCHAR(255) NOT NULL,
  description TEXT,
  status      VARCHAR(50) DEFAULT 'todo',   -- todo | in-progress | done
  priority    VARCHAR(50) DEFAULT 'medium', -- low | medium | high
  start_date  DATE,
  end_date    DATE,
  position    INTEGER DEFAULT 0,
  created_at  TIMESTAMP DEFAULT NOW()
);

-- Subtasks table
CREATE TABLE subtasks (
  id          SERIAL PRIMARY KEY,
  task_id     INTEGER REFERENCES tasks(id) ON DELETE CASCADE,
  title       VARCHAR(255) NOT NULL,
  completed   BOOLEAN DEFAULT false,
  created_at  TIMESTAMP DEFAULT NOW()
);

-- Comments table
CREATE TABLE comments (
  id          SERIAL PRIMARY KEY,
  task_id     INTEGER REFERENCES tasks(id) ON DELETE CASCADE,
  user_id     INTEGER REFERENCES users(id) ON DELETE CASCADE,
  content     TEXT NOT NULL,
  created_at  TIMESTAMP DEFAULT NOW()
);
```

---

## API Reference

### Auth Endpoints
| Method | Endpoint | Body | Description |
|---|---|---|---|
| POST | `/api/auth/register` | `{name, email, password}` | Register new user, returns JWT |
| POST | `/api/auth/login` | `{email, password}` | Login, returns JWT |

### Task Endpoints (all require `Authorization: Bearer <token>`)
| Method | Endpoint | Body | Description |
|---|---|---|---|
| GET | `/api/tasks` | — | Get all tasks for user |
| POST | `/api/tasks` | `{title, description, status, priority, start_date, end_date}` | Create task |
| PUT | `/api/tasks/:id` | Any task fields | Update task |
| DELETE | `/api/tasks/:id` | — | Delete task |
| GET | `/api/tasks/:id/subtasks` | — | Get subtasks |
| POST | `/api/tasks/:id/subtasks` | `{title}` | Add subtask |
| PUT | `/api/tasks/subtasks/:sid` | `{title, completed}` | Toggle subtask |
| DELETE | `/api/tasks/subtasks/:sid` | — | Delete subtask |
| GET | `/api/tasks/:id/comments` | — | Get comments |
| POST | `/api/tasks/:id/comments` | `{content}` | Add comment |
| DELETE | `/api/tasks/comments/:cid` | — | Delete comment |

### Example Response — Task Object
```json
{
  "id": 1,
  "user_id": 3,
  "title": "Build REST API endpoints",
  "description": "Implement CRUD operations with Express",
  "status": "in-progress",
  "priority": "high",
  "start_date": "2025-04-04",
  "end_date": "2025-04-08",
  "position": 0,
  "created_at": "2025-04-04T10:23:41.000Z"
}
```

---

## Project Structure

```
task-manager/
├── backend/
│   ├── middleware/
│   │   └── auth.js          # JWT verification middleware
│   ├── routes/
│   │   ├── auth.js          # Register & login routes
│   │   └── tasks.js         # Task CRUD + subtasks + comments
│   ├── db.js                # PostgreSQL pool connection
│   ├── server.js            # Express app entry point
│   ├── .env                 # Environment variables (not committed)
│   └── package.json
└── frontend/
    └── src/
        ├── components/
        │   ├── Notify.jsx   # Toast notification system
        │   ├── Burst.jsx    # Particle burst animation
        │   └── Sidebar.jsx  # Navigation sidebar
        ├── hooks/
        │   └── useKeyboard.js  # Keyboard shortcut handler
        ├── pages/
        │   ├── Login.jsx
        │   ├── Register.jsx
        │   ├── Dashboard.jsx   # Kanban + Timeline view
        │   └── Analytics.jsx   # Charts + productivity score
        ├── api.js           # Axios instance with JWT interceptor
        ├── AuthContext.js   # Global auth state
        └── App.js           # Routes + providers
```

---

*Built as a full-stack portfolio project demonstrating REST API design, relational database modelling, JWT authentication, and modern React UI patterns.*
