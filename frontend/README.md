# Event-Management Frontend

A real-time Event Planning & Management Platform built with React and Vite.

## Features

* Responsive Dashboard UI
* JWT Authentication
* Role-Based Access (Admin, Manager, Client, Vendor)
* Event Management
* Budget & Expense Tracking
* Vendor Management
* Task & Timeline Management
* Document Management
* Notifications & Messaging
* Analytics Dashboard
* Real-Time Updates using Socket.IO

## Tech Stack

* React.js
* Vite
* React Router DOM
* Tailwind CSS
* Axios
* Context API
* Chart.js
* Socket.IO Client

## Project Structure

```text
frontend/
├── public/
├── src/
│   ├── assets/
│   ├── components/
│   ├── contexts/
│   ├── layouts/
│   ├── pages/
│   ├── routes/
│   ├── services/
│   └── utils/
├── index.html
├── package.json
├── vite.config.js
├── tailwind.config.js
└── README.md
```

## Installation

```bash
git clone <repository-url>
cd frontend
npm install
npm run dev
```

## Environment Variables

Create a `.env` file:

```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

---

Developed as a MERN Stack capstone project for event planning and management.
