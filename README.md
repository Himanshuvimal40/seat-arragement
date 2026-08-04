# SeatingFlow AI - Employee Seating Management System

An AI-Powered Full-Stack Employee Seating Management System. Designed using React + Vite + Tailwind CSS for the frontend, Node.js + Express.js for the backend API, MongoDB Atlas (with local JSON fallback) for the database, and Google Gemini API to parse seating commands in natural language.

---

## 🚀 Deployment Links & Demo
* **Frontend (Vercel):** *Deployable from client/ folder*
* **Backend (Render):** *Deployable from server/ folder*
* **Database (MongoDB Atlas):** *Fully compatible Mongoose schemas*

---

## ✨ Features

### 📊 Dashboard
* Displays key allocation metrics (Total Employees, Total Seats, Occupied Seats, Available Seats) using visual card designs.
* Shows real-time department allocation breakdown.

### 👥 Employee Management (CRUD)
* Full interface to **Add, Edit, View, and Delete** employees.
* Pre-validates seat availability to avoid duplicate allocations.
* Triggers a confirmation dialog prior to any deletion.

### 🪑 Seating Layout
* Displays a grid layout of seats A1 to E4.
* Uses responsive indicators:
  * **Green border/text** = Available seat.
  * **Blue border/text** = Occupied seat.
* Clicking any seat opens a detailed inspector pane to view employee details, assign an unassigned employee, or unassign the seat.
* Updates the database and UI instantly.

### 🤖 AI Assistant (Admin Panel)
* Natural language command console executing operations like:
  * *"Move Rahul from A2 to B4"*
  * *"Assign Priya to seat C3"*
  * *"Swap seats of Rahul and Anjali"*
  * *"Remove Amit from his seat"*
  * *"Allocate the next available seat to John"*
* Double parsing logic:
  * **Gemini AI Active:** Reads the exact database state (names, numbers, occupancy) and calls Gemini `gemini-2.5-flash` to return a structured JSON action plan.
  * **Local Regex Parser:** Fallback parser that matches standard queries offline/without key configuration.
* Successful AI updates prompt visual glowing, pulsing highlights on the affected seats.

---

## 🛠️ Tech Stack
* **Frontend:** React.js (Vite), Tailwind CSS, React Router, Axios, Lucide Icons
* **Backend:** Node.js, Express.js
* **Database:** MongoDB Atlas (Mongoose) / Local JSON File DB fallback
* **AI Integration:** Google Gemini API (Free tier)

---

## 📂 Folder Structure

```
client/                 # Frontend React Application
  ├── public/           # Static assets & favicons
  └── src/
      ├── components/   # Modular UI elements
      ├── pages/        # Route pages (Dashboard, Employees, Seating, AI)
      ├── services/     # Axios API handlers (api.js)
      ├── App.jsx       # Routing & Shell
      └── index.css     # Tailwind & Custom styles
server/                 # Backend Node/Express API
  ├── controllers/      # Route controllers (seatingController.js)
  ├── data/             # Local database backup storage (db.json)
  ├── models/           # MongoDB schemas (if MONGO_URI is set)
  ├── routes/           # REST endpoints (api.js)
  └── utils/
      ├── ai.js         # Gemini API & Regex parser
      ├── db.js         # MongoDB/JSON database abstraction layer
      └── server.js     # Express starter entrypoint
package.json            # Root configuration for monorepo running
.env                    # Environment credentials
```

---

## ⚙️ Environment Variables
Create a `.env` file in the root directory:
```env
PORT=5000
MONGO_URI=your_mongodb_atlas_connection_string
GEMINI_API_KEY=your_google_gemini_api_key
```
*Note: If `MONGO_URI` is left blank, the server automatically initializes and reads/writes to a local JSON database file (`server/data/db.json`).*

---

## 🔌 API Endpoints
* **Dashboard:** `GET /api/dashboard`
* **Employees:**
  * `GET /api/employees` - List all employees
  * `POST /api/employees` - Create employee
  * `PUT /api/employees/:id` - Update employee details
  * `DELETE /api/employees/:id` - Delete employee
* **Seats:** `GET /api/seats`
* **Seating Operations:**
  * `POST /api/assign-seat` - Assign or clear seat allocation manually
  * `POST /api/ai-command` - Parse and execute natural language command

---

## 💻 Local Installation & Run Guide

### 1. Clone the repository and go to directory:
```bash
git clone <your-repository-url>
cd <repository-folder>
```

### 2. Install dependencies:
To install dependencies for root, client, and server at once:
```bash
npm run install-all
```

### 3. Run Development Server:
To start both the backend API (port 5000) and frontend interface (port 5173) concurrently:
```bash
npm run dev
```

---

## 🔮 Future Improvements
* Multi-floor office layout maps.
* Multi-role authorization (Viewer, Administrator).
* Advanced seating optimization algorithms using Gemini.
