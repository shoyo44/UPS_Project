-- MSSQL Database Schema for UPS Employee Portal
-- Database: UpsEmployeePortalDb

IF DB_ID('UpsEmployeePortalDb') IS NULL
BEGIN
    CREATE DATABASE UpsEmployeePortalDb;
END
GO

USE UpsEmployeePortalDb;
GO

IF OBJECT_ID('dbo.Admins', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Admins (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        Username NVARCHAR(100) NOT NULL UNIQUE,
        PasswordHash NVARCHAR(500) NOT NULL,
        FullName NVARCHAR(150) NOT NULL,
        CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );
END
GO

IF OBJECT_ID('dbo.Employees', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.Employees (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        FullName NVARCHAR(150) NOT NULL,
        Phone NVARCHAR(30) NOT NULL,
        Email NVARCHAR(200) NOT NULL UNIQUE,
        PasswordHash NVARCHAR(500) NOT NULL,
        ProfilePicturePath NVARCHAR(500) NULL,
        CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        UpdatedAt DATETIME2 NULL
    );
END
GO

IF OBJECT_ID('dbo.EmployeeNotes', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.EmployeeNotes (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        EmployeeId INT NOT NULL,
        Title NVARCHAR(200) NOT NULL,
        Content NVARCHAR(MAX) NULL,
        Priority NVARCHAR(20) NOT NULL DEFAULT 'Medium',
        DueDate DATETIME2 NULL,
        IsCompleted BIT NOT NULL DEFAULT 0,
        CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME(),
        UpdatedAt DATETIME2 NULL,
        CONSTRAINT FK_EmployeeNotes_Employees FOREIGN KEY (EmployeeId)
            REFERENCES dbo.Employees(Id) ON DELETE CASCADE
    );
END
GO

IF OBJECT_ID('dbo.ActivityLogs', 'U') IS NULL
BEGIN
    CREATE TABLE dbo.ActivityLogs (
        Id INT IDENTITY(1,1) PRIMARY KEY,
        ActorRole NVARCHAR(30) NOT NULL,
        ActorId INT NOT NULL,
        ActorIdentifier NVARCHAR(200) NOT NULL,
        Action NVARCHAR(100) NOT NULL,
        Details NVARCHAR(500) NULL,
        CreatedAt DATETIME2 NOT NULL DEFAULT SYSUTCDATETIME()
    );
END
GO
