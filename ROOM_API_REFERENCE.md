# Conference Room Management - Complete API Documentation

## Base URL
```
http://localhost:5000/api
```

## Authentication
All endpoints require JWT authentication via Bearer token in the Authorization header:
```
Authorization: Bearer {jwt_token}
```

---

## Admin Room Management Endpoints

### 1. Create Conference Room
**Endpoint**: `POST /admin/rooms`  
**Role Required**: Admin  
**Description**: Create a new conference room

**Request Headers**:
```
Authorization: Bearer {admin_token}
Content-Type: application/json
```

**Request Body**:
```json
{
  "name": "Conference Room A",
  "capacity": 20,
  "location": "Building A, Floor 3",
  "amenities": ["Whiteboard", "Projector", "Video Conference", "WiFi"],
  "pricePerHour": 500,
  "description": "Large conference room with modern equipment",
  "isAvailable": true,
  "imageUrl": "https://example.com/room-a.jpg"
}
```

**Request Validation**:
- `name`: string, required, unique, length 3-100 characters
- `capacity`: number, required, range 1-1000
- `location`: string, required, max 100 characters
- `pricePerHour`: number, required, minimum 0
- `amenities`: array of strings (optional)
- `description`: string (optional), max 500 characters
- `isAvailable`: boolean (optional), default true
- `imageUrl`: string (optional), valid URL format

**Success Response (201 Created)**:
```json
{
  "status": "success",
  "message": "Room created successfully",
  "data": {
    "room": {
      "_id": "507f1f77bcf86cd799439011",
      "name": "Conference Room A",
      "capacity": 20,
      "location": "Building A, Floor 3",
      "amenities": ["Whiteboard", "Projector", "Video Conference", "WiFi"],
      "pricePerHour": 500,
      "createdBy": {
        "_id": "507f1f77bcf86cd799439012",
        "name": "Admin User",
        "email": "admin@example.com"
      },
      "createdAt": "2024-01-15T10:30:00.000Z",
      "updatedAt": "2024-01-15T10:30:00.000Z"
    }
  }
}
```

---

### 2. Get All Rooms
**Endpoint**: `GET /admin/rooms`  
**Role Required**: Admin  
**Description**: Retrieve all conference rooms with optional filtering

**Query Parameters**:
- `capacity`: number - minimum room capacity (optional)
- `isAvailable`: boolean - filter by availability (optional)

**Success Response (200 OK)**:
```json
{
  "status": "success",
  "count": 3,
  "data": {
    "rooms": [
      {
        "_id": "507f1f77bcf86cd799439011",
        "name": "Conference Room A",
        "capacity": 20,
        "location": "Building A, Floor 3",
        "amenities": ["Whiteboard", "Projector"],
        "pricePerHour": 500,
        "isAvailable": true,
        "createdBy": {
          "_id": "507f1f77bcf86cd799439012",
          "name": "Admin User"
        },
        "createdAt": "2024-01-15T10:30:00.000Z"
      }
    ]
  }
}
```

---

### 3. Get Specific Room
**Endpoint**: `GET /admin/rooms/:roomId`  
**Role Required**: Admin  
**Description**: Retrieve details of a specific conference room

**Success Response (200 OK)**:
```json
{
  "status": "success",
  "data": {
    "room": {
      "_id": "507f1f77bcf86cd799439011",
      "name": "Conference Room A",
      "capacity": 20,
      "location": "Building A, Floor 3",
      "amenities": ["Whiteboard", "Projector"],
      "pricePerHour": 500,
      "description": "Large conference room",
      "isAvailable": true,
      "createdBy": {
        "_id": "507f1f77bcf86cd799439012",
        "name": "Admin User",
        "email": "admin@example.com"
      },
      "updatedBy": null,
      "createdAt": "2024-01-15T10:30:00.000Z",
      "updatedAt": "2024-01-15T10:30:00.000Z"
    }
  }
}
```

---

### 4. Update Conference Room
**Endpoint**: `PUT /admin/rooms/:roomId`  
**Role Required**: Admin  
**Description**: Update an existing conference room

**Request Body** (all fields optional):
```json
{
  "name": "Updated Conference Room A",
  "capacity": 25,
  "location": "Building A, Floor 4",
  "amenities": ["Whiteboard", "Projector", "WiFi"],
  "pricePerHour": 600,
  "description": "Updated description",
  "isAvailable": true
}
```

**Success Response (200 OK)**:
```json
{
  "status": "success",
  "message": "Room updated successfully",
  "data": {
    "room": {
      "_id": "507f1f77bcf86cd799439011",
      "name": "Updated Conference Room A",
      "capacity": 25,
      "location": "Building A, Floor 4",
      "amenities": ["Whiteboard", "Projector", "WiFi"],
      "pricePerHour": 600,
      "createdAt": "2024-01-15T10:30:00.000Z",
      "updatedAt": "2024-01-15T15:00:00.000Z"
    }
  }
}
```

---

### 5. Delete Conference Room
**Endpoint**: `DELETE /admin/rooms/:roomId`  
**Role Required**: Admin  
**Description**: Delete a conference room

**Success Response (200 OK)**:
```json
{
  "status": "success",
  "message": "Room deleted successfully",
  "data": {
    "room": {
      "_id": "507f1f77bcf86cd799439011",
      "name": "Conference Room A",
      "capacity": 20
    }
  }
}
```

---

### 6. Search Available Rooms
**Endpoint**: `GET /rooms/search/available`  
**Role Required**: Any authenticated user  
**Description**: Search for available conference rooms

**Query Parameters**:
- `capacity`: number - minimum capacity (optional)
- `amenities`: string - filter by amenities (optional)

**Success Response (200 OK)**:
```json
{
  "status": "success",
  "count": 2,
  "data": {
    "rooms": [
      {
        "_id": "507f1f77bcf86cd799439011",
        "name": "Conference Room A",
        "capacity": 20,
        "location": "Building A, Floor 3",
        "amenities": ["Whiteboard", "Projector"],
        "pricePerHour": 500,
        "description": "Large conference room"
      }
    ]
  }
}
```

---

## HTTP Status Codes

| Code | Meaning |
|------|---------|
| 200 | Success |
| 201 | Created |
| 400 | Bad Request |
| 401 | Unauthorized |
| 403 | Forbidden (not admin) |
| 404 | Not Found |
| 500 | Server Error |

---

## Example cURL Commands

**Create Room**:
```bash
curl -X POST http://localhost:5000/api/admin/rooms \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name":"Board Room","capacity":15,"location":"Floor 2","pricePerHour":400}'
```

**List Rooms**:
```bash
curl http://localhost:5000/api/admin/rooms \
  -H "Authorization: Bearer TOKEN"
```

**Get Room**:
```bash
curl http://localhost:5000/api/admin/rooms/ROOM_ID \
  -H "Authorization: Bearer TOKEN"
```

**Update Room**:
```bash
curl -X PUT http://localhost:5000/api/admin/rooms/ROOM_ID \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"pricePerHour":500}'
```

**Delete Room**:
```bash
curl -X DELETE http://localhost:5000/api/admin/rooms/ROOM_ID \
  -H "Authorization: Bearer TOKEN"
```

**Search Available**:
```bash
curl "http://localhost:5000/api/rooms/search/available?capacity=20" \
  -H "Authorization: Bearer TOKEN"
```

---

## Amenities

Valid amenity values:
- Whiteboard
- Projector
- Video Conference
- WiFi
- AC
- Parking
- Accessible
- Kitchen
- Sound System

---

**Implementation Status**: ✅ COMPLETE  
**Last Updated**: 2024-01-15
