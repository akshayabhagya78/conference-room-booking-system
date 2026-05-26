# Testing Admin Room Management Features

## Current System Status
✅ Backend server running on `http://localhost:5000`
✅ Frontend server running on `http://localhost:3000`
✅ MongoDB connected successfully

## How to Test Admin Features

### Step 1: Create First Admin Account
Since no admins exist yet, you can create the first admin account during registration.

**Endpoint**: `POST http://localhost:5000/api/auth/register`

**Request Body**:
```json
{
  "name": "Admin User",
  "email": "admin@example.com",
  "password": "AdminPassword123!",
  "confirmPassword": "AdminPassword123!",
  "role": "admin"
}
```

**Expected Response**:
```json
{
  "status": "success",
  "message": "User registered successfully as admin",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "data": {
    "user": {
      "_id": "...",
      "name": "Admin User",
      "email": "admin@example.com",
      "role": "admin",
      "isActive": true,
      "createdAt": "2025-11-13T...",
      "updatedAt": "2025-11-13T..."
    }
  }
}
```

### Step 2: Create Regular User Account
After the admin exists, regular users can only register as "user" role.

**Endpoint**: `POST http://localhost:5000/api/auth/register`

**Request Body**:
```json
{
  "name": "Regular User",
  "email": "user@example.com",
  "password": "UserPassword123!",
  "confirmPassword": "UserPassword123!",
  "role": "user"
}
```

**Response**: Same structure as admin registration

### Step 3: Login with Admin Account
**Endpoint**: `POST http://localhost:5000/api/auth/login`

**Request Body**:
```json
{
  "email": "admin@example.com",
  "password": "AdminPassword123!"
}
```

**Expected Response**:
```json
{
  "status": "success",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "data": {
    "user": {
      "_id": "...",
      "name": "Admin User",
      "email": "admin@example.com",
      "role": "admin",
      "isActive": true
    }
  }
}
```

**Save the token** - you'll need it for admin operations.

### Step 4: Access Admin Room Management in Frontend
1. Go to `http://localhost:3000`
2. Click on Admin or navigate to the admin room management section
3. You should see a list of rooms (empty if first time)
4. Click "+ Add New Room" to create a room

### Step 5: Test Admin Room API Endpoints

#### Create a Room
**Endpoint**: `POST http://localhost:5000/api/admin/rooms`

**Headers**:
```
Authorization: Bearer <your_admin_token_from_step_3>
Content-Type: application/json
```

**Request Body**:
```json
{
  "name": "Conference Room A",
  "capacity": 20,
  "location": "Building A, Floor 2",
  "pricePerHour": 500,
  "description": "Well-equipped conference room with modern amenities",
  "amenities": ["Projector", "Whiteboard", "Video Conference", "WiFi"],
  "isAvailable": true
}
```

**Expected Response** (201 Created):
```json
{
  "status": "success",
  "message": "Room created successfully",
  "data": {
    "room": {
      "_id": "...",
      "name": "Conference Room A",
      "capacity": 20,
      "location": "Building A, Floor 2",
      "pricePerHour": 500,
      "amenities": ["Projector", "Whiteboard", "Video Conference", "WiFi"],
      "isAvailable": true,
      "createdBy": {
        "_id": "...",
        "name": "Admin User",
        "email": "admin@example.com"
      },
      "createdAt": "2025-11-13T...",
      "updatedAt": "2025-11-13T..."
    }
  }
}
```

#### Get All Rooms
**Endpoint**: `GET http://localhost:5000/api/admin/rooms`

**Headers**:
```
Authorization: Bearer <your_admin_token>
```

**Expected Response** (200 OK):
```json
{
  "status": "success",
  "data": {
    "rooms": [
      {
        "_id": "...",
        "name": "Conference Room A",
        ...
      }
    ]
  }
}
```

#### Update a Room
**Endpoint**: `PUT http://localhost:5000/api/admin/rooms/<room_id>`

**Headers**:
```
Authorization: Bearer <your_admin_token>
Content-Type: application/json
```

**Request Body** (partial update):
```json
{
  "capacity": 25,
  "pricePerHour": 600
}
```

#### Delete a Room
**Endpoint**: `DELETE http://localhost:5000/api/admin/rooms/<room_id>`

**Headers**:
```
Authorization: Bearer <your_admin_token>
```

### Step 6: Test Access Control
Try accessing admin endpoints with regular user token - should get **403 Forbidden**

## RBAC Rules Implemented

| Operation | User Role | Result |
|-----------|-----------|--------|
| Create Room | Admin | ✅ Allowed |
| Create Room | User | ❌ 403 Forbidden |
| Update Room | Admin | ✅ Allowed |
| Update Room | User | ❌ 403 Forbidden |
| Delete Room | Admin | ✅ Allowed |
| Delete Room | User | ❌ 403 Forbidden |
| Register as Admin (first time) | Anyone | ✅ Allowed |
| Register as Admin (after one exists) | Anyone | ❌ 403 Forbidden |
| Register as User | Anyone | ✅ Allowed |
| View Admin Panel | Admin | ✅ Allowed |
| View Admin Panel | User | ❌ Redirected to home |

## Error Codes

| Code | Meaning |
|------|---------|
| 201 | Created successfully |
| 200 | OK - Operation successful |
| 400 | Bad Request - Invalid data |
| 401 | Unauthorized - Missing or invalid token |
| 403 | Forbidden - Insufficient permissions |
| 404 | Not Found - Resource doesn't exist |
| 500 | Server Error |

## Frontend Testing

### Login Flow
1. Go to `http://localhost:3000`
2. Register as first admin (with role: "admin")
3. Or login with existing admin credentials
4. You should be redirected to admin dashboard

### Admin Dashboard
1. View all rooms in a table
2. Click "Add New Room" button
3. Fill in room details
4. Click "Create Room"
5. Verify room appears in the list
6. Click "Edit" to modify a room
7. Click "Delete" to remove a room

### Non-Admin Access
1. Register as regular user (role will be forced to "user")
2. Try accessing admin URL `/admin/rooms`
3. Should see error message and redirect to home page

## Troubleshooting

### Port 5000 Already in Use
```powershell
Get-Process -Name node | Stop-Process -Force
```

### Port 3000 Already in Use
```powershell
Get-Process -Name node | Stop-Process -Force
```

### MongoDB Connection Failed
- Ensure MongoDB is running locally
- Check if MongoDB connection string is correct in environment

### Token Expired
- Login again to get a new token
- Tokens expire after 24 hours by default

## Key Improvements Made

✅ Fixed 404 error on POST `/api/admin/rooms`
✅ Implemented proper RBAC enforcement
✅ First admin can be created during registration
✅ Subsequent admin creation is blocked
✅ All admin operations require valid JWT token
✅ Admin access verified on frontend
✅ Proper error messages for unauthorized access
✅ MongoDB model used instead of mock data
