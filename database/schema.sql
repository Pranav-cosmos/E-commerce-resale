-- Oracle SQL Schema for CampusCart (Complete)

-- Table: Users (Students & Admin)
CREATE TABLE Users (
    UserId INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    FullName VARCHAR2(100) NOT NULL,
    Email VARCHAR2(150) UNIQUE NOT NULL,
    RollNumber VARCHAR2(50) UNIQUE NOT NULL,
    Department VARCHAR2(100),
    PhoneNumber VARCHAR2(15) NOT NULL,
    HostelBlock VARCHAR2(50),
    UserRole VARCHAR2(20) DEFAULT 'student' CHECK (UserRole IN ('student', 'admin')),
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Table: Products (with detailed item specifics)
CREATE TABLE Products (
    ProductId INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    SellerId INT NOT NULL,
    Title VARCHAR2(150) NOT NULL,
    Description VARCHAR2(500),
    Category VARCHAR2(50) CHECK (Category IN ('electronics', 'mechanical', 'books', 'misc')),
    Price NUMBER(10, 2) NOT NULL,
    Brand VARCHAR2(100),
    ModelNumber VARCHAR2(100),
    ItemCondition VARCHAR2(30) CHECK (ItemCondition IN ('brand-new', 'like-new', 'good', 'fair', 'for-parts')),
    ItemAge VARCHAR2(20),
    TechnicalSpecs VARCHAR2(1000),
    Status VARCHAR2(20) DEFAULT 'available' CHECK (Status IN ('available', 'negotiating', 'sold')),
    ImageUrl VARCHAR2(255),
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT FK_Product_User FOREIGN KEY (SellerId) REFERENCES Users(UserId)
);

-- Table: Item Requests (Want-to-Buy board)
CREATE TABLE ItemRequests (
    RequestId INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    BuyerId INT NOT NULL,
    ItemName VARCHAR2(150) NOT NULL,
    Category VARCHAR2(50),
    Description VARCHAR2(500),
    MinBudget NUMBER(10, 2),
    MaxBudget NUMBER(10, 2),
    Status VARCHAR2(20) DEFAULT 'open' CHECK (Status IN ('open', 'fulfilled', 'closed')),
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT FK_Request_Buyer FOREIGN KEY (BuyerId) REFERENCES Users(UserId)
);

-- Table: ChatConversations (links a buyer and seller around a product or request)
CREATE TABLE ChatConversations (
    ConversationId INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ProductId INT,
    RequestId INT,
    BuyerId INT NOT NULL,
    SellerId INT NOT NULL,
    Status VARCHAR2(20) DEFAULT 'active' CHECK (Status IN ('active', 'agreed', 'closed')),
    AgreedPrice NUMBER(10, 2),
    BuyerAgreed CHAR(1) DEFAULT 'N' CHECK (BuyerAgreed IN ('Y', 'N')),
    SellerAgreed CHAR(1) DEFAULT 'N' CHECK (SellerAgreed IN ('Y', 'N')),
    ContactRevealed CHAR(1) DEFAULT 'N' CHECK (ContactRevealed IN ('Y', 'N')),
    CreatedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT FK_Chat_Product FOREIGN KEY (ProductId) REFERENCES Products(ProductId),
    CONSTRAINT FK_Chat_Request FOREIGN KEY (RequestId) REFERENCES ItemRequests(RequestId),
    CONSTRAINT FK_Chat_Buyer FOREIGN KEY (BuyerId) REFERENCES Users(UserId),
    CONSTRAINT FK_Chat_Seller FOREIGN KEY (SellerId) REFERENCES Users(UserId)
);

-- Table: ChatMessages (individual messages in a conversation)
CREATE TABLE ChatMessages (
    MessageId INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ConversationId INT NOT NULL,
    SenderId INT NOT NULL,
    MessageText VARCHAR2(1000) NOT NULL,
    MessageType VARCHAR2(20) DEFAULT 'text' CHECK (MessageType IN ('text', 'offer', 'system')),
    OfferAmount NUMBER(10, 2),
    SentAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT FK_Msg_Conv FOREIGN KEY (ConversationId) REFERENCES ChatConversations(ConversationId),
    CONSTRAINT FK_Msg_Sender FOREIGN KEY (SenderId) REFERENCES Users(UserId)
);

-- Table: Transactions (completed sales for admin dashboard tracking)
CREATE TABLE Transactions (
    TransactionId INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    ConversationId INT NOT NULL,
    ProductId INT NOT NULL,
    BuyerId INT NOT NULL,
    SellerId INT NOT NULL,
    FinalAmount NUMBER(10, 2) NOT NULL,
    CompletedAt TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT FK_Trans_Conv FOREIGN KEY (ConversationId) REFERENCES ChatConversations(ConversationId),
    CONSTRAINT FK_Trans_Product FOREIGN KEY (ProductId) REFERENCES Products(ProductId),
    CONSTRAINT FK_Trans_Buyer FOREIGN KEY (BuyerId) REFERENCES Users(UserId),
    CONSTRAINT FK_Trans_Seller FOREIGN KEY (SellerId) REFERENCES Users(UserId)
);

-- Sample Data
INSERT INTO Users (FullName, Email, RollNumber, Department, PhoneNumber, HostelBlock, UserRole)
VALUES ('Admin', 'admin@pccoepune.org', 'ADMIN_001', 'Administration', '+910000000000', 'N/A', 'admin');

INSERT INTO Users (FullName, Email, RollNumber, Department, PhoneNumber, HostelBlock)
VALUES ('Rahul K.', 'rahul.k@pccoepune.org', 'ECE_045', 'Electronics', '+919876543210', 'Block B');

INSERT INTO Users (FullName, Email, RollNumber, Department, PhoneNumber, HostelBlock)
VALUES ('Sneha P.', 'sneha.p@pccoepune.org', 'MECH_032', 'Mechanical', '+919876543211', 'Block C');

INSERT INTO Products (SellerId, Title, Description, Category, Price, Brand, ModelNumber, ItemCondition, ItemAge, TechnicalSpecs, ImageUrl)
VALUES (2, 'Arduino Uno R3 Starter Kit', 'Used for one semester. Includes breadboard and 3/5 sensors.', 'electronics', 1200, 'Arduino', 'Uno R3', 'good', '6-12', '5V operating voltage, ATmega328P microcontroller, 14 digital I/O pins', 'https://images.unsplash.com/photo-1518770660439-4636190af475');
