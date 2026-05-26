# 🎯 CRBS RBAC - Visual Implementation Guide

A complete visual reference for the Role-Based Access Control implementation.

---

## 🎨 System Architecture Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                     CRBS System Architecture                    │
└─────────────────────────────────────────────────────────────────┘

┌──────────────────────┐
│    FRONTEND LAYER    │
│   (React + Axios)    │
├──────────────────────┤
│ • Register Form      │
│   - Name            │
│   - Email           │
│   - Password        │
│   - Role ← DROPDOWN  │ ← User selects: User or Admin
│          ✨ NEW!    │
│ • Login Form        │
│ • Dashboard         │
│ • Admin Panel       │
└──────────┬───────────┘
           │ HTTP/HTTPS
           │ Bearer Token
           ▼
┌──────────────────────────────────────────┐
│      BACKEND LAYER (Node.js/Express)     │
├──────────────────────────────────────────┤
│                                          │
│  ┌────────────────────────────────────┐ │
│  │  API Routes                        │ │
│  ├────────────────────────────────────┤ │
│  │ POST /api/auth/register            │ │
│  │ POST /api/auth/login               │ │
│  │ GET /api/auth/profile              │ │
│  │ GET /api/admin/rooms (admin only) │ │
│  │ POST /api/admin/rooms (admin only)│ │
│  │ PUT /api/admin/rooms/:id (admin)  │ │
│  │ DELETE /api/admin/rooms (admin)   │ │
│  └────────────────────────────────────┘ │
│                                          │
│  ┌────────────────────────────────────┐ │
│  │  Middleware Layer                  │ │
│  ├────────────────────────────────────┤ │
│  │ ✨ authenticate()                   │ │
│  │   - Verify JWT token               │ │
│  │   - Check user active              │ │
│  │                                    │ │
│  │ ✨ authorize(roles)                 │ │
│  │   - Check user role                │ │
│  │   - Allow/Deny access              │ │
│  │                                    │ │
│  │ ✨ adminOnly                        │ │
│  │   - Shortcut for admin check       │ │
│  └────────────────────────────────────┘ │
│                                          │
└──────────────┬───────────────────────────┘
               │ BSON Documents
               │ with Role field
               ▼
    ┌──────────────────────┐
    │   DATABASE LAYER     │
    │    (MongoDB)         │
    ├──────────────────────┤
    │ Users Collection     │
    │ ┌──────────────────┐ │
    │ │ _id: ObjectId   │ │
    │ │ name: String    │ │
    │ │ email: String   │ │
    │ │ password: Hash  │ │
    │ │ role: String ◄──┼─┼─ ✨ RBAC Field
    │ │  └─ "user"      │ │    "user" or "admin"
    │ │  └─ "admin"     │ │
    │ │ isActive: Bool  │ │
    │ │ createdAt: Date │ │
    │ └──────────────────┘ │
    │ Rooms Collection     │
    │ ┌──────────────────┐ │
    │ │ id: Number      │ │
    │ │ name: String    │ │
    │ │ capacity: Num   │ │
    │ │ amenities: Arr  │ │
    │ │ createdBy: ID   │ │
    │ │ updatedBy: ID   │ │
    │ │ createdAt: Date │ │
    │ └──────────────────┘ │
    └──────────────────────┘
```

---

## 🔄 Registration Flow Diagram

```
START
  │
  ▼
┌─────────────────────────────────────┐
│  User Opens Registration Page       │
│  (frontend/Register.js)             │
└─────────────────────────────────────┘
  │
  ▼
┌─────────────────────────────────────┐
│  User Fills Form                    │
│  • Name: "John Doe"                │
│  • Email: "john@email.com"         │
│  • Password: "SecPass123!"         │
│  • Confirm: "SecPass123!"          │
│  • Role: SELECT ► "User" or "Admin"│ ◄─── ✨ NEW!
└─────────────────────────────────────┘
  │
  ▼
┌─────────────────────────────────────┐
│  Frontend Validation                │
│  ✓ All fields filled                │
│  ✓ Passwords match                  │
│  ✓ Password meets requirements      │
│  ✓ Role selected                    │
└─────────────────────────────────────┘
  │
  ▼
┌─────────────────────────────────────┐
│  POST /api/auth/register            │
│  {                                  │
│    name, email, password,           │
│    confirmPassword, role ◄─── NEW!  │
│  }                                  │
└─────────────────────────────────────┘
  │
  ▼
┌─────────────────────────────────────┐
│  Backend: auth.routes.js            │
│  ✓ Validate required fields         │
│  ✓ Check role is valid              │
│  ✓ Validate password strength       │
│  ✓ Check email unique               │
└─────────────────────────────────────┘
  │
  ▼
┌─────────────────────────────────────┐
│  Hash Password with bcrypt          │
│  (12 rounds)                        │
│  "SecPass123!" → $2b$12$...x3Z      │
└─────────────────────────────────────┘
  │
  ▼
┌─────────────────────────────────────┐
│  Save to MongoDB                    │
│  {                                  │
│    name: "John Doe",                │
│    email: "john@email.com",         │
│    password: "$2b$12$...x3Z",       │
│    role: "user" ◄─── STORED!        │
│    isActive: true,                  │
│    createdAt: Date.now()            │
│  }                                  │
└─────────────────────────────────────┘
  │
  ▼
┌─────────────────────────────────────┐
│  Generate JWT Token                 │
│  {                                  │
│    id: "507f...",                   │
│    role: "user" ◄─── IN TOKEN!      │
│    iat: 1699...,                    │
│    exp: 1699... (24h later)         │
│  }                                  │
│  Sign with JWT_SECRET               │
│  Token: eyJhbGc... (long string)    │
└─────────────────────────────────────┘
  │
  ▼
┌─────────────────────────────────────┐
│  Return Response (201 Created)      │
│  {                                  │
│    status: "success",               │
│    message: "Registered as user",   │
│    token: "eyJhbGc...",             │
│    data: { user: {...} }            │
│  }                                  │
└─────────────────────────────────────┘
  │
  ▼
┌─────────────────────────────────────┐
│  Frontend: Store Token              │
│  localStorage.setItem(               │
│    'token',                          │
│    "eyJhbGc..."                     │
│  )                                  │
└─────────────────────────────────────┘
  │
  ▼
┌─────────────────────────────────────┐
│  Redirect to Dashboard              │
│  Token Ready for Requests           │
└─────────────────────────────────────┘
  │
  ▼
END
```

---

## 🔐 Authorization Flow Diagram

```
START: API Request Arrives
  │
  ▼
┌────────────────────────────────────────┐
│  Extract Authorization Header          │
│  Authorization: Bearer eyJhbGc...      │
└────────────────────────────────────────┘
  │
  ├─ No token? ───────┐
  │                   │
  │                   ▼
  │           Return 401: Unauthorized
  │           "No token provided"
  │
  ▼
┌────────────────────────────────────────┐
│  middleware/auth.middleware.js         │
│  authenticate()                        │
│                                        │
│  ✓ Verify JWT Signature                │
│  ✓ Decode Token                        │
│  ├─ Extract: id & role                 │
└────────────────────────────────────────┘
  │
  ├─ Invalid Signature? ──────┐
  │  Expired Token?           │
  │                           │
  │                           ▼
  │                   Return 401: Invalid
  │                   "Token verification failed"
  │
  ▼
┌────────────────────────────────────────┐
│  Fetch User from MongoDB               │
│  User.findById(decoded.id)             │
└────────────────────────────────────────┘
  │
  ├─ User Not Found? ─────┐
  │  Not Active?          │
  │                       │
  │                       ▼
  │                Return 401: Not Found
  │                "User not found or inactive"
  │
  ▼
┌────────────────────────────────────────┐
│  Attach User to Request                │
│  req.user = {                          │
│    _id: "507f...",                    │
│    name: "John Doe",                   │
│    role: "user" ◄─── ROLE AVAILABLE   │
│    ...                                 │
│  }                                     │
└────────────────────────────────────────┘
  │
  ▼
┌────────────────────────────────────────┐
│  Check Route Authorization             │
│                                        │
│  Is route protected?                   │
│  authorize('admin')?                   │
└────────────────────────────────────────┘
  │
  ├─ No Protection ──────────────────────────┐
  │  Proceed to Handler                      │
  │                                          │
  │                   ┌─────────────────────┐│
  │                   │ ✓ Access Granted    ││
  │                   │ Execute Handler     ││
  │                   └─────────────────────┘│
  │                                          │
  ▼
┌────────────────────────────────────────┐  │
│  Check User Role                       │◄─┘
│  req.user.role === 'admin'?            │
└────────────────────────────────────────┘
  │
  ├─ YES ──────────────────────────────────┐
  │  User has 'admin' role                 │
  │                                        │
  │                   ┌─────────────────────┐
  │                   │ ✓ Access Granted    │
  │                   │ Execute Handler     │
  │                   └─────────────────────┘
  │
  ├─ NO ───────────────────────────────────┐
  │  User is NOT admin                     │
  │  (e.g., user is 'user')                │
  │                                        │
  │                   ┌─────────────────────┐
  │                   │ ✗ Access Denied     │
  │                   │ Return 403          │
  │                   │ "Insufficient       │
  │                   │  permissions"       │
  │                   └─────────────────────┘
```

---

## 👥 Role Permissions Matrix

```
┌────────────────┬──────────────┬──────────┐
│  Feature       │  User Role   │ Admin    │
├────────────────┼──────────────┼──────────┤
│ Register       │      ✓       │    ✓     │
│ Login          │      ✓       │    ✓     │
│ View Profile   │      ✓       │    ✓     │
├────────────────┼──────────────┼──────────┤
│ View Rooms     │      ✓       │    ✓     │
│ Create Room    │      ✗       │    ✓     │
│ Edit Room      │      ✗       │    ✓     │
│ Delete Room    │      ✗       │    ✓     │
├────────────────┼──────────────┼──────────┤
│ Book Room      │      ✓       │    ✓     │
│ View Bookings  │      ✓       │    ✓     │
├────────────────┼──────────────┼──────────┤
│ Manage Users   │      ✗       │    ✓     │
│ View Reports   │      ✗       │    ✓     │
│ Audit Logs     │      ✗       │    ✓     │
└────────────────┴──────────────┴──────────┘
```

---

## 📊 Data Flow Diagram

```
┌─ FRONTEND ─────────────────────────────────┐
│                                             │
│  ┌──────────────────────────────────────┐  │
│  │ User selects Role: "Admin"           │  │
│  └────────────┬─────────────────────────┘  │
│               │                             │
│               │ role="admin"                │
│               ▼                             │
│  ┌──────────────────────────────────────┐  │
│  │ POST /api/auth/register              │  │
│  │ {                                    │  │
│  │   role: "admin"  ◄─── SENT          │  │
│  │ }                                    │  │
│  └────────────┬─────────────────────────┘  │
│               │                             │
└───────────────┼─────────────────────────────┘
                │
┌───────────────┼─────────────────────────────┐
│               │ BACKEND                     │
│               ▼                              │
│  ┌──────────────────────────────────────┐  │
│  │ auth.routes.js                       │  │
│  │ • Validate role                      │  │
│  │ • Hash password                      │  │
│  │ role: "admin"  ◄─── RECEIVED         │  │
│  └────────────┬─────────────────────────┘  │
│               │                             │
│               │ role: "admin"              │
│               ▼                             │
│  ┌──────────────────────────────────────┐  │
│  │ user.model.js (MongoDB)              │  │
│  │ {                                    │  │
│  │   _id: ObjectId(...),                │  │
│  │   name: "Admin",                     │  │
│  │   email: "admin@...",                │  │
│  │   password: "$2b$12$...",            │  │
│  │   role: "admin"  ◄─── STORED         │  │
│  │   isActive: true                     │  │
│  │ }                                    │  │
│  └────────────┬─────────────────────────┘  │
│               │                             │
│               │ Generate JWT               │
│               ▼                             │
│  ┌──────────────────────────────────────┐  │
│  │ JWT Token Created                    │  │
│  │ {                                    │  │
│  │   id: "507f...",                     │  │
│  │   role: "admin" ◄─── IN TOKEN        │  │
│  │   iat: 169...,                       │  │
│  │   exp: 169... (24h)                  │  │
│  │ }                                    │  │
│  └────────────┬─────────────────────────┘  │
│               │                             │
└───────────────┼─────────────────────────────┘
                │
┌───────────────┼─────────────────────────────┐
│               │ FRONTEND                    │
│               ▼                              │
│  ┌──────────────────────────────────────┐  │
│  │ Response with token                  │  │
│  │ {                                    │  │
│  │   status: "success",                 │  │
│  │   token: "eyJhbGc...",               │  │
│  │   data: {                            │  │
│  │     user: {                          │  │
│  │       role: "admin" ◄─── RECEIVED   │  │
│  │     }                                │  │
│  │   }                                  │  │
│  │ }                                    │  │
│  └────────────┬─────────────────────────┘  │
│               │                             │
│               │ localStorage.setItem(...)   │
│               ▼                             │
│  ┌──────────────────────────────────────┐  │
│  │ Token Stored                         │  │
│  │ Authorization: Bearer eyJhbGc...    │  │
│  │ Ready for Admin Requests             │  │
│  └──────────────────────────────────────┘  │
│                                             │
└─────────────────────────────────────────────┘
```

---

## 🔑 Key Concepts

### JWT Token Structure
```
┌──────────────────────────────────────────────────────┐
│  JWT Token: eyJhbGc...                              │
│                                                      │
│  ┌─ HEADER ──────────────────────────────────────┐ │
│  │ {                                              │ │
│  │   "alg": "HS256",                              │ │
│  │   "typ": "JWT"                                 │ │
│  │ }                                              │ │
│  └────────────────────────────────────────────────┘ │
│                                                      │
│  ┌─ PAYLOAD ─────────────────────────────────────┐ │
│  │ {                                              │ │
│  │   "id": "507f1f77bcf86cd799439011",            │ │
│  │   "role": "admin",  ◄─── ROLE INCLUDED        │ │
│  │   "iat": 1699694400,                           │ │
│  │   "exp": 1699780800                            │ │
│  │ }                                              │ │
│  └────────────────────────────────────────────────┘ │
│                                                      │
│  ┌─ SIGNATURE ───────────────────────────────────┐ │
│  │ HMACSHA256(                                    │ │
│  │   base64(header) + "." + base64(payload),     │ │
│  │   "JWT_SECRET_KEY"                             │ │
│  │ )                                              │ │
│  └────────────────────────────────────────────────┘ │
└──────────────────────────────────────────────────────┘
```

---

## 🔒 Password Security

```
User Input:
  "SecurePass123!"
         │
         ▼
┌─────────────────────────────────────┐
│ Validation                          │
├─────────────────────────────────────┤
│ ✓ Length ≥ 8 characters            │
│ ✓ Contains uppercase (A-Z)         │
│ ✓ Contains lowercase (a-z)         │
│ ✓ Contains number (0-9)            │
│ ✓ Contains special (!@#$%^&*)      │
└─────────────────────────────────────┘
         │ Valid
         ▼
┌─────────────────────────────────────┐
│ Hashing with bcrypt                 │
│ rounds: 12                          │
├─────────────────────────────────────┤
│ Password → Hash                     │
│ "SecurePass123!" →                  │
│ "$2b$12$...(60 chars)...x3Z"        │
│                                     │
│ Each hash is unique due to salt     │
│ Cannot be reversed                  │
│ Takes significant CPU time          │
└─────────────────────────────────────┘
         │ Hashed
         ▼
    Store in Database
```

---

## 📈 CI/CD Pipeline Stages

```
┌──────────────────────────────────────────────────┐
│          GitHub Actions Pipeline                 │
└──────────────────────────────────────────────────┘

Stage 1: BUILD
└─ compile backend
└─ compile frontend
└─ install dependencies
   │
   ├─ Success? ✓
   │
   ▼
Stage 2: TEST
└─ backend tests (with MongoDB)
└─ frontend tests
└─ RBAC test cases (16 tests)
   │
   ├─ All pass? ✓
   │
   ▼
Stage 3: COVERAGE
└─ backend coverage: 75% threshold
└─ frontend coverage: 75% threshold
└─ generate reports
   │
   ├─ Pass? ✓
   │
   ▼
Stage 4: LINT
└─ ESLint backend: score ≥ 7.5
└─ ESLint frontend: score ≥ 7.5
   │
   ├─ Pass? ✓
   │
   ▼
Stage 5: SECURITY
└─ npm audit dependencies
└─ RBAC verification
└─ token security check
   │
   ├─ Pass? ✓
   │
   ▼
Stage 6: SUMMARY
└─ create report
└─ list all features
└─ show status

RESULT: ✅ Pipeline Success
```

---

## 📋 File Dependencies

```
Frontend
│
├─ Register.js
│  ├─ Uses role dropdown
│  └─ Sends to backend
│
├─ index.css
│  └─ Styles role dropdown
│
└─ localStorage
   └─ Stores JWT token


Backend
│
├─ server.js
│  ├─ Imports auth.routes
│  └─ Imports admin.routes
│
├─ auth.routes.js
│  ├─ Uses User.model
│  ├─ Uses JWT
│  ├─ Uses middleware
│  └─ Uses password validator
│
├─ admin.routes.js
│  ├─ Uses middleware
│  └─ Uses auth checks
│
├─ middleware/auth.middleware.js
│  ├─ Uses JWT
│  └─ Uses User.model
│
├─ models/user.model.js
│  ├─ Uses MongoDB
│  └─ Uses bcrypt
│
└─ __tests__/rbac.test.js
   ├─ Tests all routes
   └─ Tests auth middleware
```

---

## 🎯 Summary Table

```
┌─────────────────┬──────────────┬─────────────┬────────────┐
│ Component       │ File         │ Type        │ Status     │
├─────────────────┼──────────────┼─────────────┼────────────┤
│ User Model      │ user.model   │ Modified    │ ✅ Ready   │
│ Auth Middleware │ auth.mw      │ Created     │ ✅ Ready   │
│ Auth Routes     │ auth.routes  │ Modified    │ ✅ Ready   │
│ Admin Routes    │ admin.routes │ Created     │ ✅ Ready   │
│ Register Form   │ Register.js  │ Modified    │ ✅ Ready   │
│ CSS Styles      │ index.css    │ Modified    │ ✅ Ready   │
│ Test Suite      │ rbac.test    │ Created     │ ✅ Ready   │
│ CI/CD Pipeline  │ ci-cd.yml    │ Modified    │ ✅ Ready   │
└─────────────────┴──────────────┴─────────────┴────────────┘
```

---

**Created:** November 11, 2025
**Version:** 1.0
**Status:** ✅ Complete
