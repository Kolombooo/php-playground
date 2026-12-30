-- Loaded into every student database (no CREATE DATABASE / USE here).
CREATE TABLE customers (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NOT NULL,
  city VARCHAR(80) NOT NULL,
  created_at DATE NOT NULL
);
CREATE TABLE products (
  id INT AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  category VARCHAR(50) NOT NULL,
  price DECIMAL(8,2) NOT NULL,
  stock INT NOT NULL
);
CREATE TABLE orders (
  id INT AUTO_INCREMENT PRIMARY KEY,
  customer_id INT NOT NULL,
  product_id INT NOT NULL,
  quantity INT NOT NULL,
  ordered_at DATE NOT NULL,
  FOREIGN KEY (customer_id) REFERENCES customers(id),
  FOREIGN KEY (product_id) REFERENCES products(id)
);
INSERT INTO customers (name, email, city, created_at) VALUES
 ('Anna Berg','anna@example.com','Oslo','2024-01-12'),
 ('Lars Holm','lars@example.com','Bergen','2024-02-03'),
 ('Maja Lind','maja@example.com','Stockholm','2024-02-18'),
 ('Erik Dahl','erik@example.com','Copenhagen','2024-03-07'),
 ('Sofie Nyman','sofie@example.com','Oslo','2024-03-21'),
 ('Jonas Vik','jonas@example.com','Trondheim','2024-04-02'),
 ('Ida Strand','ida@example.com','Helsinki','2024-04-15'),
 ('Nils Aas','nils@example.com','Bergen','2024-05-01'),
 ('Emma Roth','emma@example.com','Stockholm','2024-05-19'),
 ('Oskar Fjell','oskar@example.com','Oslo','2024-06-08');
INSERT INTO products (name, category, price, stock) VALUES
 ('Laptop','Electronics',899.00,12),
 ('Headphones','Electronics',79.90,40),
 ('Desk Lamp','Home',24.50,60),
 ('Notebook','Stationery',3.99,300),
 ('Backpack','Accessories',49.00,25),
 ('Water Bottle','Accessories',12.90,80),
 ('Keyboard','Electronics',59.00,35),
 ('Coffee Mug','Home',8.50,120),
 ('Pen Set','Stationery',6.75,200),
 ('Monitor','Electronics',219.00,18);
INSERT INTO orders (customer_id, product_id, quantity, ordered_at) VALUES
 (1,1,1,'2024-06-01'),(1,4,5,'2024-06-01'),(2,2,2,'2024-06-03'),
 (3,5,1,'2024-06-05'),(4,7,1,'2024-06-07'),(5,3,2,'2024-06-09'),
 (6,10,1,'2024-06-10'),(7,8,4,'2024-06-12'),(8,6,3,'2024-06-14'),
 (9,9,10,'2024-06-15'),(10,2,1,'2024-06-18'),(2,1,1,'2024-06-20'),
 (3,4,8,'2024-06-22'),(5,7,2,'2024-06-25'),(1,10,1,'2024-06-28');
