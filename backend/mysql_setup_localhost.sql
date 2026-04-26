-- Local MySQL setup for Food Delivery System
-- Usage:
-- mysql -u root -p < backend/mysql_setup_localhost.sql

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

CREATE DATABASE IF NOT EXISTS food_delivery;
USE food_delivery;

DROP TABLE IF EXISTS order_items;
DROP TABLE IF EXISTS orders;
DROP TABLE IF EXISTS reviews;
DROP TABLE IF EXISTS delivery;
DROP TABLE IF EXISTS menu;
DROP TABLE IF EXISTS customers;
DROP TABLE IF EXISTS restaurants;

SET FOREIGN_KEY_CHECKS = 1;

CREATE TABLE restaurants (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  cuisine VARCHAR(50) NOT NULL,
  rating DECIMAL(2,1) NOT NULL DEFAULT 4.5,
  delivery_time INT NOT NULL DEFAULT 30,
  delivery_fee DECIMAL(5,2) NOT NULL DEFAULT 2.99,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE menu (
  id INT AUTO_INCREMENT PRIMARY KEY,
  restaurant_id INT NOT NULL,
  name VARCHAR(100) NOT NULL,
  description VARCHAR(255),
  category VARCHAR(50) NOT NULL,
  price DECIMAL(8,2) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_menu_restaurant
    FOREIGN KEY (restaurant_id) REFERENCES restaurants(id)
    ON DELETE CASCADE
);

CREATE TABLE customers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  phone VARCHAR(20) NOT NULL,
  address VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  customer_id INT NOT NULL,
  restaurant_id INT NOT NULL,
  status ENUM('placed', 'confirmed', 'preparing', 'on_the_way', 'delivered') NOT NULL DEFAULT 'placed',
  total DECIMAL(10,2) NOT NULL,
  time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_orders_customer
    FOREIGN KEY (customer_id) REFERENCES customers(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_orders_restaurant
    FOREIGN KEY (restaurant_id) REFERENCES restaurants(id)
    ON DELETE CASCADE
);

CREATE TABLE order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  menu_id INT NOT NULL,
  quantity INT NOT NULL,
  price DECIMAL(8,2) NOT NULL DEFAULT 0,
  CONSTRAINT fk_order_items_order
    FOREIGN KEY (order_id) REFERENCES orders(id)
    ON DELETE CASCADE,
  CONSTRAINT fk_order_items_menu
    FOREIGN KEY (menu_id) REFERENCES menu(id)
    ON DELETE CASCADE
);

CREATE TABLE delivery (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  vehicle ENUM('Bike', 'Scooter', 'Car') NOT NULL DEFAULT 'Bike',
  rating DECIMAL(2,1) NOT NULL DEFAULT 4.8,
  deliveries INT NOT NULL DEFAULT 0,
  status ENUM('available', 'delivering') NOT NULL DEFAULT 'available',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE reviews (
  id INT AUTO_INCREMENT PRIMARY KEY,
  restaurant_id INT NOT NULL,
  customer_name VARCHAR(100) NOT NULL,
  rating INT NOT NULL,
  title VARCHAR(100) NOT NULL,
  comment TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_reviews_restaurant
    FOREIGN KEY (restaurant_id) REFERENCES restaurants(id)
    ON DELETE CASCADE
);

INSERT INTO restaurants (id, name, cuisine, rating, delivery_time, delivery_fee) VALUES
(1, 'Sakura Garden', 'Japanese', 4.9, 30, 2.99),
(2, 'La Trattoria', 'Italian', 4.8, 35, 1.99),
(3, 'Spice Route', 'Indian', 4.7, 40, 0.99),
(4, 'Burger Lab', 'American', 4.6, 25, 1.49),
(5, 'Dragon Wok', 'Chinese', 4.8, 30, 1.99),
(6, 'Taco Fiesta', 'Mexican', 4.5, 25, 1.49),
(7, 'Green Bowl', 'Healthy', 4.7, 20, 0.99),
(8, 'Pizza Palace', 'Italian', 4.6, 35, 2.49),
(9, 'BBQ Nation', 'BBQ', 4.7, 45, 2.99),
(10, 'Cafe Delight', 'Cafe', 4.5, 20, 0.99);

INSERT INTO menu (restaurant_id, name, description, category, price) VALUES
(1, 'Dragon Roll', 'Shrimp tempura roll', 'Sushi', 16.99),
(1, 'Ramen Tonkotsu', 'Rich pork broth', 'Noodles', 14.99),
(1, 'Edamame', 'Salted soybeans', 'Starters', 5.99),
(1, 'Miso Soup', 'Tofu soup', 'Starters', 3.99),

(2, 'Margherita Pizza', 'Fresh tomato and mozzarella', 'Pizza', 13.99),
(2, 'Penne Alfredo', 'Creamy white sauce pasta', 'Pasta', 12.99),
(2, 'Garlic Bread', 'Oven baked garlic bread', 'Sides', 4.99),
(2, 'Tiramisu', 'Coffee flavored dessert', 'Dessert', 6.99),

(3, 'Butter Chicken', 'Creamy tomato gravy', 'Main', 13.99),
(3, 'Paneer Tikka', 'Grilled cottage cheese', 'Starters', 10.99),
(3, 'Butter Naan', 'Soft Indian bread', 'Bread', 2.99),
(3, 'Gulab Jamun', 'Milk-based sweet', 'Dessert', 4.99),

(4, 'Classic Cheeseburger', 'Beef patty and cheese', 'Burger', 11.99),
(4, 'Crispy Chicken Burger', 'Fried chicken burger', 'Burger', 10.99),
(4, 'French Fries', 'Salted potato fries', 'Sides', 3.99),
(4, 'Chocolate Shake', 'Thick chocolate milkshake', 'Beverage', 5.99),

(5, 'Kung Pao Chicken', 'Spicy chicken with peanuts', 'Main', 12.99),
(5, 'Veg Hakka Noodles', 'Wok tossed noodles', 'Noodles', 9.99),
(5, 'Spring Rolls', 'Crispy vegetable rolls', 'Starters', 6.99),
(5, 'Hot and Sour Soup', 'Classic Chinese soup', 'Soup', 4.99),

(6, 'Chicken Taco', 'Soft shell chicken taco', 'Taco', 8.99),
(6, 'Veg Burrito', 'Rice, beans and veggies', 'Burrito', 9.99),
(6, 'Nachos', 'Loaded nachos', 'Sides', 6.99),
(6, 'Churros', 'Cinnamon sugar sticks', 'Dessert', 5.99),

(7, 'Quinoa Bowl', 'Protein rich quinoa bowl', 'Bowl', 10.99),
(7, 'Avocado Salad', 'Fresh avocado greens', 'Salad', 9.99),
(7, 'Smoothie', 'Seasonal fruit smoothie', 'Beverage', 5.99),
(7, 'Greek Yogurt', 'Honey yogurt cup', 'Dessert', 4.99),

(8, 'Pepperoni Pizza', 'Pepperoni and cheese', 'Pizza', 15.99),
(8, 'Farmhouse Pizza', 'Mixed veggie pizza', 'Pizza', 14.99),
(8, 'Cheese Garlic Bread', 'Cheesy garlic bread', 'Sides', 5.99),
(8, 'Brownie', 'Warm chocolate brownie', 'Dessert', 6.99),

(9, 'BBQ Chicken Wings', 'Smoky glazed wings', 'Main', 13.99),
(9, 'Smoked Ribs', 'Slow cooked pork ribs', 'Main', 17.99),
(9, 'Coleslaw', 'Fresh slaw', 'Sides', 3.99),
(9, 'Iced Tea', 'Lemon iced tea', 'Beverage', 2.99),

(10, 'Cappuccino', 'Fresh coffee', 'Beverage', 4.99),
(10, 'Cold Coffee', 'Chilled coffee drink', 'Beverage', 5.99),
(10, 'Club Sandwich', 'Toasted sandwich', 'Snacks', 7.99),
(10, 'Blueberry Muffin', 'Fresh baked muffin', 'Dessert', 3.99);

INSERT INTO customers (id, name, email, phone, address) VALUES
(1, 'John Doe', 'john@example.com', '555-1001', '123 Main Street, New York');

INSERT INTO delivery (id, name, phone, vehicle, rating, deliveries, status) VALUES
(1, 'Ali Khan', '555-2001', 'Bike', 4.9, 127, 'available'),
(2, 'Sofia Martinez', '555-2002', 'Scooter', 4.8, 95, 'available'),
(3, 'Chen Wei', '555-2003', 'Car', 4.7, 64, 'delivering');

INSERT INTO reviews (restaurant_id, customer_name, rating, title, comment) VALUES
(1, 'Priya Sharma', 5, 'Excellent', 'Fresh sushi and very fast delivery.'),
(3, 'Aman Verma', 5, 'Amazing taste', 'Authentic flavor and good portions.'),
(5, 'Li Wei', 4, 'Good quality', 'Tasty food and proper packaging.'),
(8, 'Rohan Menon', 4, 'Nice pizza', 'Cheese quality is very good.'),
(10, 'Ananya Desai', 5, 'Great cafe', 'Coffee and snacks are both great.');
