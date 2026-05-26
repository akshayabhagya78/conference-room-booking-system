# CRBS API Documentation - with RBAC

## Base URL
```
http://localhost:5000/api
```

---

## Authentication Endpoints

### 1. Register User with Role Selection
**Endpoint:** `POST /auth/register`

**Description:** Register a new user with role selection (user or admin)

**Headers:**
```
Content-Type: application/json
```

**Request Body:**
```json
{
    "name": "John Doe",
    "email": "john@example.com",
    "password": "SecurePassword123!",
    "confirmPassword": "SecurePassword123!",
    "role": "user"  // or "admin"
}
```

**Success Response (201):**
```json
{
    "status": "success",
    "message": "User registered successfully as user",
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "data": {
        "user": {
            "_id": "507f1f77bcf86cd799439011",
            "name": "John Doe",
            "email": "john@example.com",
            "role": "user",
            "isActive": true,
            "createdAt": "2025-11-11T10:30:00.000Z"
        }
    }
}
```

**Error Response (400):**
```json
{
    "status": "fail",
    "message": "Please select a valid role (user or admin)"
}
```

**Validation Rules:**
- Name: Required, max 255 characters
- Email: Required, valid format, unique
- Password: Min 8 characters, must include:
  - At least one uppercase letter
  - At least one lowercase letter
  - At least one digit
  - At least one special character
- Role: Required, must be 'user' or 'admin'
- Passwords must match

---

### 2. Login User
**Endpoint:** `POST /auth/login`

**Description:** Authenticate user and receive JWT token with role

**Headers:**
```
Content-Type: application/json
```

**Request Body:**
```json
{
    "email": "john@example.com",
    "password": "SecurePassword123!"
}
```

**Success Response (200):**
```json
{
    "status": "success",
    "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
    "data": {
        "user": {
            "_id": "507f1f77bcf86cd799439011",
            "name": "John Doe",
            "email": "john@example.com",
            "role": "user",
            "isActive": true
        }
    }
}
```

**Error Responses:**
- 400: Missing email or password
- 401: Incorrect email or password
- 403: Account is inactive

---

### 3. Get User Profile
**Endpoint:** `GET /auth/profile`

**Description:** Get current authenticated user's profile

**Headers:**
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Success Response (200):**
```json
{
    "status": "success",
    "data": {
        "user": {
            "_id": "507f1f77bcf86cd799439011",
            "name": "John Doe",
            "email": "john@example.com",
            "role": "user",
            "isActive": true
        }
    }
}
```

**Error Responses:**
- 401: No token / Invalid token / Expired token

---

## Admin Endpoints (RBAC Protected)

### 4. Get All Rooms (Admin Only)
**Endpoint:** `GET /admin/rooms`

**Description:** List all conference rooms (admin only)

**Headers:**
```
Authorization: Bearer <admin-token>
Content-Type: application/json
```

**Success Response (200):**
```json
{
    "status": "success",
    "data": {
        "rooms": [
            {
                "id": 1,
                "name": "Conference Room A",
                "capacity": 10,
                "amenities": ["projector", "whiteboard", "video conference"],
                "location": "Building A, Floor 2",
                "createdBy": "507f1f77bcf86cd799439011",
                "createdAt": "2025-11-11T10:00:00.000Z"
            }
        ]
    }
}
```

**Error Responses:**
- 401: Missing or invalid token
- 403: User does not have admin role

---

### 5. Create Room (Admin Only)
**Endpoint:** `POST /admin/rooms`

**Description:** Create a new conference room (admin only)

**Headers:**
```
Authorization: Bearer <admin-token>
Content-Type: application/json
```

**Request Body:**
```json
{
    "name": "Conference Room A",
    "capacity": 10,
    "amenities": ["projector", "whiteboard", "video conference"],
    "location": "Building A, Floor 2"
}
```

**Success Response (201):**
```json
{
    "status": "success",
    "message": "Room created successfully",
    "data": {
        "room": {
            "id": 1,
            "name": "Conference Room A",
            "capacity": 10,
            "amenities": ["projector", "whiteboard", "video conference"],
            "location": "Building A, Floor 2",
            "createdBy": "507f1f77bcf86cd799439011",
            "createdAt": "2025-11-11T10:00:00.000Z"
        }
    }
}
```

**Error Responses:**
- 400: Missing required fields or invalid data
- 400: Room with this name already exists
- 400: Capacity must be between 1 and 500
- 401: Missing or invalid token
- 403: User does not have admin role

**Validation Rules:**
- Name: Required, unique
- Capacity: Required, integer between 1-500
- Location: Required
- Amenities: Optional array of strings

---

### 6. Update Room (Admin Only)
**Endpoint:** `PUT /admin/rooms/:roomId`

**Description:** Update an existing conference room (admin only)

**Headers:**
```
Authorization: Bearer <admin-token>
Content-Type: application/json
```

**Request Body:**
```json
{
    "name": "Updated Room Name",
    "capacity": 15,
    "amenities": ["projector", "whiteboard", "video conference", "speaker phone"],
    "location": "Building B, Floor 1"
}
```

**Success Response (200):**
```json
{
    "status": "success",
    "message": "Room updated successfully",
    "data": {
        "room": {
            "id": 1,
            "name": "Updated Room Name",
            "capacity": 15,
            "amenities": ["projector", "whiteboard", "video conference", "speaker phone"],
            "location": "Building B, Floor 1",
            "updatedBy": "507f1f77bcf86cd799439011",
            "updatedAt": "2025-11-11T11:00:00.000Z"
        }
    }
}
```

**Error Responses:**
- 404: Room not found
- 400: Invalid data (e.g., capacity out of range)
- 401: Missing or invalid token
- 403: User does not have admin role

---

### 7. Delete Room (Admin Only)
**Endpoint:** `DELETE /admin/rooms/:roomId`

**Description:** Delete a conference room (admin only)

**Headers:**
```
Authorization: Bearer <admin-token>
Content-Type: application/json
```

**Success Response (200):**
```json
{
    "status": "success",
    "message": "Room deleted successfully",
    "data": {
        "room": {
            "id": 1,
            "name": "Conference Room A",
            "capacity": 10,
            "amenities": ["projector", "whiteboard", "video conference"],
            "location": "Building A, Floor 2"
        }
    }
}
```

**Error Responses:**
- 404: Room not found
- 401: Missing or invalid token
- 403: User does not have admin role

---

### 8. Get Room Details
**Endpoint:** `GET /admin/rooms/:roomId`

**Description:** Get details of a specific room (authenticated users only)

**Headers:**
```
Authorization: Bearer <token>
Content-Type: application/json
```

**Success Response (200):**
```json
{
    "status": "success",
    "data": {
        "room": {
            "id": 1,
            "name": "Conference Room A",
            "capacity": 10,
            "amenities": ["projector", "whiteboard", "video conference"],
            "location": "Building A, Floor 2",
            "createdAt": "2025-11-11T10:00:00.000Z"
        }
    }
}
```

**Error Responses:**
- 404: Room not found
- 401: Missing or invalid token

---

## Error Handling

### Standard Error Response Format
```json
{
    "status": "fail",
    "message": "Description of the error"
}
```

### Common HTTP Status Codes
- **200**: OK - Request successful
- **201**: Created - Resource created successfully
- **400**: Bad Request - Invalid input or validation error
- **401**: Unauthorized - Missing or invalid token
- **403**: Forbidden - User doesn't have required permissions/role
- **404**: Not Found - Resource not found
- **500**: Internal Server Error - Server error

---

## Authentication & Authorization

### Token Format
JWT tokens are used for authentication. Include in Authorization header:
```
Authorization: Bearer <token>
```

### Token Payload
```json
{
    "id": "507f1f77bcf86cd799439011",
    "role": "user",  // or "admin"
    "iat": 1699694400,
    "exp": 1699780800
}
```

### Token Expiry
- Default expiry: 24 hours
- After expiry, user must login again

---

## Rate Limiting

- **Limit:** 100 requests per hour per IP
- **Applied to:** All `/api/*` endpoints
- **Headers Return:**
  - `X-RateLimit-Limit`: Maximum requests
  - `X-RateLimit-Remaining`: Requests remaining
  - `X-RateLimit-Reset`: Unix timestamp of reset time

---

## Role-Based Access Control

### Roles and Permissions

| Endpoint | User | Admin |
|---|---|---|
| GET /auth/profile | ✅ | ✅ |
| GET /admin/rooms | ❌ | ✅ |
| POST /admin/rooms | ❌ | ✅ |
| PUT /admin/rooms/:id | ❌ | ✅ |
| DELETE /admin/rooms/:id | ❌ | ✅ |
| GET /admin/rooms/:id | ✅ | ✅ |

---

## Examples

### cURL - Register as User
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "John Doe",
    "email": "john@example.com",
    "password": "SecurePass123!",
    "confirmPassword": "SecurePass123!",
    "role": "user"
  }'
```

### cURL - Register as Admin
```bash
curl -X POST http://localhost:5000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Admin User",
    "email": "admin@example.com",
    "password": "AdminPass123!",
    "confirmPassword": "AdminPass123!",
    "role": "admin"
  }'
```

### cURL - Login
```bash
curl -X POST http://localhost:5000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "john@example.com",
    "password": "SecurePass123!"
  }'
```

### cURL - Create Room (Admin Only)
```bash
curl -X POST http://localhost:5000/api/admin/rooms \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN_HERE" \
  -d '{
    "name": "Conference Room A",
    "capacity": 10,
    "amenities": ["projector", "whiteboard"],
    "location": "Building A, Floor 2"
  }'
```

### JavaScript/Axios - Create Room
```javascript
const token = localStorage.getItem('token');

axios.post('http://localhost:5000/api/admin/rooms', {
    name: 'Conference Room A',
    capacity: 10,
    amenities: ['projector', 'whiteboard'],
    location: 'Building A, Floor 2'
}, {
    headers: {
        'Authorization': `Bearer ${token}`
    }
});
```

---

## Security Notes

1. **Always use HTTPS** in production
2. **Never expose tokens** in logs or console
3. **Store tokens securely** in localStorage or secure cookies
4. **Include Authorization header** for protected routes
5. **Validate token expiry** and refresh if needed
6. **Never send passwords** in URLs or logs
7. **Use strong passwords** meeting minimum requirements

---

## Changelog

### Version 1.0 (2025-11-11)
- ✅ User authentication with JWT
- ✅ Role-based access control (User/Admin)
- ✅ Role selection during registration
- ✅ Admin endpoints for room management
- ✅ Password hashing with bcrypt
- ✅ CI/CD pipeline integration
