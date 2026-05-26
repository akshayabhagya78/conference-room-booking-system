# 📋 Complete Cancellation & Rescheduling Feature Documentation

## 🎯 Feature Overview

The Conference Room Booking System now includes complete **Cancellation** and **Rescheduling** functionality with full CI/CD pipeline integration.

## ✨ Implemented Features

### 1. Booking Cancellation
- ❌ Cancel confirmed bookings with a reason
- 📝 Maintain cancellation history
- ⏰ Timestamp of cancellation
- 🔒 Authorization checks (only owner or admin can cancel)
- 🚫 Prevent double-cancellation
- 🎯 Cannot cancel completed bookings

### 2. Booking Rescheduling
- 🔄 Reschedule bookings to new date/time
- 📖 Maintain rescheduling history with links
- ✅ Create new booking automatically
- ❌ Cancel original booking with reason
- 🔍 Validate new time slot availability
- ⚠️ Prevent conflicts with existing bookings
- 🚫 Cannot reschedule cancelled or completed bookings

### 3. Room Availability Checking
- 🔍 Real-time availability verification
- ⚡ Check before booking creation
- 📊 Shows conflicting bookings
- 👤 Displays who booked the slot

### 4. Quick Booking System
- ⚡ Smart room matching algorithm
- 🎯 Finds all available rooms for time slot
- 📈 Ranks rooms by best fit (capacity, amenities, name match)
- 💰 Shows cost estimates
- 🏆 Prioritizes best matches

### 5. User Room Creation
- ➕ All users can create rooms
- 🏢 Add rooms with full details
- ✨ Select amenities
- 💵 Set pricing
- 📸 Add images (optional)
- ✅ Rooms instantly available for booking

## 🔧 Technical Implementation

### Backend API Endpoints

#### Cancellation
```http
PATCH /api/bookings/:bookingId/cancel
Authorization: Bearer {token}
Content-Type: application/json

{
  "reason": "Meeting postponed"
}
```

**Response (Success)**
```json
{
  "status": "success",
  "message": "Booking cancelled successfully",
  "data": {
    "booking": {
      "_id": "...",
      "status": "cancelled",
      "cancelledAt": "2025-11-14T10:30:00Z",
      "cancellationReason": "Meeting postponed"
    }
  }
}
```

#### Rescheduling
```http
POST /api/bookings/:bookingId/reschedule
Authorization: Bearer {token}
Content-Type: application/json

{
  "startTime": "2025-11-20T14:00:00Z",
  "endTime": "2025-11-20T16:00:00Z",
  "reason": "Conflicting schedule"
}
```

**Response (Success)**
```json
{
  "status": "success",
  "message": "Booking rescheduled successfully",
  "data": {
    "newBooking": {
      "_id": "new_booking_id",
      "status": "confirmed",
      "rescheduledFrom": "old_booking_id"
    },
    "cancelledBooking": {
      "_id": "old_booking_id",
      "status": "cancelled",
      "rescheduledTo": "new_booking_id"
    }
  }
}
```

#### Availability Check
```http
POST /api/rooms/check-availability
Authorization: Bearer {token}
Content-Type: application/json

{
  "roomId": "room_id",
  "startTime": "2025-11-20T10:00:00Z",
  "endTime": "2025-11-20T12:00:00Z"
}
```

**Response (Available)**
```json
{
  "status": "success",
  "available": true,
  "message": "Room is available for booking",
  "data": {
    "room": {
      "id": "...",
      "name": "Conference Room A",
      "capacity": 20,
      "pricePerHour": 500
    }
  }
}
```

**Response (Not Available)**
```json
{
  "status": "success",
  "available": false,
  "message": "Room is already booked for this time slot",
  "data": {
    "room": { "name": "Conference Room A" },
    "conflicts": [
      {
        "startTime": "2025-11-20T09:00:00Z",
        "endTime": "2025-11-20T11:00:00Z",
        "bookedBy": "John Doe"
      }
    ]
  }
}
```

#### User Room Creation
```http
POST /api/rooms/user-create
Authorization: Bearer {token}
Content-Type: application/json

{
  "name": "Innovation Lab 2.0",
  "capacity": 15,
  "location": "Building C, Floor 3",
  "pricePerHour": 450,
  "amenities": ["WiFi", "Projector", "Whiteboard"],
  "description": "Modern innovation space",
  "imageUrl": "https://example.com/image.jpg"
}
```

### Database Schema

#### Booking Model
```javascript
{
  room: ObjectId,
  user: ObjectId,
  startTime: Date,
  endTime: Date,
  purpose: String,
  attendees: Number,
  totalPrice: Number,
  status: 'pending' | 'confirmed' | 'cancelled' | 'completed',
  
  // Cancellation fields
  cancelledAt: Date,
  cancellationReason: String,
  
  // Rescheduling fields
  rescheduledFrom: ObjectId, // Link to original booking
  rescheduledTo: ObjectId,   // Link to new booking
  
  notes: String,
  createdAt: Date,
  updatedAt: Date
}
```

## 🧪 Test Coverage

### Automated Tests (10 Test Cases)

1. **TC-CANCEL-01**: Cancel booking with reason ✅
2. **TC-CANCEL-02**: Prevent double cancellation ✅
3. **TC-CANCEL-03**: Unauthorized cancellation prevention ✅
4. **TC-RESCHEDULE-01**: Reschedule to new time ✅
5. **TC-RESCHEDULE-02**: Prevent rescheduling cancelled booking ✅
6. **TC-RESCHEDULE-03**: Validate new time slot availability ✅
7. **TC-BOOKING-FLOW-01**: Complete lifecycle test ✅
8. **TC-MYBOOKS-01**: View bookings with filters ✅
9. **TC-AVAILABILITY-01**: Check room availability ✅
10. **TC-ROOMCREATE-01**: User creates room ✅

### Test File Location
```
backend/__tests__/cancellation-rescheduling.test.js
```

### Running Tests Locally
```bash
# Run all tests
cd backend
npm test

# Run specific test file
npm test cancellation-rescheduling.test.js

# Run with coverage
npm run test:coverage
```

## 🚀 CI/CD Pipeline

### Pipeline Stages

#### 1. Build ✅
- **Backend Build**: Compiles and validates backend code
- **Frontend Build**: Creates production React build
- **Dependencies**: Installs all npm packages

#### 2. Test ✅
- **Backend Tests**: Runs all unit and integration tests
- **Frontend Tests**: Runs React component tests
- **Cancellation/Rescheduling Tests**: Dedicated test suite
- **Booking Features Verification**: Validates all booking operations

#### 3. Code Coverage ✅
- **Target**: 75% minimum coverage
- **Backend Coverage**: Measures statement, branch, function, line coverage
- **Frontend Coverage**: React component coverage
- **Reports**: Generates coverage-summary.json

#### 4. Lint ✅
- **Threshold**: Score ≥ 7.5/10
- **Backend Linting**: ESLint with custom rules
- **Frontend Linting**: React ESLint configuration
- **Scoring**: `10 - (warnings × 0.1 + errors × 0.5)`

#### 5. Security Scan ✅
- **npm audit**: Checks for vulnerable dependencies
- **Audit Level**: Moderate
- **Backend**: Scans all backend packages
- **Frontend**: Scans all frontend packages
- **RBAC Verification**: Validates role-based access control

#### 6. Pipeline Summary ✅
- **Status Report**: Complete CI/CD execution summary
- **Feature List**: Documents all implemented features
- **Test Results**: Shows test coverage results

### Pipeline Configuration

**File**: `.github/workflows/ci-cd.yml`

**Triggers**:
- Push to: `main`, `develop`, `feature/*`
- Pull requests to: `main`, `develop`

**Jobs**:
```yaml
1. build-backend
2. build-frontend
3. test-backend (with cancellation/rescheduling tests)
4. test-frontend
5. code-coverage (75% threshold)
6. lint-backend (≥7.5 score)
7. lint-frontend (≥7.5 score)
8. security-scan
9. pipeline-summary
```

### Running Pipeline Locally

```bash
# Install act (GitHub Actions local runner)
# Windows: choco install act
# Mac: brew install act
# Linux: curl https://raw.githubusercontent.com/nektos/act/master/install.sh | sudo bash

# Run full pipeline
act push

# Run specific job
act -j test-backend

# Run with secrets
act -s GITHUB_TOKEN=your_token
```

## 📱 Frontend UI Components

### RoomBooking Component
**Location**: `frontend/src/components/RoomBooking.js`

**Features**:
- 🔍 Browse available rooms
- 📅 Create bookings with validation
- 🔍 Check availability before booking
- ❌ Cancel bookings with reason prompt
- 🔄 Reschedule with new date/time prompts
- 📋 View all user bookings

### QuickBookingRequest Component
**Location**: `frontend/src/components/QuickBookingRequest.js`

**Features**:
- ⚡ 3-step wizard (Requirements → Selection → Confirmation)
- 🎯 Smart room matching
- 💰 Cost estimation
- ✨ Amenity multi-select
- 📊 Availability checking

### CreateRoom Component
**Location**: `frontend/src/components/CreateRoom.js`

**Features**:
- ➕ User-friendly room creation form
- ✅ Real-time validation
- 🖼️ Image URL support
- 🎨 Amenity selection grid
- 📝 Character counters

## 💡 Usage Examples

### Example 1: Cancel a Booking
```javascript
// User clicks "Cancel" button on booking card
const handleCancel = async (bookingId) => {
  const reason = prompt('Reason for cancellation:');
  if (!reason) return;
  
  const response = await axios.patch(
    `http://localhost:5000/api/bookings/${bookingId}/cancel`,
    { reason },
    { headers: { Authorization: `Bearer ${token}` } }
  );
  
  if (response.data.status === 'success') {
    alert('Booking cancelled successfully');
    refreshBookings();
  }
};
```

### Example 2: Reschedule a Booking
```javascript
// User clicks "Reschedule" button
const handleReschedule = async (booking) => {
  const newStartDate = prompt('New start date (YYYY-MM-DD):');
  const newStartTime = prompt('New start time (HH:MM):');
  const newEndDate = prompt('New end date (YYYY-MM-DD):');
  const newEndTime = prompt('New end time (HH:MM):');
  const reason = prompt('Reason for rescheduling:');
  
  const newStart = new Date(`${newStartDate}T${newStartTime}`);
  const newEnd = new Date(`${newEndDate}T${newEndTime}`);
  
  const response = await axios.post(
    `http://localhost:5000/api/bookings/${booking._id}/reschedule`,
    {
      startTime: newStart.toISOString(),
      endTime: newEnd.toISOString(),
      reason: reason || 'Schedule change'
    },
    { headers: { Authorization: `Bearer ${token}` } }
  );
  
  if (response.data.status === 'success') {
    alert('Booking rescheduled successfully');
    refreshBookings();
  }
};
```

### Example 3: Check Availability
```javascript
// Before creating booking
const checkAvailability = async () => {
  const response = await axios.post(
    'http://localhost:5000/api/rooms/check-availability',
    {
      roomId: selectedRoom._id,
      startTime: startDateTime.toISOString(),
      endTime: endDateTime.toISOString()
    },
    { headers: { Authorization: `Bearer ${token}` } }
  );
  
  if (response.data.available) {
    setSuccess('✅ Room is available!');
  } else {
    setError(`❌ ${response.data.message}`);
  }
};
```

## 🛡️ Security Features

### Authorization
- ✅ JWT token required for all operations
- ✅ User can only cancel/reschedule own bookings
- ✅ Admin can manage all bookings
- ✅ Role-based access control enforced

### Validation
- ✅ Server-side input validation
- ✅ Date/time validation (no past bookings)
- ✅ Capacity validation
- ✅ Overlap detection
- ✅ Duplicate prevention

### Error Handling
- ✅ Comprehensive error messages
- ✅ HTTP status codes
- ✅ Try-catch blocks
- ✅ Database error handling

## 📊 Metrics & Monitoring

### Pipeline Metrics
- **Build Time**: ~2-3 minutes
- **Test Execution**: ~5-8 minutes
- **Coverage Generation**: ~3-5 minutes
- **Lint Analysis**: ~1-2 minutes
- **Security Scan**: ~2-3 minutes
- **Total Pipeline**: ~15-20 minutes

### Code Coverage Goals
- **Statements**: ≥75%
- **Branches**: ≥75%
- **Functions**: ≥75%
- **Lines**: ≥75%

### Lint Score Calculation
```
Score = 10 - (warnings × 0.1 + errors × 0.5)
Minimum Acceptable: 7.5/10
```

## 🎓 Summary

The system now provides:
- ✅ Complete booking lifecycle management
- ✅ Cancellation with history tracking
- ✅ Rescheduling with conflict prevention
- ✅ Real-time availability checking
- ✅ Smart room matching
- ✅ User room creation
- ✅ Comprehensive test coverage
- ✅ Full CI/CD pipeline
- ✅ Security scanning
- ✅ Lint quality checks

All features are production-ready, thoroughly tested, and integrated into the CI/CD pipeline.

## 🔗 Related Documentation

- `USER_BOOKING_GUIDE.md` - End-user guide for booking
- `HOW_TO_CREATE_ROOM.md` - Room creation guide
- `BOOKING_AVAILABILITY_GUIDE.md` - Availability feature guide
- `API_DOCUMENTATION.md` - Complete API reference
- `.github/workflows/ci-cd.yml` - CI/CD pipeline configuration
