# 🚀 Quick Start Guide - CRBS with RBAC

## 📋 Prerequisites
- Node.js 16+ or 18+
- MongoDB (local or Docker)
- Git
- VS Code or similar editor

---

## ⚡ Setup in 5 Minutes

### Step 1: Install Dependencies
```bash
# Backend
cd backend
npm install

# Frontend (in new terminal)
cd frontend
npm install
```

### Step 2: Start MongoDB
```bash
# Option A: Using Docker
docker run -d -p 27017:27017 --name mongodb mongo:6

# Option B: Local MongoDB
mongod
```

### Step 3: Start Backend Server
```bash
cd backend
npm run dev
# Server runs on http://localhost:5000
```

### Step 4: Start Frontend (New Terminal)
```bash
cd frontend
npm start
# App opens on http://localhost:3000
```

---

## 👤 Test the Feature

### 1. Register as User
1. Go to http://localhost:3000
2. Click "Register"
3. Fill form:
   - Name: `John Doe`
   - Email: `john@example.com`
   - Password: `SecurePass123!`
   - Role: **Select "User" from dropdown**
4. Click Register
5. Redirected to dashboard

### 2. Register as Admin
1. Register again with:
   - Name: `Admin User`
   - Email: `admin@example.com`
   - Password: `AdminPass123!`
   - Role: **Select "Admin" from dropdown**

### 3. Test Authorization
```bash
# Get user token
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"john@example.com","password":"SecurePass123!"}'

# Get admin token
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@example.com","password":"AdminPass123!"}'
```

### 4. Test Admin-Only Routes
```bash
# Replace TOKEN with actual admin token
# This should work (admin)
curl -X GET http://localhost:5000/api/admin/rooms \
  -H "Authorization: Bearer ADMIN_TOKEN"

# This should fail (user trying admin route)
curl -X GET http://localhost:5000/api/admin/rooms \
  -H "Authorization: Bearer USER_TOKEN"
# Expected: 403 Forbidden
```

---

## 🧪 Run Tests

### Backend Tests
```bash
cd backend

# Run all tests
npm test

# Run with coverage
npm run test:coverage

# Run specific test file
npm test -- rbac.test.js
```

### Frontend Tests
```bash
cd frontend

# Run tests
npm test -- --watchAll=false

# With coverage
npm run test:coverage
```

---

## ✅ Feature Checklist

### During Registration
- [x] Name field
- [x] Email field
- [x] Password field (with strength indicator)
- [x] Confirm password field
- [x] **Role dropdown (NEW!)**
  - User option
  - Admin option
- [x] Submit button

### Database
- [x] User stored with role
- [x] Password hashed with bcrypt
- [x] Email unique
- [x] Account active status

### JWT Token
- [x] Token includes user ID
- [x] Token includes role
- [x] Token expires in 24 hours
- [x] Token validated on requests

### Admin Routes
- [x] GET `/api/admin/rooms` - Protected
- [x] POST `/api/admin/rooms` - Protected
- [x] PUT `/api/admin/rooms/:id` - Protected
- [x] DELETE `/api/admin/rooms/:id` - Protected

### Error Handling
- [x] Missing role validation
- [x] Invalid role rejection
- [x] Unauthorized access rejection
- [x] Expired token handling
- [x] Missing token handling

---

## 📁 Key Files Location

### Backend
```
backend/
├── models/user.model.js         # User schema with role
├── middleware/auth.middleware.js # Authentication & RBAC
├── routes/auth.routes.js        # Register/login with role
├── routes/admin.routes.js       # Admin operations
├── __tests__/rbac.test.js       # Test cases
└── server.js                    # Main server
```

### Frontend
```
frontend/src/
├── components/Register.js       # Role dropdown
├── index.css                    # Role select styling
└── ...
```

### Documentation
```
├── RBAC_IMPLEMENTATION.md       # Detailed guide
├── API_DOCUMENTATION.md         # All endpoints
└── IMPLEMENTATION_SUMMARY.md    # Overview
```

### CI/CD
```
.github/workflows/ci-cd.yml      # Pipeline config
```

---

## 🔒 Security

### Password Requirements
- Minimum 8 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one digit
- At least one special character

### Examples
✅ Valid: `SecurePass123!`, `MyP@ssw0rd`, `Test#2024`
❌ Invalid: `pass`, `password`, `12345678`, `abcdefgh`

---

## 🛠️ Common Commands

### Development
```bash
# Backend
npm run dev          # Start with nodemon

# Frontend
npm start            # Start development server

# Both
npm test             # Run tests
npm run lint         # Run linter
```

### Production
```bash
npm run build        # Build frontend
npm start            # Start server (production mode)
```

---

## 📊 API Quick Reference

### Register
```bash
POST /api/auth/register
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "SecurePass123!",
  "confirmPassword": "SecurePass123!",
  "role": "user"  // or "admin"
}
```

### Login
```bash
POST /api/auth/login
{
  "email": "john@example.com",
  "password": "SecurePass123!"
}
```

### Create Room (Admin)
```bash
POST /api/admin/rooms
Authorization: Bearer <token>
{
  "name": "Conference Room A",
  "capacity": 10,
  "amenities": ["projector", "whiteboard"],
  "location": "Building A, Floor 2"
}
```

---

## 🐛 Troubleshooting

### MongoDB Connection Error
```
Error: connect ECONNREFUSED 127.0.0.1:27017
```
**Solution:** Start MongoDB
```bash
docker run -d -p 27017:27017 --name mongodb mongo:6
# or
mongod
```

### Port Already in Use
```
Error: listen EADDRINUSE: address already in use :::5000
```
**Solution:** Kill process on port 5000
```bash
# Windows
netstat -ano | findstr :5000
taskkill /PID <PID> /F

# Mac/Linux
lsof -i :5000
kill -9 <PID>
```

### Role Selection Not Showing
**Solution:** 
1. Clear browser cache
2. Check frontend/src/components/Register.js has role dropdown
3. Restart frontend server

### Token Invalid Error
**Solution:**
1. Ensure JWT_SECRET matches between sessions
2. Token may have expired (24 hours)
3. Login again to get new token

---

## 📈 Next Steps

1. **Test the feature** - Follow "Test the Feature" section
2. **Run the tests** - Ensure all tests pass
3. **Review documentation** - Read API_DOCUMENTATION.md
4. **Check CI/CD** - Monitor GitHub Actions workflow
5. **Deploy** - Push to main branch to trigger pipeline

---

## 🎯 What's Working

✅ User registration with role selection
✅ Admin registration with elevated privileges
✅ Secure authentication with JWT
✅ Role-based access control on routes
✅ Password hashing and validation
✅ Admin-only endpoints
✅ Comprehensive error handling
✅ Complete test coverage
✅ CI/CD pipeline integration

---

## 🚀 Ready to Go!

Your CRBS with RBAC is now ready. Start by:
1. Running the setup steps above
2. Testing user/admin registration
3. Checking the authorization
4. Running the test suite
5. Reviewing the comprehensive documentation

**Happy Coding! 🎉**

---

**Questions?** Check:
- `RBAC_IMPLEMENTATION.md` - Detailed implementation
- `API_DOCUMENTATION.md` - API reference
- `IMPLEMENTATION_SUMMARY.md` - Feature overview
- `backend/__tests__/rbac.test.js` - Test examples
