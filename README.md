# CampusMart

CampusMart is a full-stack marketplace built for students to buy and sell items within their campus. It provides a more structured alternative to informal channels like WhatsApp groups by offering a dedicated platform for listings, requests, and transactions.

The application is built using the MERN stack, with real-time chat using Socket.io, image uploads handled via Cloudinary, and OTP-based email verification for secure user registration.

---

## Features

* User signup with OTP-based email verification
* Create, edit, and delete listings
* Upload images for listings
* Send and manage purchase requests
* Seller approval system for buyers
* Contact details shared after request acceptance
* Real-time chat between buyer and seller
* Reviews and ratings after completed transactions

---

## Transaction Flow

* **Available**: Item is listed and open for requests
* **Requested**: Multiple buyers can request the item
* **Accepted**: Seller selects one buyer, and the item is locked
* **Sold**: Transaction is completed
* If all requests are declined or cancelled, the item becomes available again

---

## Tech Stack

**Frontend**

* React (Vite)
* Material UI
* Custom CSS

**Backend**

* Node.js
* Express

**Database**

* MongoDB (Mongoose)

**Other Tools**

* Socket.io (real-time communication)
* Cloudinary (image uploads)
* Nodemailer (email service)
* JWT (authentication)

---

## Running the Project Locally

### Backend

```bash
cd backend
npm install
```

Create a `.env` file inside `backend/`:

```env
PORT=5000
MONGO_URI=
JWT_SECRET=
CLOUDINARY_CLOUD_NAME=
CLOUDINARY_API_KEY=
CLOUDINARY_API_SECRET=
EMAIL_USER=
EMAIL_PASS=
CLIENT_URL= # Deployed frontend URL (for CORS)

```

Start the server:

```bash
npm start
```

---

### Frontend

```bash
cd frontend
npm install
```

Create a `.env` file inside `frontend/`:

```env
VITE_API_URL=http://localhost:5000/api
VITE_SOCKET_URL=http://localhost:5000
```

Start the development server:

```bash
npm run dev
```

---

## Production Build

```bash
cd frontend
npm run build
```

This generates the production-ready files in the `dist/` folder.

---

## Notes

This project was built as part of learning full-stack development and addressing a real campus use case. Sensitive data is managed through environment variables and is not included in version control.
