-- Food Delivery System Database Schema
-- Create and run this in your MySQL server

-- Create database
CREATE DATABASE IF NOT EXISTS food_delivery;
USE food_delivery;

-- Create restaurants table
CREATE TABLE IF NOT EXISTS restaurants (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  cuisine VARCHAR(50) NOT NULL,
  rating DECIMAL(2,1) NOT NULL DEFAULT 4.5,
  delivery_time INT NOT NULL DEFAULT 30,
  delivery_fee DECIMAL(5,2) NOT NULL DEFAULT 2.99,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create menu table
CREATE TABLE IF NOT EXISTS menu (
  id INT AUTO_INCREMENT PRIMARY KEY,
  restaurant_id INT NOT NULL,
  name VARCHAR(100) NOT NULL,
  description VARCHAR(255),
  category VARCHAR(50) NOT NULL,
  price DECIMAL(8,2) NOT NULL,
  emoji VARCHAR(10),
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE
);

-- Create customers table
CREATE TABLE IF NOT EXISTS customers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(100) UNIQUE NOT NULL,
  phone VARCHAR(20) NOT NULL,
  address VARCHAR(255) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create orders table
CREATE TABLE IF NOT EXISTS orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  customer_id INT NOT NULL,
  restaurant_id INT NOT NULL,
  status ENUM('placed', 'confirmed', 'preparing', 'on_the_way', 'delivered') DEFAULT 'placed',
  total DECIMAL(10,2) NOT NULL,
  time TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (customer_id) REFERENCES customers(id) ON DELETE CASCADE,
  FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE
);

-- Create order_items table
CREATE TABLE IF NOT EXISTS order_items (
  id INT AUTO_INCREMENT PRIMARY KEY,
  order_id INT NOT NULL,
  menu_id INT NOT NULL,
  quantity INT NOT NULL,
  price DECIMAL(8,2) NOT NULL,
  FOREIGN KEY (order_id) REFERENCES orders(id) ON DELETE CASCADE,
  FOREIGN KEY (menu_id) REFERENCES menu(id) ON DELETE CASCADE
);

-- Create delivery table (for delivery personnel)
CREATE TABLE IF NOT EXISTS delivery (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  phone VARCHAR(20) NOT NULL,
  vehicle ENUM('Bike', 'Scooter', 'Car') DEFAULT 'Bike',
  rating DECIMAL(2,1) NOT NULL DEFAULT 4.8,
  deliveries INT DEFAULT 0,
  status ENUM('available', 'delivering') DEFAULT 'available',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Create reviews table
CREATE TABLE IF NOT EXISTS reviews (
  id INT AUTO_INCREMENT PRIMARY KEY,
  restaurant_id INT NOT NULL,
  customer_name VARCHAR(100) NOT NULL,
  rating INT NOT NULL,
  title VARCHAR(100) NOT NULL,
  comment TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (restaurant_id) REFERENCES restaurants(id) ON DELETE CASCADE
);

-- ==================== SEED DATA ====================

-- Insert restaurants
INSERT IGNORE INTO restaurants (id, name, cuisine, rating, delivery_time, delivery_fee) VALUES
(1, 'La Bella Italia', 'Italian', 4.8, 25, 2.99),
(2, 'Sakura Sushi', 'Japanese', 4.7, 30, 3.99),
(3, 'Delhi Express', 'Indian', 4.6, 35, 2.49),
(4, 'Le Petit Bistro', 'French', 4.9, 40, 4.99),
(5, 'Golden Dragon', 'Chinese', 4.5, 20, 1.99);

-- Insert menu items
INSERT IGNORE INTO menu (id, restaurant_id, name, description, category, price, emoji) VALUES
-- La Bella Italia
(1, 1, 'Spaghetti Carbonara', 'Classic Roman pasta with bacon and cream', 'Pasta', 12.99, '🍝'),
(2, 1, 'Margherita Pizza', 'Fresh mozzarella, tomato, and basil', 'Pizza', 14.99, '🍕'),
(3, 1, 'Tiramisu', 'Layered chocolate and coffee dessert', 'Dessert', 7.99, '🍰'),

-- Sakura Sushi
(4, 2, 'Salmon Nigiri', 'Fresh salmon over rice', 'Sushi', 9.99, '🍣'),
(5, 2, 'Spicy Tuna Roll', 'Tuna with spicy mayo in rice and nori', 'Rolls', 10.99, '🌶️'),
(6, 2, 'Miso Soup', 'Traditional soybean soup with tofu', 'Soup', 4.99, '🍲'),

-- Delhi Express
(7, 3, 'Butter Chicken', 'Tender chicken in rich tomato cream sauce', 'Curry', 13.99, '🍛'),
(8, 3, 'Tandoori Naan', 'Freshly baked bread from clay oven', 'Bread', 3.99, '🥖'),
(9, 3, 'Samosa', 'Crispy triangular pastry with potato filling', 'Appetizer', 4.99, '🥟'),

-- Le Petit Bistro
(10, 4, 'Coq au Vin', 'Chicken braised in red wine', 'Main', 16.99, '🍗'),
(11, 4, 'French Onion Soup', 'Caramelized onions with melted cheese', 'Soup', 8.99, '🧅'),
(12, 4, 'Crème Brûlée', 'Silky custard with caramelized sugar', 'Dessert', 8.99, '✨'),

-- Golden Dragon
(13, 5, 'Kung Pao Chicken', 'Diced chicken with peanuts and peppers', 'Main', 11.99, '🥠'),
(14, 5, 'Fried Rice', 'Egg fried rice with vegetables', 'Rice', 8.99, '🍚'),
(15, 5, 'Spring Rolls', 'Crispy rolls with vegetable filling', 'Appetizer', 5.99, '🥒');

-- Insert customers
INSERT IGNORE INTO customers (id, name, email, phone, address) VALUES
(1, 'John Doe', 'john@example.com', '555-1001', '123 Main St, New York, NY 10001');

-- Insert delivery personnel
INSERT IGNORE INTO delivery (id, name, phone, vehicle, rating, deliveries, status) VALUES
(1, 'Ali Khan', '555-2001', 'Bike', 4.9, 127, 'available'),
(2, 'Sofia Martinez', '555-2002', 'Scooter', 4.8, 95, 'available'),
(3, 'Chen Wei', '555-2003', 'Car', 4.7, 64, 'delivering');

-- Insert reviews
INSERT IGNORE INTO reviews (id, restaurant_id, customer_name, rating, title, comment) VALUES
-- La Bella Italia reviews
(1, 1, 'Priya Sharma', 5, 'Authentic and Delicious', 'The spaghetti carbonara was absolutely perfect! Authentic Italian taste with a homemade touch. Will definitely order again.'),
(2, 1, 'Rajesh Kumar', 4, 'Good Pizza but slightly pricey', 'The margherita pizza was fresh and delicious. Quality is good but the delivery was a bit delayed.'),
(3, 1, 'Meera Patel', 5, 'Best Italian in the area', 'Fantastic food and excellent service. The tiramisu is divine! Highly recommended.'),
(4, 1, 'Arjun Singh', 4, 'Worth a try', 'Good authentic flavors. Would appreciate faster delivery next time.'),

-- Sakura Sushi reviews
(5, 2, 'Ananya Desai', 5, 'Fresh and Amazing', 'The salmon nigiri was incredibly fresh. Every bite was pure joy. Great quality ingredients!'),
(6, 2, 'Vikram Nair', 4, 'Tasty but small portions', 'The sushi rolls are delicious but portions could be bigger for the price.'),
(7, 2, 'Deepika Roy', 5, 'Best Sushi Experience', 'This is the best sushi place I have found. Authentic taste and perfect presentation.'),
(8, 2, 'Rohan Menon', 4, 'Good quality, good taste', 'Fresh ingredients and good preparation. The miso soup was warm and comforting.'),

-- Delhi Express reviews
(9, 3, 'Sanjana Gupta', 5, 'Authentic Desi Food', 'The butter chicken was exactly like my grandmother used to make it. Perfect spice level and tender chicken!'),
(10, 3, 'Aman Verma', 5, 'Amazing Tandoori', 'The tandoori naan was perfectly baked from the clay oven. It is still warm when delivered.'),
(11, 3, 'Priya Kapoor', 4, 'Great food, reasonable price', 'Authentic Indian cuisine at reasonable prices. The samosas are crispy and tasty.'),
(12, 3, 'Nikhil Joshi', 5, 'Best Indian restaurant', 'Food quality is excellent and the portions are generous. Delivery was quick too!'),

-- Le Petit Bistro reviews
(13, 4, 'Isabelle Martin', 5, 'Magnifique', 'The coq au vin was cooked to perfection. It tastes like I am dining in Paris! Absolutely love it.'),
(14, 4, 'Sophie Leclerc', 5, 'Best French Food', 'The French onion soup is heavenly. The cheese on top is perfectly melted. Highly recommend!'),
(15, 4, 'Pierre Rousseau', 4, 'Good French Cuisine', 'Quality ingredients and authentic preparation. The creme brulee was excellent.'),
(16, 4, 'Marie Dupont', 5, 'Wonderful Experience', 'Everything was delicious. The presentation is elegant and the taste is sophisticated.'),

-- Golden Dragon reviews
(17, 5, 'Chen Li', 5, 'Authentic Chinese', 'The kung pao chicken was exactly like what I eat back in China. Flavors are spot on!'),
(18, 5, 'Li Wei', 4, 'Good taste, good price', 'The fried rice was fluffy and well-prepared. Good value for money.'),
(19, 5, 'Zhang Ming', 5, 'Best Chinese food here', 'Spring rolls are crispy and delicious. All dishes are prepared with care.'),
(20, 5, 'Wong Mei', 4, 'Decent Chinese', 'Good flavors and reasonable prices. Would come back again for more!');
