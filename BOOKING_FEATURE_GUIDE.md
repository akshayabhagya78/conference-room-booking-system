# Room Booking Request Feature Documentation

## Overview

The Room Booking Request feature enables users to create, manage, and track conference room bookings with advanced functionality including real-time availability checking, conflict detection, and approval workflows.

## Feature Specification (Based on SRS)

### CRBS-F-012: Book a Room with Details

**Requirement**: Users can create a booking request with date, time, duration, and meeting details.

**Implementation**:
- Create booking form with comprehensive input fields
- Real-time availability checking
- Conflict detection before submission
- Persistent storage in MongoDB

**Components**:
- `frontend/src/components/BookingRequest.js` - Main booking component
- `backend/models/booking.model.js` - Booking data model
- `backend/routes/bookings.routes.js` - Booking API endpoints

---

### CRBS-F-020: Prevent Double-Booking (Conflict Detection)

**Requirement**: System must prevent room bookings that overlap with existing bookings.

**Implementation**:
- Pre-save hook in Booking model checks for conflicts
- `/check-availability` endpoint validates time slots
- Compound MongoDB index for efficient queries
- User feedback shows conflicting bookings

**Query Logic**:
```javascript
// Find overlapping bookings
Booking.find({
  roomId: room_id,
  $or: [
    { startTime: { $lt: end }, endTime: { $gt: start } },
    { startTime: { $gte: start, $lt: end } }
  ],
  status: { $ne: 'Cancelled' }
})
```

**Index**:
```javascript
// Compound index for performance
db.bookings.createIndex({
  roomId: 1,
  startTime: 1,
  endTime: 1,
  status: 1
})
```

---

### CRBS-F-030: Modify Existing Booking

**Requirement**: Users can modify booking details before approval.

**Implementation**:
- `PUT /api/bookings/:bookingId` endpoint
- Only allowed for Pending bookings
- Automatic conflict re-validation
- Audit trail maintained

**Modifiable Fields**:
- ✅ title, description, purpose
- ✅ startTime, endTime (with validation)
- ✅ attendees, requirements
- ❌ roomId (requires new booking)

---

### CRBS-F-031: Cancel Booking and Free Slot

**Requirement**: Users can cancel bookings to free room slots.

**Implementation**:
- `DELETE /api/bookings/:bookingId` endpoint
- Soft delete (status changed to Cancelled)
- Optional cancellation reason
- Freed slots available for new bookings
- Admin can mark as completed

---

### CRBS-F-050: Add/Edit/Remove Conference Rooms (Admin)

**Requirement**: Admin can manage room inventory.

**Implementation**:
- `GET /api/admin/rooms` - List all rooms
- `POST /api/admin/rooms` - Create new room
- `PUT /api/admin/edit/:roomId` - Edit room details
- `DELETE /api/admin/remove/:roomId` - Remove room
- Room capacity affects booking validation

**Room Fields**:
- name, location, capacity, amenities, equipment
- availability (working hours, blackout dates)
- status (active, maintenance, archived)

---

### CRBS-SR-003: Role-Based Access Control

**Requirement**: Enforce RBAC for all operations.

**Implementation**:
- Three roles: User, Admin, Manager
- Middleware-based authorization
- Permission matrix:

| Operation | User | Admin | Manager |
|-----------|------|-------|---------|
| Create booking | ✅ | ✅ | ✅ |
| View own bookings | ✅ | ✅ | ✅ |
| View all bookings | ❌ | ✅ | ✅ |
| Approve booking | ❌ | ✅ | ✅ |
| Manage rooms | ❌ | ✅ | ❌ |
| Edit own booking | ✅ (Pending) | ✅ | ✅ |
| Cancel booking | ✅ | ✅ | ✅ |

---

### CRBS-NF-001: Performance Requirement

**Requirement**: Room search must complete in ≤2 seconds for 90% of queries.

**Implementation**:
- Compound MongoDB indexes
- Query optimization
- Connection pooling
- Caching (if needed)

**Performance Targets**:
- List rooms: <200ms
- Check availability: <500ms
- Create booking: <1000ms
- List bookings: <500ms

---

## Frontend Implementation

### BookingRequest Component

**File**: `frontend/src/components/BookingRequest.js`

**Features**:
1. **Tab Interface**
   - Create Booking tab
   - My Bookings tab

2. **Create Booking Form**
   - Room selection dropdown (with capacity info)
   - Meeting title (required)
   - Description (optional, max 500 chars)
   - Start/End time (datetime-local inputs)
   - Purpose dropdown (Meeting, Conference, Training, etc.)
   - Number of attendees
   - Requirements checkboxes (projector, whiteboard, video conference, wifi, parking)
   - Additional notes

3. **Availability Checking**
   - Real-time availability checker
   - Shows conflicting bookings
   - Prevents booking if room unavailable
   - Visual feedback (green/red)

4. **Booking History**
   - Lists user's bookings
   - Status badges (Pending, Confirmed, Cancelled, Completed)
   - Sortable/filterable
   - Cancel action for pending/confirmed bookings
   - Shows next meeting info

**State Management**:
```javascript
const [formData, setFormData] = useState({
  roomId: '',
  title: '',
  description: '',
  startTime: '',
  endTime: '',
  purpose: 'Meeting',
  attendees: 1,
  notes: '',
  requirements: {
    projector: false,
    whiteboard: false,
    videoConference: false,
    wifi: false,
    parking: false
  }
});
```

**API Integration**:
- `GET /api/rooms` - Fetch available rooms
- `GET /api/bookings/my-bookings` - User's bookings
- `POST /api/bookings/check-availability` - Check availability
- `POST /api/bookings/create` - Create booking
- `PUT /api/bookings/:id` - Update booking
- `DELETE /api/bookings/:id` - Cancel booking

**Styling**:
- File: `frontend/src/components/BookingRequest.css`
- Responsive design (mobile-friendly)
- Dark mode support
- Smooth animations
- Accessibility features

---

## Backend Implementation

### Booking Model

**File**: `backend/models/booking.model.js`

**Schema**:
```javascript
{
  userId: ObjectId (required, ref: 'User'),
  roomId: ObjectId (required, ref: 'Room'),
  title: String (required, max 200),
  description: String (max 500),
  startTime: Date (required),
  endTime: Date (required),
  purpose: String (enum: Meeting, Conference, Training, etc.),
  attendees: Number (default: 1, min: 1),
  requirements: {
    projector: Boolean,
    whiteboard: Boolean,
    videoConference: Boolean,
    wifi: Boolean,
    parking: Boolean
  },
  status: String (enum: Pending, Confirmed, Cancelled, Completed, No-show),
  approvalBy: ObjectId (ref: 'User'),
  approvalDate: Date,
  cancellationReason: String,
  cancellationDate: Date,
  notes: String,
  createdAt: Date (auto),
  updatedAt: Date (auto)
}
```

**Validations**:
- endTime > startTime
- attendees ≤ room.capacity
- No overlapping bookings (pre-save hook)
- Required fields validation
- Date range checks

**Indexes**:
```javascript
// Performance optimization
db.bookings.createIndex({ userId: 1, createdAt: -1 })
db.bookings.createIndex({ 
  roomId: 1, 
  startTime: 1, 
  endTime: 1, 
  status: 1 
})
db.bookings.createIndex({ status: 1, approvalDate: -1 })
```

### Booking Routes

**File**: `backend/routes/bookings.routes.js`

**Endpoints**:

#### 1. Create Booking
- **Method**: POST
- **Path**: `/api/bookings/create`
- **Auth**: Required (any user)
- **Body**: Booking details
- **Response**: Created booking with ID
- **Validations**: Conflict check, capacity validation

```bash
curl -X POST http://localhost:5000/api/bookings/create \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "roomId": "...",
    "title": "Q4 Planning",
    "startTime": "2024-01-15T10:00:00",
    "endTime": "2024-01-15T11:00:00",
    "attendees": 5,
    "purpose": "Meeting"
  }'
```

#### 2. Get User's Bookings
- **Method**: GET
- **Path**: `/api/bookings/my-bookings`
- **Auth**: Required (user)
- **Query**: Pagination, filters
- **Response**: Array of user's bookings with room details

```bash
curl http://localhost:5000/api/bookings/my-bookings \
  -H "Authorization: Bearer TOKEN"
```

#### 3. Get All Bookings (Admin)
- **Method**: GET
- **Path**: `/api/bookings`
- **Auth**: Required (admin only)
- **Query**: Pagination, filters, sorting
- **Response**: All bookings with details

#### 4. Get Specific Booking
- **Method**: GET
- **Path**: `/api/bookings/:bookingId`
- **Auth**: Required
- **Response**: Booking details
- **Authorization**: Own booking or admin

#### 5. Check Availability
- **Method**: POST
- **Path**: `/api/bookings/check-availability`
- **Auth**: Required
- **Body**: roomId, startTime, endTime
- **Response**: Available (true/false), conflicting bookings

```bash
curl -X POST http://localhost:5000/api/bookings/check-availability \
  -H "Authorization: Bearer TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "roomId": "...",
    "startTime": "2024-01-15T10:00:00",
    "endTime": "2024-01-15T11:00:00"
  }'
```

#### 6. Update Booking
- **Method**: PUT
- **Path**: `/api/bookings/:bookingId`
- **Auth**: Required
- **Body**: Updated fields
- **Response**: Updated booking
- **Constraints**: Only pending bookings

#### 7. Delete/Cancel Booking
- **Method**: DELETE
- **Path**: `/api/bookings/:bookingId`
- **Auth**: Required
- **Body**: Optional cancellation reason
- **Response**: Cancelled booking
- **Result**: Status changed to Cancelled

#### 8. Approve Booking (Admin)
- **Method**: POST
- **Path**: `/api/bookings/:bookingId/approve`
- **Auth**: Required (admin only)
- **Body**: Optional notes
- **Response**: Approved booking
- **Result**: Status changed to Confirmed

#### 9. Reject Booking (Admin)
- **Method**: POST
- **Path**: `/api/bookings/:bookingId/reject`
- **Auth**: Required (admin only)
- **Body**: Rejection reason
- **Response**: Rejected booking
- **Result**: Status changed to Cancelled

#### 10. Mark Completed (Admin)
- **Method**: POST
- **Path**: `/api/bookings/:bookingId/complete`
- **Auth**: Required (admin only)
- **Body**: Optional completion notes
- **Response**: Completed booking
- **Result**: Status changed to Completed

#### 11. Booking Statistics (Admin)
- **Method**: GET
- **Path**: `/api/bookings/admin/statistics`
- **Auth**: Required (admin only)
- **Response**: Aggregated stats

**Response Example**:
```json
{
  "totalBookings": 150,
  "pendingBookings": 25,
  "confirmedBookings": 100,
  "cancelledBookings": 20,
  "completedBookings": 5,
  "utilizationRate": 75.5,
  "avgAttendeesPerBooking": 4.2,
  "topRooms": [
    { "roomId": "...", "count": 45 }
  ],
  "topPurposes": [
    { "purpose": "Meeting", "count": 120 }
  ]
}
```

---

## API Response Format

### Success Response
```json
{
  "success": true,
  "data": {
    "booking": { ... }
  },
  "message": "Booking created successfully"
}
```

### Error Response
```json
{
  "success": false,
  "error": {
    "code": "CONFLICT",
    "message": "Room not available for selected time",
    "details": {
      "conflicts": [ ... ]
    }
  }
}
```

### HTTP Status Codes
- 200: OK (successful GET, PUT)
- 201: Created (successful POST)
- 204: No Content (successful DELETE)
- 400: Bad Request (validation error)
- 401: Unauthorized (auth required)
- 403: Forbidden (insufficient permissions)
- 404: Not Found (resource not found)
- 409: Conflict (booking conflict, room unavailable)
- 500: Internal Server Error

---

## Usage Example

### Complete Booking Flow

1. **User browses available rooms**
   ```javascript
   GET /api/rooms
   ```

2. **User checks room availability for desired time**
   ```javascript
   POST /api/bookings/check-availability
   {
     "roomId": "room123",
     "startTime": "2024-01-15T10:00:00",
     "endTime": "2024-01-15T11:00:00"
   }
   // Response: { available: true, conflicts: [] }
   ```

3. **User creates booking request**
   ```javascript
   POST /api/bookings/create
   {
     "roomId": "room123",
     "title": "Q4 Planning Meeting",
     "description": "Quarterly planning for Q4",
     "startTime": "2024-01-15T10:00:00",
     "endTime": "2024-01-15T11:00:00",
     "purpose": "Meeting",
     "attendees": 5,
     "requirements": {
       "projector": true,
       "whiteboard": true
     }
   }
   // Response: { success: true, data: { booking: { _id: "...", status: "Pending", ... } } }
   ```

4. **Admin reviews and approves**
   ```javascript
   POST /api/bookings/booking123/approve
   {
     "notes": "Approved by John"
   }
   // Response: { success: true, data: { booking: { ...status: "Confirmed" } } }
   ```

5. **User views their bookings**
   ```javascript
   GET /api/bookings/my-bookings
   // Response: { success: true, data: { bookings: [...] } }
   ```

6. **After meeting, admin marks complete**
   ```javascript
   POST /api/bookings/booking123/complete
   // Response: { success: true, data: { booking: { ...status: "Completed" } } }
   ```

---

## Testing

### Unit Tests
- Booking model validation
- Conflict detection logic
- Date comparison functions

### Integration Tests
- Booking creation with availability check
- RBAC enforcement
- Approval workflow

### E2E Tests
- Complete booking flow
- Error scenarios
- Edge cases

**Test Files**:
- `backend/__tests__/rooms.test.js` - Existing room tests
- Add: `backend/__tests__/bookings.test.js` - Booking tests
- Add: `frontend/src/components/__tests__/BookingRequest.test.js` - Component tests

---

## Database Queries Performance

### Query 1: Find available time slots
```javascript
// Find bookings that conflict with requested time
db.bookings.find({
  roomId: ObjectId("..."),
  status: { $in: ["Pending", "Confirmed"] },
  $or: [
    { startTime: { $lt: new Date("2024-01-15T11:00") }, endTime: { $gt: new Date("2024-01-15T10:00") } }
  ]
})
// Index: { roomId: 1, startTime: 1, endTime: 1, status: 1 }
// Expected: <100ms
```

### Query 2: User's booking history
```javascript
// Find all bookings for a user
db.bookings.find({ userId: ObjectId("...") })
  .sort({ createdAt: -1 })
  .limit(20)
// Index: { userId: 1, createdAt: -1 }
// Expected: <50ms
```

### Query 3: Admin statistics
```javascript
// Aggregate booking statistics
db.bookings.aggregate([
  { $match: { createdAt: { $gte: new Date("2024-01-01") } } },
  { $group: { _id: "$status", count: { $sum: 1 } } }
])
// Index: { status: 1, createdAt: -1 }
// Expected: <200ms
```

---

## Error Handling

### Common Errors

| Error | Code | HTTP | Solution |
|-------|------|------|----------|
| Room not available | CONFLICT | 409 | Choose different time or room |
| Attendees exceed capacity | VALIDATION | 400 | Reduce attendees or select larger room |
| Invalid time range | VALIDATION | 400 | End time must be after start time |
| Unauthorized | AUTH | 401 | Login and provide token |
| Insufficient permissions | FORBIDDEN | 403 | Ask admin or use allowed operations |
| Room not found | NOT_FOUND | 404 | Verify room ID exists |

---

## Future Enhancements

1. **Recurring Bookings**: Support weekly/monthly recurring bookings
2. **Waitlist**: Allow booking waitlist for unavailable slots
3. **Room Swaps**: Allow users to swap rooms if conflicts occur
4. **Notifications**: Email/SMS notifications for booking status
5. **Booking Analytics**: Dashboard with booking trends
6. **Calendar Integration**: Google Calendar, Outlook sync
7. **Mobile App**: Native mobile booking app
8. **AI Scheduling**: Smart scheduling assistant

---

**Feature Status**: ✅ Complete
**Last Updated**: 2024
**Maintenance**: Active
