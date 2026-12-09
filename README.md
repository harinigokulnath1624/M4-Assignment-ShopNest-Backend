# 🛍️ ShopNest – E-Commerce Backend API

[![Architecture Diagram](https://gitdiagram.com/harinigokulnath1624/m4-assignment-shopnest-backend/diagram.png)](https://gitdiagram.com/harinigokulnath1624/m4-assignment-shopnest-backend?utm_source=readme&utm_medium=picture)

A RESTful backend API for **ShopNest**, an e-commerce application, built using Node.js, Express.js, and MongoDB. It provides backend functionality for user authentication, product management, and order processing.

## 🚀 Project Overview

ShopNest Backend is developed using a modular architecture with separation of concerns through routes, controllers, models, and middleware.

The application handles authentication, authorization, database operations, product management, and order processing through RESTful APIs.

## 🛠️ Tech Stack

- **Runtime:** Node.js
- **Backend Framework:** Express.js
- **Database:** MongoDB Atlas
- **ODM:** Mongoose
- **Authentication:** JSON Web Token (JWT)
- **Password Hashing:** bcrypt
- **Environment Variables:** dotenv
- **API Testing:** Postman
- **Deployment:** Render
- **Version Control:** Git & GitHub

## ✨ Features

- RESTful API architecture
- User registration and login
- JWT-based authentication
- Secure password hashing
- Role-based authorization
- Product management
- Order management
- MongoDB Atlas integration
- Centralized error handling
- Request context middleware
- Environment-based configuration
- Postman API collection for testing

## 📁 Project Structure

```text
shopnest-backend/
│
├── config/
│   └── db.js
│
├── controllers/
│   ├── authController.js
│   ├── orderController.js
│   └── productController.js
│
├── middleware/
│   ├── authMiddleware.js
│   ├── errorHandler.js
│   ├── requestContext.js
│   └── roleMiddleware.js
│
├── models/
│   ├── Order.js
│   ├── Product.js
│   └── User.js
│
├── postman/
│   ├── ShopNest_Backend_API.postman_collection.json
│   └── ShopNest_Local.postman_environment.json
│
├── routes/
│   ├── authRoutes.js
│   ├── orderRoutes.js
│   └── productRoutes.js
│
├── utils/
│
├── .env
├── .env.example
├── .gitignore
├── app.js
├── server.js
├── package.json
├── package-lock.json
└── README.md
```

## 📦 Core Modules

### 1. Authentication Module

- User registration
- User login
- Password hashing
- JWT token generation
- Authentication middleware

### 2. Product Module

- Product-related API operations
- Product data management
- MongoDB integration through Mongoose

### 3. Order Module

- Order creation and management
- Order data persistence
- Order-related API operations

### 4. Middleware

- `authMiddleware.js` – Authentication and token verification.
- `roleMiddleware.js` – Role-based access control.
- `errorHandler.js` – Centralized error handling.
- `requestContext.js` – Request context management.

## ⚙️ Installation and Setup

### 1. Clone the repository

```bash
git clone https://github.com/harinigokulnath1624/m4-assignment-shopnest-backend.git
```

### 2. Navigate to the project directory

```bash
cd m4-assignment-shopnest-backend
```

### 3. Install dependencies

```bash
npm install
```

### 4. Configure environment variables

Create a `.env` file in the root directory using `.env.example` as a reference.

Example:

```env
PORT=5000
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
```

Add any additional environment variables required by your implementation.

**Important:** Never commit your `.env` file or expose database credentials and secret keys publicly.

### 5. Start the development server

```bash
npm run dev
```

Or use:

```bash
npm start
```

The server will run at:

```text
http://localhost:5000
```

## 🔗 API Modules

ShopNest Backend provides RESTful endpoints organized into three main route modules:

| Route Module       | Responsibility                       |
| ------------------ | ------------------------------------ |
| `authRoutes.js`    | User registration and authentication |
| `productRoutes.js` | Product-related operations           |
| `orderRoutes.js`   | Order-related operations             |

For the complete API endpoint documentation, request methods, parameters, and example payloads, refer to the included Postman collection.

## 🔐 Authentication & Authorization

- JWT-based authentication is used to secure protected endpoints.
- Passwords are hashed before being stored in MongoDB.
- Authentication middleware verifies user tokens.
- Role-based middleware restricts access to authorized operations.

For protected API requests, include:

```text
Authorization: Bearer <your_jwt_token>
```

## 🗄️ Database

ShopNest uses **MongoDB Atlas** as its cloud database and Mongoose for schema modeling.

The primary database models are:

- **User:** Stores user account and authentication information.
- **Product:** Stores product information.
- **Order:** Stores order-related information.

Database connection logic is maintained separately in `config/db.js`.

## 🧪 API Testing with Postman

The project includes a dedicated `postman/` directory containing:

- `ShopNest_Backend_API.postman_collection.json`
- `ShopNest_Local.postman_environment.json`

To test the APIs:

1. Open Postman.
2. Import the API collection.
3. Import the local environment.
4. Configure the required environment variables.
5. Execute the requests and verify the responses.

## 🌐 Deployment

The backend is deployed on **Render**, with MongoDB Atlas used for cloud database storage.

Deployment steps:

1. Connect the GitHub repository to Render.
2. Configure the Node.js environment.
3. Set the build command to `npm install`.
4. Set the start command according to `package.json`.
5. Configure the required environment variables.
6. Ensure MongoDB Atlas allows connections from the deployed backend.
7. Deploy the application.

## 🔒 Security Practices

- Secure password hashing.
- JWT-based authentication.
- Role-based access control.
- Environment variables for sensitive configuration.
- Centralized error handling.
- Protected API routes.

## 👨‍💻 Author

**Harini Gokulnath**

GitHub: [@harinigokulnath1624](https://github.com/harinigokulnath1624)

Project Repository: [ShopNest Backend](https://github.com/harinigokulnath1624/m4-assignment-shopnest-backend)

---

⭐ If you find this project interesting, feel free to explore the repository!

**Built with Node.js, Express.js & MongoDB.**
