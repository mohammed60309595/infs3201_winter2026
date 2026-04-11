# Employee Scheduling System - Assignment 5

## Test User Accounts

| Username | Password  |
|----------|-----------|
| admin    | admin123  |
| user1    | pass123   |

## How to Run

1. Run `npm install`
2. Run `node webapp.js`
3. Open http://127.0.0.1:8000

## Features

### Two-Factor Authentication (2FA)
- After entering correct username/password, a 6-digit code is sent via email
- The code expires in 3 minutes
- Session only starts after successful 2FA verification

### Security Features
- Suspicious activity email sent after 3 failed login attempts
- Account locks after 10 failed login attempts
- All access logged to security_log collection

### Employee Documents
- Upload PDF documents only (max 2MB per file)
- Maximum 5 documents per employee
- Documents are protected - login required to access
- Files stored in filesystem (uploads folder), not publicly accessible

## Database Collections

- `employees` - Employee records with documents array
- `shifts` - Shift records with embedded employee ObjectIds
- `users` - User accounts (requires: user, password, email, failedAttempts, locked fields)
- `sessions` - Active user sessions
- `security_log` - Access log entries
- `twofactor_codes` - Temporary 2FA verification codes

## User Setup in MongoDB

Users must have these fields:
```json
{
    "user": "admin",
    "password": "6ca13d52ca70c883e0f0bb101e425a89e8624de51db2d2392593af6a84118090",
    "email": "admin@example.com",
    "failedAttempts": 0,
    "locked": false
}
```

The password hash above is for "admin123" (SHA256).
