# Restaurant Reservation and Management System

A cross-platform restaurant reservation and management application built with **React Native, Expo, Node.js, Express, TypeScript, and MongoDB**.

The system provides an integrated platform for customers to discover restaurants, make table reservations, pre-order food, manage invoices and payments, and interact with an AI-powered chatbot. It also provides dedicated management features for restaurant staff and administrators.

---

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [User Roles](#user-roles)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Prerequisites](#prerequisites)
- [Installation and Setup](#installation-and-setup)
  - [1. Clone the Repository](#1-clone-the-repository)
  - [2. Backend Setup](#2-backend-setup)
  - [3. Frontend Setup](#3-frontend-setup)
  - [4. Run the Application](#4-run-the-application)
- [Environment Configuration](#environment-configuration)
- [Application Usage](#application-usage)
- [Testing](#testing)
- [Project Documentation](#project-documentation)
- [Security and Configuration Notes](#security-and-configuration-notes)
- [Known Limitations](#known-limitations)
- [Contributors](#contributors)
- [License](#license)

---

## Overview

The **Restaurant Reservation and Management System** is designed to simplify the restaurant reservation process and improve daily restaurant operations.

Customers can browse available restaurants, check table availability, make reservations, pre-order food, and manage their booking information through a cross-platform application.

Restaurant staff can manage reservations, check in customers, process food orders, and update reservation statuses. Administrators can manage users, restaurants, tables, menus, reviews, and business reports.

The project also includes integrations with the **VNPAY Sandbox payment gateway** and the **Google Gemini API** to support online payment workflows and AI-powered restaurant assistance.

The application consists of two main components:

- **Frontend:** A cross-platform mobile and web application built with React Native and Expo.
- **Backend:** A RESTful API built with Node.js, Express, TypeScript, and MongoDB.

## Key Features

### 1. Customer Features

- Create an account and log in securely.
- View and explore available restaurants.
- Search for restaurants and browse restaurant information.
- View restaurant details, opening hours, tables, and menus.
- Check table availability based on reservation date, time, and number of guests.
- Create, view, and manage table reservations.
- Pre-order food and manage order details.
- View invoices and payment information.
- Make prepayments through the VNPAY Sandbox integration.
- Submit restaurant reviews after completing a reservation.
- Receive and manage in-app notifications.
- Ask the AI chatbot for restaurant and menu information.

### 2. Staff Features

- Access the staff dashboard.
- View and manage restaurant reservations.
- Confirm, reject, or cancel reservations according to business rules.
- Check in customers.
- View and process customer food orders.
- Update order statuses.
- Complete reservations after the required operations have been performed.

### 3. Admin Features

- Access the administration dashboard.
- Manage user accounts and user roles.
- Manage restaurant information.
- Create and manage restaurant tables.
- Manage food categories and menu items.
- Review and moderate customer reviews.
- View business overview and reports.
- Process eligible refund requests through the VNPAY Sandbox integration.

### 4. Payment Integration

- Support configurable prepayment policies for each restaurant.
- Support deposit-based or full-prepayment configurations.
- Generate invoices based on reservation fees and food orders.
- Integrate with the VNPAY Sandbox payment gateway.
- Verify payment results through signed server-to-server callbacks and transaction queries.
- Support refund requests and administrative refund processing.

**Note:** The current payment integration is intended for Sandbox testing. It does not represent a production payment service or process real customer payments.

### 5. AI Chatbot

- Integrate the Google Gemini API.
- Answer questions about restaurant information and menu items.
- Provide restaurant-related assistance through a conversational interface.
- Use public restaurant and menu information as the chatbot's context.

The chatbot is designed for informational purposes and does not directly modify reservations, orders, payments, or user accounts.

---

## User Roles

The system defines three primary user roles:

| Role | Description |
|---|---|
| Customer | Browses restaurants, makes reservations, orders food, views invoices, makes payments, and submits reviews. |
| Staff | Handles reservations, customer check-ins, food orders, and daily restaurant operations. |
| Admin | Manages users, restaurants, tables, menus, reviews, and system reports. |

---

## Technology Stack

### Frontend

| Technology | Purpose |
|---|---|
| React Native | Building the cross-platform application interface. |
| Expo | Application development and platform support. |
| TypeScript | Type-safe application development. |
| Expo Router | File-based navigation and route management. |
| Axios | Communicating with the backend REST API. |
| Expo SecureStore | Secure token storage on supported native platforms. |
| AsyncStorage | Client-side storage for the web platform. |

### Backend

| Technology | Purpose |
|---|---|
| Node.js | JavaScript runtime environment. |
| Express.js | Building RESTful API endpoints. |
| TypeScript | Type-safe backend development. |
| Mongoose | MongoDB object modeling and database operations. |
| JSON Web Token (JWT) | Authentication and session authorization. |
| bcryptjs | Password hashing. |
| Zod | Request data validation. |

### External Services

| Service | Purpose |
|---|---|
| MongoDB Atlas | Cloud database hosting. |
| Google Gemini API | AI-powered chatbot functionality. |
| VNPAY Sandbox | Online payment and refund workflow testing. |

### Development Tools

- Visual Studio Code
- Git and GitHub
- npm
- Expo CLI
- ESLint
- TypeScript Compiler

---

## System Architecture

The application follows a client-server architecture.

1. The React Native application provides the user interface for Customer, Staff, and Admin.
2. The frontend communicates with the backend through RESTful API requests.
3. The Express backend handles authentication, authorization, business logic, and data validation.
4. MongoDB stores application data, including users, restaurants, tables, reservations, menus, orders, invoices, payments, reviews, and notifications.
5. External services are integrated through the backend when required.

**Architecture overview:**

```text
+--------------------------------------+
|         Frontend Application         |
|       React Native + Expo            |
|                                      |
|   Customer | Staff | Admin           |
+------------------+-------------------+
                   |
                   | HTTP / REST API
                   |
+------------------v-------------------+
|             Backend API              |
|       Node.js + Express + TS          |
|                                      |
| Authentication | Authorization       |
| Reservation    | Order Management    |
| Invoice        | Payment Processing  |
| Chatbot        | Notifications       |
+----------+----------------+----------+
           |                |
           |                |
+----------v------+  +------v-----------+
|    MongoDB      |  | External Services|
|    Mongoose     |  |                  |
|                 |  | Gemini API       |
| Application    |  | VNPAY Sandbox    |
| Data            |  |                  |
+-----------------+  +------------------+
```

---

## Prerequisites

Before installing the project, make sure the following tools and services are available:

- **Node.js:** Version 22.13 or later (Node.js 24 is recommended).
- **npm:** Installed with Node.js.
- **MongoDB:** MongoDB Atlas or a MongoDB replica set.
- **Git:** For cloning and managing the repository.
- **Expo Go:** Required when testing on a compatible Android or iOS device.
- **Code Editor:** Visual Studio Code or another preferred editor.

**Important:** The backend uses MongoDB transactions. A standalone MongoDB server is not supported; use MongoDB Atlas or a properly configured replica set.

---

## Installation and Setup

### 1. Clone the Repository

Open a terminal and run:

```bash
git clone https://github.com/ntdat08/restaurant-reservation-system.git
cd restaurant-reservation-system
```

### 2. Backend Setup

Navigate to the backend directory:

```bash
cd backend
npm ci
```

Create the backend environment file from the example:

**Windows PowerShell:**

```powershell
Copy-Item .env.example .env
```

**macOS / Linux:**

```bash
cp .env.example .env
```

Open `backend/.env` and configure the required environment variables.

At minimum, configure:

- `MONGODB_URI`: MongoDB connection string.
- `JWT_SECRET`: A strong secret key containing at least 32 characters.
- `PORT`: Backend server port. The default project configuration uses `5000`.

Generate a secure JWT secret with:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

To create the initial administrator account, configure the following variables in `backend/.env`:

- `ADMIN_NAME`
- `ADMIN_EMAIL`
- `ADMIN_PASSWORD`

Then run:

```bash
npm run create-admin
```

Start the backend development server:

```bash
npm run dev
```

The backend should now be available at:

```text
http://localhost:5000
```

Check the backend health endpoint:

```text
http://localhost:5000/api/health
```

A successful response should indicate:

- `success: true`
- `database: connected`

### 3. Frontend Setup

Open a **new terminal** at the project root directory:

```bash
npm ci
```

Create the frontend environment file:

**Windows PowerShell:**

```powershell
Copy-Item .env.example .env
```

**macOS / Linux:**

```bash
cp .env.example .env
```

Configure the backend API address in the root `.env` file:

```env
EXPO_PUBLIC_API_URL=http://localhost:5000/api
```

The address above is suitable when the frontend runs on the same computer as the backend.

If you test the application on a physical mobile device using Expo Go, replace `localhost` with the local IPv4 address of the computer running the backend.

For example:

```env
EXPO_PUBLIC_API_URL=http://192.168.1.10:5000/api
```

Replace the example IP address with your computer's actual IPv4 address.

On Windows, find the IPv4 address by running:

```powershell
ipconfig
```

Make sure the computer and mobile device are connected to the same Wi-Fi network.

### 4. Run the Application

Start the frontend from the project root:

```bash
npm start
```

Expo will display the available development options.

- Press `w` to open the web application.
- Scan the QR code using Expo Go on a compatible Android or iOS device.

**Important:** Keep the backend server running while using the application. If the frontend cannot connect to the backend, check the API URL, network connection, and firewall settings.

---

## Environment Configuration

The project uses separate environment files for the frontend and backend.

| File | Purpose |
|---|---|
| `.env` | Frontend configuration, including the public backend API URL. |
| `backend/.env` | Backend configuration, including database credentials, JWT secret, and external service credentials. |

The repository provides example files:

- `.env.example`
- `backend/.env.example`

Optional integrations require additional backend configuration:

### Google Gemini API

Configure the Gemini API key and model in `backend/.env`:

```env
GEMINI_API_KEY=your_gemini_api_key
GEMINI_MODEL=your_available_gemini_model
```

Use a model that is available to your Google AI Studio project.

### VNPAY Sandbox

Configure the VNPAY Sandbox credentials and related settings in `backend/.env` according to the provided backend example and VNPAY developer documentation.

The integration requires the appropriate merchant information, hash secret, callback configuration, and server networking settings.

For actual IPN testing, the backend must be reachable by VNPAY through a public HTTPS endpoint.

For detailed configuration instructions, refer to [CHATBOT-PAYMENT.md](docs/CHATBOT-PAYMENT.md).

**Security warning:** Never commit real API keys, database credentials, JWT secrets, or VNPAY credentials to GitHub.

---

## Application Usage

The following workflow provides a general guide for demonstrating the system.

### 1. Administrator Setup

1. Log in using the initial Admin account.
2. Create a restaurant and configure its information.
3. Set restaurant opening hours and reservation policies.
4. Create restaurant tables.
5. Add food categories and menu items.
6. Create Customer accounts and assign the Staff role to an appropriate account when needed.

After changing a user's role, that user should log in again because previously issued authentication tokens are invalidated.

### 2. Customer Reservation

1. Register or log in as a Customer.
2. Browse the available restaurants.
3. Select a restaurant and view its information.
4. Choose a reservation date, time, and number of guests.
5. Check available tables.
6. Select a suitable table and submit the reservation.
7. Open the reservation details to view its current status.

### 3. Food Ordering and Payment

1. Open the reservation details.
2. Select food items from the restaurant menu.
3. Review and save the pre-order.
4. Generate the invoice.
5. Proceed to the VNPAY Sandbox checkout.
6. Return to the application and check the payment status.

The backend verifies payment results through signed VNPAY notifications or transaction queries. A return page alone is not treated as proof of successful payment.

### 4. Staff Operations

1. Log in as Staff.
2. View the reservation list.
3. Review and confirm eligible reservations.
4. Check in customers according to the reservation time.
5. View and process food orders.
6. Update order statuses.
7. Complete the reservation after all required operations have been completed.

### 5. Admin Operations

1. Log in as Admin.
2. Manage user accounts and roles.
3. Update restaurant, table, and menu information.
4. Moderate customer reviews.
5. View business reports.
6. Process eligible refund requests through the Sandbox payment integration.

---

## Testing

The project includes frontend and backend checks to verify code quality and core application behavior.

### Frontend Checks

Run these commands from the project root:

```bash
npm run lint
npx tsc --noEmit
```

To generate a web production bundle:

```bash
npx expo export --platform web
```

### Backend Checks

Run these commands from the `backend` directory:

```bash
npm run type-check
npm run build
npm test
```

### Integration Testing

Integration tests require a separate MongoDB test database configured through `TEST_MONGODB_URI`.

Configure this variable in `backend/.env` using a test database with permission to create and delete databases, then run:

```bash
npm run test:integration
```

**Important:** Do not use a production database for integration tests. If `TEST_MONGODB_URI` is not configured, the integration tests are skipped. A skipped test must not be considered a passed test.

For the recorded verification results and detailed testing limitations, see [VALIDATION.md](docs/VALIDATION.md).

---

## Project Documentation

Additional technical documents are available in the `docs` directory:

| Document | Description |
|---|---|
| [API.md](docs/API.md) | Backend REST API endpoints, request/response contracts, and business rules. |
| [VALIDATION.md](docs/VALIDATION.md) | Verification results, testing status, and known limitations. |
| [CHATBOT-PAYMENT.md](docs/CHATBOT-PAYMENT.md) | Configuration and testing instructions for Gemini and VNPAY Sandbox. |

The project also includes environment example files for frontend and backend configuration.

---

## Security and Configuration Notes

- Passwords are hashed before being stored in the database.
- JWT authentication is used to identify authenticated users.
- Role-based access control restricts operations according to Customer, Staff, and Admin permissions.
- Backend request validation is implemented using Zod.
- Payment notifications and transaction queries are verified on the backend.
- Sensitive credentials must be stored in environment variables and must never be exposed through frontend public environment variables.
- MongoDB transactions and reservation conflict checks help prevent overlapping bookings for the same table.

---

## Known Limitations

The current project is a course project and has several limitations that should be considered:

- VNPAY integration is configured for Sandbox testing and has not been verified as a production payment service.
- Actual Gemini API behavior depends on a valid API key and an available model; live integration testing must be performed with valid credentials.
- Full database integration testing requires a separate MongoDB test environment.
- In-app notifications are supported, but push notifications are not currently implemented.
- Staff and Admin permissions are not restricted to individual restaurant branches.
- The chatbot provides informational responses and may occasionally generate inaccurate information.
- Additional security, scalability, and deployment testing is required before production use.

---

## License

This project is licensed under the [MIT License](LICENSE).
