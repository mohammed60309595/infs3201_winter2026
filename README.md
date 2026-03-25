# Employee Scheduling System - Assignment 4

## Test User Accounts

| Username | Password  |
|----------|-----------|
| admin    | admin123  |
| user1    | pass123   |

## How to Run

1. Run `npm install`
2. Run `node create_users.js` (only ONCE to create test users)
3. Run `node transform_db.js` (only ONCE to migrate database)
4. Run `node app.js`
5. Open http://127.0.0.1:8000

## Features

- User authentication with login/logout
- Session management (5 minute expiry, auto-extends on each visit)
- Security access logging (all requests logged to security_log collection)
- Employee management with embedded shifts
- Protected routes require login

## Database Collections

- employees - employee records (using _id as primary key)
- shifts - shift records with embedded employee ObjectIds
- users - login credentials (username, hashed password)
- sessions - active user sessions
- security_log - access log entries
