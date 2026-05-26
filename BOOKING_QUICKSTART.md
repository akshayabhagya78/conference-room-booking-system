# Quick Start: Room Booking Feature

## 🚀 Getting Started with Bookings

### 1. Access the Booking Feature

**Path**: `/bookings`

Login to your account and navigate to:
```
Dashboard → Bookings
or
Direct URL: http://localhost:3000/bookings
```

---

## 📅 Create a Booking (5 Steps)

### Step 1: Click "Create New Booking"
- Opens the booking form
- All required fields marked with *

### Step 2: Fill Form Details

| Field | Type | Example | Notes |
|-------|------|---------|-------|
| Room * | Dropdown | Conference Room A | Shows capacity |
| Title * | Text | Q4 Planning Meeting | Max 200 chars |
| Purpose | Dropdown | Meeting | Meeting, Conference, Training, etc. |
| Date/Time * | DateTime | 2024-01-15 10:00 | Required |
| End Time * | DateTime | 2024-01-15 11:00 | Must be after start |
| Attendees | Number | 5 | Auto-validates against room capacity |
| Description | TextArea | Q4 strategy discussion | Optional, max 500 chars |
| Requirements | Checkboxes | ☑ Projector, ☑ WiFi | Select as needed |

### Step 3: Check Availability
- Click **"🔍 Check Availability"** button
- System verifies:
  - ✅ Room is free during time slot
  - ✅ Attendees don't exceed capacity
  - ✅ No conflicts with existing bookings

**Result**:
- 🟢 Green: Available → Proceed to Step 4
- 🔴 Red: Not available → Choose different time/room

### Step 4: Review Booking
- Verify all details are correct
- Check availability status (must be green ✅)

### Step 5: Submit
- Click **"✅ Create Booking"**
- Status: **"Pending"** (awaiting admin approval)
- Get booking confirmation

---

## 📋 View Your Bookings

### In Dashboard

1. Go to **Bookings** page
2. Click **"📋 My Bookings"** tab
3. View all your bookings with:
   - Meeting title & location
   - Date & time
   - Status badge
   - Action buttons

### Booking Status

| Status | Meaning | Action |
|--------|---------|--------|
| 🟡 Pending | Awaiting admin approval | Can cancel or modify |
| 🟢 Confirmed | Admin approved | Can view or cancel |
| 🔴 Cancelled | Booking cancelled | View history |
| ✅ Completed | Meeting finished | View details |
| ⚫ No-show | Marked as no-show | Review |

---

## ✏️ Modify a Booking

1. Find booking in "My Bookings" tab
2. Only available for **Pending** bookings
3. Click edit button (if available)
4. Update details
5. Re-check availability
6. Save changes

---

## ❌ Cancel a Booking

1. Find booking in "My Bookings" tab
2. Status must be: Pending or Confirmed
3. Click **"✕ Cancel"** button
4. Confirm cancellation
5. Room slot becomes available

**Effect**: 
- Booking status → Cancelled
- Room time freed for others
- Space shows availability

---

## 🔍 Check Availability (Without Booking)

### Before Creating Booking

1. Go to Bookings page
2. Select room, start time, end time
3. Click **"Check Availability"**
4. See available/unavailable status
5. If conflicts exist, view times of conflicting bookings

### Find Alternative Times

**If room unavailable:**
1. Check availability for different times
2. See which rooms are free
3. Pick alternative time slot
4. Create booking for new time

---

## 📊 Admin Features

### View All Bookings (Admins Only)

1. Navigate to: `/bookings`
2. See all bookings system-wide
3. Filter by status, room, date
4. View user details for each booking

### Approve/Reject Bookings

1. View pending bookings
2. Click booking details
3. **Approve**: Marks as Confirmed
4. **Reject**: Cancels booking

### Mark Booking Complete

After meeting ends:
1. Click booking
2. Click "Mark Complete"
3. Status → Completed
4. Appears in history

---

## 🎯 Best Practices

### Before Booking
- ✅ Check room capacity vs attendee count
- ✅ Verify all required equipment is available
- ✅ Check availability for your desired time
- ✅ Plan buffer time before/after meetings

### Booking Details
- ✅ Use descriptive meeting title
- ✅ Include meeting purpose
- ✅ Specify exact attendee count
- ✅ Request equipment in advance

### After Booking
- ✅ Wait for admin confirmation
- ✅ Cancel if plans change
- ✅ Show up for confirmed bookings
- ✅ Provide feedback on room/facilities

---

## ⚠️ Common Issues

### Issue: "Room not available"
**Solution**:
1. Room already booked for that time
2. Try different time slot
3. Choose different room
4. Check admin for blackout dates

### Issue: "Attendees exceed capacity"
**Solution**:
1. Reduce number of attendees, or
2. Select larger room
3. Split into multiple bookings

### Issue: "Can't modify booking"
**Solution**:
1. Booking already approved (Confirmed)
2. Can only modify Pending bookings
3. Cancel and create new booking

### Issue: "Authorization error"
**Solution**:
1. Login required
2. Check token expired
3. Re-login to application
4. Try again

---

## 📞 Support

### Getting Help

1. **Error messages**: Read error clearly
2. **Check documentation**: See BOOKING_FEATURE_GUIDE.md
3. **Ask admin**: Contact your system admin
4. **Report issue**: Create GitHub issue

### Contact Admin

For:
- Room availability questions
- Equipment requirements
- Special requests
- Recurring bookings

---

## ⚡ Tips & Tricks

### Quickly Book Popular Rooms
1. Check availability first
2. Popular times: 10 AM, 2 PM, 3 PM
3. Book off-peak if flexible
4. Check week-ahead for better slots

### Avoid Conflicts
1. Build in 15-min buffer
2. Check running meetings nearby
3. Consider travel time
4. Verify end time ≠ next meeting start

### Efficient Requests
1. Know exactly who's attending
2. List equipment needed upfront
3. Check capacity before booking
4. Provide detailed description

### Follow Up
1. Review booking confirmation
2. Wait for approval notification
3. Share booking link with attendees
4. Update calendar with booking details

---

## 🔐 Privacy & Security

### Your Data
- Bookings visible to: You, Admins, Room managers
- Edit allowed: Only your bookings
- Delete allowed: Your own bookings only

### Security
- All data encrypted in transit
- Access controlled by roles
- Audit logs maintained
- Passwords secured

---

## 📱 Mobile Access

Access bookings from:
- Desktop browser ✅
- Tablet browser ✅
- Mobile browser ✅ (responsive design)
- Mobile app (planned)

---

## 🎓 Examples

### Example 1: Simple Meeting

```
Title: Weekly Standup
Room: Meeting Room 1
Date: Monday, 10:00 AM - 10:30 AM
Attendees: 6
Purpose: Meeting
Equipment: None needed
```

**Action**: 
1. Check availability ✅
2. Create booking
3. Wait for approval
4. Status: Confirmed

---

### Example 2: Technical Conference

```
Title: Product Launch Demo
Room: Conference Hall B
Date: Friday, 2:00 PM - 4:00 PM
Attendees: 50
Purpose: Presentation
Equipment: Projector, WiFi, Video Conference
Requirements: High-speed internet, backup power
```

**Action**:
1. Check availability ✅
2. Select requirements ✅
3. Create booking
4. Confirm with admin ✅
5. Setup equipment day-before ✅

---

### Example 3: One-on-One Interview

```
Title: Candidate Interview - John Doe
Room: Interview Room 3
Date: Tuesday, 11:00 AM - 12:00 PM
Attendees: 2
Purpose: Interview
Equipment: Quiet space only
```

**Action**:
1. Quick availability check ✅
2. Create booking
3. Automatic approval (if available)
4. Ready for interview ✅

---

## 📈 Usage Statistics

After creating bookings, admins can view:
- Total bookings created
- Booking status distribution
- Room utilization rates
- Peak booking times
- Popular rooms
- Average attendees

---

## 🔄 Integration with Calendar

**Coming Soon**:
- Google Calendar sync
- Outlook calendar integration
- iCal export
- Meeting reminder notifications

**Current**: Manual calendar entry recommended

---

## 📚 Learn More

For detailed information, see:
- `BOOKING_FEATURE_GUIDE.md` - Complete feature guide
- `API_DOCUMENTATION.md` - API endpoints
- `CICD_PIPELINE_GUIDE.md` - CI/CD setup

---

## ✅ Checklist Before First Booking

- [ ] Logged in successfully
- [ ] Navigated to /bookings
- [ ] Viewed available rooms
- [ ] Checked room details (capacity, equipment)
- [ ] Checked availability for desired time
- [ ] Created test booking
- [ ] Submitted booking request
- [ ] Received confirmation
- [ ] Status shows "Pending"

---

**Feature Status**: ✅ Live
**Last Updated**: 2024
**Support**: Active
