# 🍽️ Food Delivery System

A full-stack food delivery application with React frontend and Node.js/Express backend.

## 📋 Prerequisites

- Node.js (v14 or higher)
- MySQL (v5.7 or higher)
- npm

## 🚀 Setup Instructions

### 1. **Database Setup**

1. Open MySQL command line or MySQL Workbench
2. Run the SQL script to create database and tables:
   ```bash
   mysql -u root -p < backend/database.sql
   ```
   Or copy-paste the contents of `backend/database.sql` into MySQL client

3. Verify the database was created:
   ```bash
   mysql -u root -p
   USE food_delivery;
   SHOW TABLES;
   ```

### 2. **Backend Setup**

Navigate to the backend directory:
```bash
cd backend
npm install
```

Configure environment variables:
- The `.env` file is already created with default settings
- Update credentials if your MySQL is configured differently:
  ```
  PORT=5000
  DB_HOST=localhost
  DB_USER=root
  DB_PASSWORD=password
  DB_NAME=food_delivery
  ```

Start the backend server:
```bash
npm run dev
```

You should see:
```
✓ Server running on http://localhost:5000
✓ MySQL Connected successfully
```

### 3. **Frontend Setup**

In a new terminal, navigate to the root directory:
```bash
npm install
npm run dev
```

The application will start at `http://localhost:5173`

## 📁 Project Structure

```
food-delivery/
├── backend/
│   ├── routes/          # API endpoints
│   ├── db.js            # Database connection
│   ├── server.js        # Express server
│   ├── database.sql     # Database schema & seed data
│   ├── .env             # Environment variables
│   └── package.json
│
├── src/
│   ├── App.jsx          # Main React component
│   ├── main.jsx         # Entry point
│   └── index.css
│
└── package.json
```

## 🔗 API Endpoints

### Restaurants
- `GET /api/restaurants` - Get all restaurants
- `GET /api/restaurants/:id/menu` - Get restaurant menu

### Orders
- `GET /api/orders` - Get all orders
- `POST /api/orders` - Create new order
- `PUT /api/orders/:id` - Update order status

### Customers
- `GET /api/customers` - Get all customers
- `POST /api/customers` - Add new customer

### Delivery
- `GET /api/delivery` - Get all delivery personnel
- `PUT /api/delivery/:id` - Update delivery status

## 🛠️ Error Handling

The application now includes:
- ✅ Proper try-catch error handling
- ✅ User-friendly error notifications
- ✅ CORS configuration for frontend-backend communication
- ✅ Input validation on all API endpoints
- ✅ Detailed error messages in console logs

## 🐛 Troubleshooting

### "Failed to load restaurants. Backend may not be running"
- Check if backend server is running on port 5000
- Verify MySQL is running
- Check `.env` file in backend directory

### "MySQL Connection Error"
- Ensure MySQL is running
- Verify credentials in `.env` match your MySQL setup
- Run the database.sql script to create tables

### Port already in use
- Backend: `kill $(lsof -t -i:5000)` or change PORT in .env
- Frontend: `kill $(lsof -t -i:5173)` or Vite will use next available port

## 📝 Features

- 🏪 Browse restaurants with menus
- 🛒 Add items to cart and place orders
- 📦 Track order status in real-time
- 👥 Customer management
- 🚴 Delivery personnel tracking
- 📊 Analytics dashboard

## 🎨 Tech Stack

**Frontend:**
- React 19
- Vite (bundler)
- Inline Tailwind-like styling

**Backend:**
- Node.js
- Express.js
- MySQL2

## 📝 Notes

- Default customer ID is hardcoded to 1 (proper authentication recommended for production)
- All API responses now include proper error messages
- Frontend gracefully handles backend failures with user notifications

## 🤝 Support

Check console logs for detailed error messages if something isn't working.
