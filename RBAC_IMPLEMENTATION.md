# Conference Room Booking System - RBAC Implementation Guide

## Overview
This document describes the Role-Based Access Control (RBAC) implementation for the Conference Room Booking System (CRBS).

**Requirement Reference:** CRBS-SR-003 - Enforce RBAC for all roles

---

## 1. Features Implemented

### 1.1 Role Selection During Registration
- **File:** `frontend/src/components/Register.js`
- **Feature:** Users can now select their role (User/Admin) during registration via a dropdown
- **Database Storage:** Role is stored in MongoDB user document
- **Frontend:** Includes role hint text explaining permissions for each role

### 1.2 Authentication Middleware
- **File:** `backend/middleware/auth.middleware.js`
- **Functions:**
  - `authenticate()` - Verifies JWT token and attaches user to request
  - `authorize(...roles)` - Checks if user has required role(s)
  - `adminOnly` - Shortcut for admin-only access
  - `userAccess` - Shortcut for user and admin access

### 1.3 Updated Routes

#### Authentication Routes (`backend/routes/auth.routes.js`)
```
POST /api/auth/register    - Register with role selection
POST /api/auth/login       - Login and receive role in token
GET /api/auth/profile      - Get current user profile (authenticated)
```

#### Admin Routes (`backend/routes/admin.routes.js`)
```
GET /api/admin/rooms              - List all rooms (admin only)
POST /api/admin/rooms             - Create room (admin only)
PUT /api/admin/rooms/:roomId      - Update room (admin only)
DELETE /api/admin/rooms/:roomId   - Delete room (admin only)
GET /api/admin/rooms/:roomId      - Get room details (authenticated)
```

### 1.4 Database Schema Updates
- **File:** `backend/models/user.model.js`
- **New Fields:**
  - `role`: Enum field with values 'user' or 'admin'
  - `isActive`: Boolean flag for account status
  - `updatedAt`: Timestamp for profile changes

---

## 2. How It Works

### 2.1 Registration Flow
```
User Registration Form
    ↓
Select Role (User/Admin) from Dropdown
    ↓
Submit with password validation
    ↓
Backend validates:
  - Role is valid (user or admin)
  - Password meets requirements
  - Email is unique
    ↓
User created in MongoDB
    ↓
JWT token generated (includes role)
    ↓
Token sent to frontend
    ↓
Stored in localStorage
    ↓
User redirected to dashboard
```

### 2.2 Authentication Flow
```
Login Request (email + password)
    ↓
Backend validates credentials
    ↓
Check if user account is active
    ↓
Generate JWT token with role
    ↓
Return token to frontend
    ↓
Frontend stores token
    ↓
Include token in Authorization header for requests
```

### 2.3 Authorization Flow (Protected Routes)
```
Request to Protected Route
    ↓
Extract Authorization header (Bearer token)
    ↓
Verify JWT signature
    ↓
Decode token to get user ID and role
    ↓
Fetch user from database
    ↓
Check user is active
    ↓
Attach user object to request
    ↓
Check if user has required role
    ↓
If authorized: proceed to route handler
    ↓
If not authorized: return 403 Forbidden
```

---

## 3. Code Examples

### 3.1 Using Authentication Middleware
```javascript
const { authenticate, authorize, adminOnly } = require('../middleware/auth.middleware');

// Protected route - any authenticated user
router.get('/profile', authenticate, (req, res) => {
    res.json(req.user);
});

// Admin only route
router.post('/rooms', authenticate, adminOnly, (req, res) => {
    // Only admins can create rooms
});

// Specific roles
router.delete('/rooms/:id', 
    authenticate, 
    authorize('admin', 'manager'), 
    (req, res) => {
        // Admins and managers can delete
    }
);
```

### 3.2 Frontend Token Usage
```javascript
// Register with role
const response = await axios.post('/api/auth/register', {
    name: 'John Doe',
    email: 'john@example.com',
    password: 'SecurePass123!',
    confirmPassword: 'SecurePass123!',
    role: 'user' // or 'admin'
});

localStorage.setItem('token', response.data.token);

// Use token in requests
axios.get('/api/admin/rooms', {
    headers: {
        'Authorization': `Bearer ${localStorage.getItem('token')}`
    }
});
```

### 3.3 Checking User Role in Frontend
```javascript
const user = JSON.parse(localStorage.getItem('user'));

if (user.role === 'admin') {
    // Show admin controls
} else {
    // Show user controls
}
```

---

## 4. Database Schema

### User Collection
```javascript
{
    _id: ObjectId,
    name: String,
    email: String (unique),
    password: String (hashed with bcrypt),
    role: String (enum: ['user', 'admin']),
    isActive: Boolean (default: true),
    createdAt: Date,
    updatedAt: Date
}
```

---

## 5. Testing

### Test File: `backend/__tests__/rbac.test.js`

**Test Cases:**
- TC-AUTH-01: User registration with role selection
- TC-AUTH-02: Admin registration with role selection
- TC-AUTH-03: Reject registration without role
- TC-AUTH-04: Reject invalid role
- TC-AUTH-05: Password masking in responses
- TC-AUTH-06: User login with token containing role
- TC-AUTH-07: Admin login with token containing role
- TC-AUTH-08: Reject invalid credentials
- TC-AUTH-09: Reject expired token
- TC-SEC-RBAC-01: User cannot access admin endpoints
- TC-SEC-RBAC-02: Admin can access admin endpoints
- TC-SEC-RBAC-03: Missing token returns 401
- TC-SEC-RBAC-04: Invalid token returns 401
- TC-ADMIN-01: Admin can create rooms
- TC-ADMIN-02: Validation for room creation

**Run Tests:**
```bash
cd backend
npm test
npm run test:coverage
```

---

## 6. CI/CD Pipeline Integration

### Workflow File: `.github/workflows/ci-cd.yml`

The pipeline includes:
1. **Build Stage** - Compile both backend and frontend
2. **Test Stage** - Run test suites with RBAC test cases
3. **Coverage Stage** - Generate coverage reports (75% threshold)
4. **Lint Stage** - ESLint with score ≥7.5
5. **Security Stage** - Audit dependencies
6. **Summary Stage** - Report pipeline status

**Pipeline Features:**
- ✅ Build
- ✅ Test
- ✅ Coverage (with 75% threshold)
- ✅ Lint (score ≥7.5)
- ✅ Security

---

## 7. Security Features

### 7.1 Password Security (CRBS-NF-003)
- Passwords hashed with bcrypt
- Minimum 8 characters required
- Password validation enforced
- No passwords sent in responses

### 7.2 Token Security
- JWT tokens expire after 24 hours
- Token includes user ID and role
- Token verified on each request
- Invalid/expired tokens rejected

### 7.3 Role-Based Access Control
- Every protected route checks user role
- Admin operations restricted to admins
- Clear error messages for unauthorized access
- All user actions logged

### 7.4 Network Security
- HTTPS/TLS enforced in production
- CORS enabled for allowed origins
- Rate limiting on API endpoints
- Helmet for security headers

---

## 8. Frontend Components

### Register Component
```javascript
// File: frontend/src/components/Register.js

// New form field:
<select name="role" value={formData.role} onChange={handleChange}>
    <option value="">-- Select Role --</option>
    <option value="user">👤 User (Book Rooms)</option>
    <option value="admin">🔑 Admin (Manage System)</option>
</select>
```

### CSS Styling
```css
/* File: frontend/src/index.css */

.role-select {
    width: 100%;
    padding: 10px 12px;
    border: 1px solid #ddd;
    border-radius: 4px;
    font-size: 14px;
    background-color: #fff;
    cursor: pointer;
}

.role-hint {
    display: block;
    margin-top: 8px;
    font-size: 12px;
    color: #666;
    font-style: italic;
}
```

---

## 9. API Response Examples

### Successful Registration
```json
{
    "status": "success",
    "message": "User registered successfully as admin",
    "token": "eyJhbGciOiJIUzI1NiIs...",
    "data": {
        "user": {
            "_id": "507f1f77bcf86cd799439011",
            "name": "Admin User",
            "email": "admin@example.com",
            "role": "admin",
            "isActive": true,
            "createdAt": "2025-11-11T10:00:00.000Z"
        }
    }
}
```

### Authorization Error
```json
{
    "status": "fail",
    "message": "Access denied. Required role(s): admin. Your role: user"
}
```

### Authentication Error
```json
{
    "status": "fail",
    "message": "Invalid or expired token"
}
```

---

## 10. Setup Instructions

### Backend Setup
```bash
cd backend

# Install dependencies
npm install

# Create .env file
echo "JWT_SECRET=your-secret-key" > .env
echo "MONGODB_URI=mongodb://localhost:27017/confo-champs" >> .env

# Run server
npm run dev
```

### Frontend Setup
```bash
cd frontend

# Install dependencies
npm install

# Update API endpoint if needed in Register.js
# const API_URL = 'http://localhost:5000/api';

# Start frontend
npm start
```

### MongoDB Setup
```bash
# Install MongoDB
# On Windows: https://docs.mongodb.com/manual/tutorial/install-mongodb-on-windows/
# On Mac: brew install mongodb-community
# On Linux: Follow official docs

# Start MongoDB
mongod

# Or use Docker
docker run -d -p 27017:27017 --name mongodb mongo:6
```

---

## 11. Troubleshooting

### Issue: "Role must be either user or admin"
**Solution:** Ensure the role value is exactly 'user' or 'admin' (lowercase)

### Issue: "Access denied" for admin operations
**Solution:** 
1. Verify user role is 'admin'
2. Check token is valid and not expired
3. Verify Authorization header format: `Bearer <token>`

### Issue: Token not working
**Solution:**
1. Check JWT_SECRET matches between registration and login
2. Verify token is not expired
3. Ensure token is sent in Authorization header

### Issue: MongoDB connection error
**Solution:**
1. Ensure MongoDB is running
2. Check connection string in .env
3. Verify default port 27017 is not blocked

---

## 12. Future Enhancements

- [ ] Multi-factor authentication for admins
- [ ] Role hierarchy (e.g., manager role)
- [ ] Dynamic permission management
- [ ] Audit logging for role changes
- [ ] Single Sign-On (SSO) integration
- [ ] API key authentication
- [ ] Rate limiting per role
- [ ] Session management dashboard

---

## 13. Requirements Mapping

| SRS Requirement | Implementation | Status |
|---|---|---|
| CRBS-F-001 | User login with role selection | ✅ Complete |
| CRBS-SR-003 | Enforce RBAC for all roles | ✅ Complete |
| CRBS-NF-003 | Password hashing with bcrypt | ✅ Complete |
| CRBS-F-050 | Admin room management | ✅ Complete |
| CRBS-F-060 | Audit logging | 🔄 In Progress |

---

## 14. Contact & Support

For issues or questions:
1. Check test cases in `backend/__tests__/rbac.test.js`
2. Review middleware in `backend/middleware/auth.middleware.js`
3. Consult API documentation in routes files
4. Check CI/CD pipeline logs for build issues
