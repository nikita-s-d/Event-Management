# Event-Management Backend

A MERN-based Event Planning & Management Platform.

## Features

* JWT Authentication & Role-Based Access
* Event Management
* Proposal & Planning Management
* Budget and Expense Tracking
* Vendor Management
* Task & Timeline Management
* Document Uploads
* Invoice & Report Generation
* Real-Time Notifications using Socket.IO

## Tech Stack

* Node.js
* Express.js
* MongoDB Atlas
* Mongoose
* JWT
* BcryptJS
* Socket.IO
* Multer
* PDFKit

## Project Structure

```text
backend/
├── config/
├── controllers/
├── middleware/
├── models/
├── routes/
├── socket/
├── uploads/
├── utils/
├── server.js
├── seed.js
├── package.json
└── .env.example
```

## Installation

```bash
git clone <repository-url>
cd backend
npm install
npm run dev
```

## Environment Variables

```env
PORT=5000
MONGO_URI=your_mongodb_uri
JWT_SECRET=your_secret_key
CLIENT_URL=http://localhost:5173
```

## API Modules

* Auth
* Users
* Events
* Budgets & Expenses
* Vendors
* Tasks & Timeline
* Documents
* Notifications
* Reports & Analytics

---

Developed for educational and portfolio purposes using the MERN stack.
