-- MySQL Schema for CampusCart

CREATE DATABASE IF NOT EXISTS campuscart;
USE campuscart;

-- Table: Users (Students & Admin)
CREATE TABLE IF NOT EXISTS Users (
    UserId INT AUTO_INCREMENT PRIMARY KEY,
    FullName VARCHAR(100) NOT NULL,
    Email VARCHAR(150) UNIQUE NOT NULL,
    PasswordHash VARCHAR(255) NOT NULL,
    RollNumber VARCHAR(50) UNIQUE NOT NULL,
    Department VARCHAR(100),
    PhoneNumber VARCHAR(15) NOT NULL,
    UserRole ENUM('student', 'admin') DEFAULT 'student',
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table: Products 
CREATE TABLE IF NOT EXISTS Products (
    ProductId INT AUTO_INCREMENT PRIMARY KEY,
    SellerId INT NOT NULL,
    Title VARCHAR(150) NOT NULL,
    Description TEXT,
    Category ENUM('electronics', 'mechanical', 'books', 'misc'),
    Price DECIMAL(10, 2) NOT NULL,
    Brand VARCHAR(100),
    ModelNumber VARCHAR(100),
    ItemCondition ENUM('brand-new', 'like-new', 'good', 'fair', 'for-parts'),
    ItemAge VARCHAR(20),
    TechnicalSpecs TEXT,
    Status ENUM('available', 'negotiating', 'sold') DEFAULT 'available',
    ImageUrl VARCHAR(255),
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (SellerId) REFERENCES Users(UserId) ON DELETE CASCADE
);

-- Table: ChatConversations
CREATE TABLE IF NOT EXISTS ChatConversations (
    ConversationId INT AUTO_INCREMENT PRIMARY KEY,
    ProductId INT,
    BuyerId INT NOT NULL,
    SellerId INT NOT NULL,
    Status ENUM('active', 'agreed', 'closed') DEFAULT 'active',
    AgreedPrice DECIMAL(10, 2),
    ContactRevealed BOOLEAN DEFAULT FALSE,
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (ProductId) REFERENCES Products(ProductId) ON DELETE CASCADE,
    FOREIGN KEY (BuyerId) REFERENCES Users(UserId) ON DELETE CASCADE,
    FOREIGN KEY (SellerId) REFERENCES Users(UserId) ON DELETE CASCADE
);

-- Table: ChatMessages
CREATE TABLE IF NOT EXISTS ChatMessages (
    MessageId INT AUTO_INCREMENT PRIMARY KEY,
    ConversationId INT NOT NULL,
    SenderId INT NOT NULL,
    MessageText TEXT NOT NULL,
    MessageType ENUM('text', 'offer', 'system') DEFAULT 'text',
    SentAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (ConversationId) REFERENCES ChatConversations(ConversationId) ON DELETE CASCADE,
    FOREIGN KEY (SenderId) REFERENCES Users(UserId) ON DELETE CASCADE
);

-- Table: ItemRequests (Requests Board)
CREATE TABLE IF NOT EXISTS ItemRequests (
    RequestId INT AUTO_INCREMENT PRIMARY KEY,
    UserId INT NOT NULL,
    ItemName VARCHAR(150) NOT NULL,
    Category VARCHAR(50) NOT NULL,
    MinPrice DECIMAL(10, 2),
    MaxPrice DECIMAL(10, 2),
    Description TEXT,
    Status ENUM('open', 'fulfilled', 'closed') DEFAULT 'open',
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (UserId) REFERENCES Users(UserId) ON DELETE CASCADE
);

-- Insert dummy admin for testing (password is exactly 'admin123' if hashed with bcrypt, you will need to register via UI to get proper hashes)
-- Note: It is safer to just use the new UI strictly to register your users so they get hashed!
