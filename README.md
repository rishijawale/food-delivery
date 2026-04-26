# Food Delivery System

Final full-stack food delivery app with a clear role-based flow:

- Customer login: view restaurants, browse menu, add to cart, checkout
- Admin login: manage restaurants, customers, orders, delivery, analytics
- Admin order notification: customer checkout appears in admin orders with restaurant and menu item details

## Project Structure

```text
food-delivery/
	backend/
		middleware/
		routes/
		server.js
		db.js
		database.sql
		.env.example
	resimages/
	src/
		App.jsx
		main.jsx
		index.css
	package.json
	vite.config.js
	README.md
```

## Run Locally (Windows CMD)

### 1. Open CMD in project root

```cmd
cd C:\Users\Rushikesh\Desktop\food delivery system\food-delivery
```

### 2. Install dependencies

```cmd
npm install
cd backend
npm install
cd ..
```

### 3. Configure backend env file

```cmd
copy backend\.env.example backend\.env
```

Then edit `backend/.env` with your values. At minimum verify:

```text
PORT=5000
DB_HOST=localhost
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=food_delivery
ADMIN_USERNAME=admin
ADMIN_PASSWORD=change-me
ADMIN_AUTH_SECRET=replace-with-a-long-random-secret
```

### 4. Create and seed database

```cmd
mysql -u root -p < backend\database.sql
```

### 5. Start app (frontend + backend together)

```cmd
npm run dev:all
```

### 6. Open app

- Frontend: http://localhost:5174
- Backend API: http://localhost:5000

## Default Admin Login

- Username: `admin`
- Password: `change-me`

Change both in `backend/.env` before production use.
