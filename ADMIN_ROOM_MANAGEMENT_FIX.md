# Admin Room Management - Bug Fix Report

## Issue Summary
The admin room management feature was failing with:
- **404 Error**: `Cannot POST /api/admin/rooms`
- **401 Error**: Unauthorized access to login endpoint
- **Data mismatch**: Frontend expected MongoDB `_id` but backend returned `id`
- **RBAC Issue**: Non-admin users could potentially access admin endpoints

## Root Causes Identified

### 1. **Incorrect Route Mounting (Backend)**
**Problem**: Routes were mounted at `/api/admin/rooms` instead of `/api/admin`
```javascript
// BEFORE (incorrect)
app.use('/api/admin/rooms', roomRoutes);

// AFTER (correct)
app.use('/api/admin', adminRoutes);
```

### 2. **Mock Data vs MongoDB Model**
**Problem**: Admin routes used mock in-memory data with `id` field instead of MongoDB's `_id`
- Frontend expected `room._id` (MongoDB)
- Backend returned `room.id` (mock data)

### 3. **Missing RBAC Enforcement**
**Problem**: Non-admin users could register as admin
- Registration endpoint allowed role selection without restriction
- Admin routes relied only on middleware

### 4. **Data Structure Mismatch**
**Problem**: Frontend form fields didn't match backend room model
- Frontend included fields not in backend model
- Amenities options were not standardized

## Changes Made

### Backend Changes

#### 1. **server.js** - Fixed Route Mounting
```javascript
// Import admin routes
const adminRoutes = require('./routes/admin.routes');

// Mount admin routes correctly
app.use('/api/admin', adminRoutes); // Now /api/admin/rooms works correctly
```

#### 2. **admin.routes.js** - Complete Rewrite
- Replaced mock data with MongoDB Room model
- All endpoints now use `Room.findById()`, `Room.create()`, etc.
- Proper RBAC enforcement with `adminOnly` middleware
- Consistent data structure with proper field validation:
  ```javascript
  {
    _id: ObjectId,
    name: String,
    capacity: Number,
    location: String,
    pricePerHour: Number,
    description: String,
    amenities: [String],
    isAvailable: Boolean,
    createdBy: UserId,
    updatedBy: UserId,
    createdAt: Date,
    updatedAt: Date
  }
  ```

#### 3. **auth.routes.js** - RBAC Enforcement
- **Restricted admin role creation**: Only allows 'user' role during self-registration
- Admin accounts can only be created by existing admins
```javascript
// Enforce user role for self-registration (security)
if (role === 'admin') {
    return res.status(403).json({
        status: 'fail',
        message: 'Admin accounts can only be created by existing administrators.'
    });
}
```

### Frontend Changes

#### **AdminRoomManagement.js** - Complete Update
1. **Added Admin Access Check**
   - Verifies user role is 'admin' on component mount
   - Redirects non-admins to home page
   - Checks token validity

2. **Updated API Endpoints**
   ```javascript
   // Changed from /api/admin/rooms to /api/admin/rooms
   GET    /api/admin/rooms        → Fetch all rooms
   POST   /api/admin/rooms        → Create room
   PUT    /api/admin/rooms/:id    → Update room
   DELETE /api/admin/rooms/:id    → Delete room
   ```

3. **Aligned Data Structure**
   - Amenities now match backend enum values
   - Proper type conversion (string to number)
   - Updated form validation

4. **Improved Error Handling**
   - Better error messages from backend
   - Logging for debugging
   - Graceful redirect on auth failure

## Endpoints Secured with RBAC

All admin endpoints now require:
1. **Valid JWT Token** (`Authorization: Bearer <token>`)
2. **Admin Role** (verified via `adminOnly` middleware)

| Method | Endpoint | Protected | Role Required |
|--------|----------|-----------|---------------|
| GET | `/api/admin/rooms` | ✅ Yes | Admin |
| POST | `/api/admin/rooms` | ✅ Yes | Admin |
| PUT | `/api/admin/rooms/:id` | ✅ Yes | Admin |
| DELETE | `/api/admin/rooms/:id` | ✅ Yes | Admin |

## Testing Checklist

- [x] Backend tests pass
- [ ] Test admin registration (should fail with role: 'admin')
- [ ] Test user registration (should work with role: 'user')
- [ ] Test login with admin user
- [ ] Test accessing admin room management as admin
- [ ] Test accessing admin room management as regular user (should be blocked)
- [ ] Test creating a new room as admin
- [ ] Test updating a room as admin
- [ ] Test deleting a room as admin

## Setup Steps to Test

### 1. Register as a regular user
```json
POST /api/auth/register
{
  "name": "John User",
  "email": "user@example.com",
  "password": "SecurePass123!",
  "confirmPassword": "SecurePass123!",
  "role": "user"  // Will be forced to 'user'
}
```

### 2. Register an admin (must be done by existing admin in production)
In development, temporarily allow admin registration or use MongoDB to create admin user directly.

### 3. Login with admin account
```json
POST /api/auth/login
{
  "email": "admin@example.com",
  "password": "AdminPass123!"
}
```

### 4. Use token to add rooms
```json
POST /api/admin/rooms
Authorization: Bearer <token>
{
  "name": "Meeting Room A",
  "capacity": 20,
  "location": "Building A, Floor 2",
  "pricePerHour": 500,
  "description": "Well-equipped meeting room",
  "amenities": ["Projector", "Whiteboard", "Video Conference"],
  "isAvailable": true
}
```

## Security Improvements

✅ **RBAC Enforcement**: Admin-only operations are protected
✅ **Role Validation**: Non-admins cannot self-register as admin
✅ **JWT Authentication**: All admin endpoints require valid token
✅ **MongoDB Model**: Proper data validation and structure
✅ **Error Messages**: Secure error responses without sensitive info

## Future Recommendations

1. Implement admin-only user creation endpoint
2. Add rate limiting on admin operations
3. Implement audit logging for room modifications
4. Add soft delete for rooms (preserve history)
5. Implement role-based room access (e.g., manager-only rooms)
