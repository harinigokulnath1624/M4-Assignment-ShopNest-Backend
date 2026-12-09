# 🛒 ShopNest – E-Commerce Backend

A robust and scalable RESTful backend API for **ShopNest**, an e-commerce application built using Node.js, Express.js, and MongoDB.

The project focuses on developing a production-ready backend with clean architecture, secure API development, structured error handling, and efficient database management.

> **Note:** The backend is being developed independently of the existing React frontend. Frontend and backend integration is intentionally not included at this stage.

---

## 🚀 Project Overview

ShopNest Backend provides the server-side foundation for an e-commerce platform. It handles business logic, data management, authentication, product operations, order processing, and other essential e-commerce functionalities.

### Key Objectives

- Build a scalable and maintainable Express.js application.
- Follow a modular MVC-based architecture.
- Implement secure authentication and authorization.
- Design RESTful APIs for e-commerce operations.
- Integrate MongoDB using Mongoose.
- Implement centralized error handling and input validation.
- Follow backend development best practices.

---

## 🛠️ Tech Stack

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime |
| Express.js | Backend framework |
| MongoDB | NoSQL database |
| Mongoose | MongoDB object modeling |
| JWT | Authentication |
| bcrypt | Password hashing |
| dotenv | Environment variable management |
| CORS | Cross-origin resource sharing |


---

## 📁 Project Structure

```text
shopnest-backend/
│
├── src/
│   ├── config/
│   │   └── db.js
│   │
│   ├── controllers/
│   │
│   ├── models/
│   │
│   ├── routes/
│   │
│   ├── middlewares/
│   │
│   ├── services/
│   │
│   ├── utils/
│   │
│   ├── validators/
│   │
│   └── app.js
│
├── server.js
├── .env
├── .env.example
├── .gitignore
├── package.json
└── README.md
```

---

## ✨ Core Features

### 1. Authentication & Authorization
- User registration and login.
- Secure password hashing.
- JWT-based authentication.
- Protected routes.
- Role-based authorization.

### 2. User Management
- Create and manage user accounts.
- Retrieve user profile information.
- Update profile details.
- Manage user information securely.

### 3. Product Management
- Create, retrieve, update, and delete products.
- Retrieve individual product details.
- Product categorization.
- Product search and filtering.
- Product stock management.

### 4. Shopping Cart
- Add products to cart.
- Update product quantities.
- Remove products from cart.
- Retrieve cart details.
- Calculate cart totals.

### 5. Order Management
- Create orders.
- Retrieve order details.
- View user order history.
- Update order status.
- Manage order information.

### 6. API Security & Error Handling
- Centralized error-handling middleware.
- Environment-based configuration.

---

## ⚙️ Installation & Setup

### Prerequisites

Make sure you have the following installed:

- Node.js
- npm
- MongoDB (local installation or MongoDB Atlas)
- Git

### 1. Clone the Repository

```bash
git clone <your-repository-url>
```

### 2. Navigate to the Project Directory

```bash
cd shopnest-backend
```

### 3. Install Dependencies

```bash
npm install
```

### 4. Configure Environment Variables

Create a `.env` file in the root directory.

```env
PORT=5000
NODE_ENV=development
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_secret_key
```

Refer to `.env.example` for the required environment variables.

### 5. Start the Development Server

```bash
npm run dev
```

To start the server in production mode:

```bash
npm start
```

---

## 🔗 API Base URL

```text
http://localhost:5000/api
```

API endpoints will be organized into separate route modules for better maintainability.

---

## 🧪 Testing

API endpoints can be tested using tools such as:

- Postman
- Thunder Client
- cURL

Test authentication, request validation, CRUD operations, authorization, and error responses independently.

---

## 🔐 Security Practices

- Passwords are hashed before storing them in the database.
- JWT is used for authentication.
- Sensitive credentials are stored in environment variables.
- Protected routes enforce authentication and authorization.
- Request validation helps prevent invalid data.
- Security middleware helps protect API endpoints.

---

## 📌 Development Approach

This project is developed with a focus on:

- Clean and modular code organization.
- Separation of concerns.
- Reusable middleware and utility functions.
- REST API design principles.
- Database schema design.
- Secure backend development.
- Scalability and maintainability.

---

## 🚧 Project Status

**Development in Progress**

The backend is being developed as a standalone application. The existing ShopNest React frontend will remain separate until the backend development is completed.

---

## 👩‍💻 Author

**Harini G**

Aspiring Full Stack Developer

---

⭐ If you find this project interesting, feel free to explore the repository and follow its development journey!
