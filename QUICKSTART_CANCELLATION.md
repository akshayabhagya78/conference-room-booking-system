# 📚 Quick Start Guide - Cancellation & Rescheduling

## 🚀 Get Started in 3 Minutes

### 1. Login to the System
```
URL: http://localhost:3000
Username: Your registered email
Password: Your password
```

### 2. Navigate to Bookings
Click **"📅 My Bookings"** in the navigation bar

### 3. Manage Your Bookings

#### ❌ Cancel a Booking
1. Find your booking in the list
2. Click **"Cancel"** button
3. Enter cancellation reason
4. Confirm
5. ✅ Booking cancelled instantly

#### 🔄 Reschedule a Booking
1. Find your booking in the list
2. Click **"Reschedule"** button
3. Enter new start date (YYYY-MM-DD)
4. Enter new start time (HH:MM)
5. Enter new end date (YYYY-MM-DD)
6. Enter new end time (HH:MM)
7. Enter rescheduling reason (optional)
8. Confirm
9. ✅ New booking created, old booking cancelled automatically

## 💡 Quick Tips

### Cancellation
- ✅ Can cancel confirmed bookings
- ✅ Must provide a reason
- ✅ Cancellation is immediate
- ❌ Cannot cancel already cancelled bookings
- ❌ Cannot cancel completed bookings
- ⚠️ Only owner or admin can cancel

### Rescheduling
- ✅ Can reschedule confirmed bookings
- ✅ System checks availability automatically
- ✅ Creates new booking and cancels old one
- ✅ Maintains history with linked bookings
- ❌ Cannot reschedule to past dates
- ❌ Cannot reschedule to conflicting time slots
- ❌ Cannot reschedule already cancelled bookings
- ⚠️ Only owner or admin can reschedule

## 🎯 Common Use Cases

### Use Case 1: Meeting Postponed
**Scenario**: Your meeting scheduled for tomorrow needs to be cancelled

**Steps**:
1. Go to "My Bookings"
2. Find the booking
3. Click "Cancel"
4. Enter: "Meeting postponed indefinitely"
5. Confirm

**Result**: Booking status changes to "cancelled", room is now available for others

---

### Use Case 2: Time Conflict
**Scenario**: You need to move your 2 PM meeting to 4 PM the same day

**Steps**:
1. Go to "My Bookings"
2. Find the 2 PM booking
3. Click "Reschedule"
4. New start date: same date
5. New start time: 16:00
6. New end date: same date
7. New end time: 17:00
8. Reason: "Time conflict"
9. Confirm

**Result**: New booking created for 4-5 PM, old 2 PM booking cancelled automatically

---

### Use Case 3: Room Not Available
**Scenario**: Trying to reschedule but room is already booked

**Steps**:
1. Click "Reschedule"
2. Enter new date/time
3. System checks availability
4. **Error**: "Room is already booked for this time slot"
5. Choose different time or use "Quick Book" to find alternative

**Result**: Rescheduling prevented, existing booking remains unchanged

## ⚡ Advanced Features

### Quick Booking (Find Alternative Room)
If your preferred room isn't available:
1. Click **"⚡ Quick Book"** button
2. Enter requirements (dates, attendees, amenities)
3. System finds ALL available rooms
4. Rooms ranked by best match
5. See pricing and availability
6. Book in one click

### Create Your Own Room
Want a specific room configuration?
1. Click **"➕ Add New Room"** button
2. Fill in details:
   - Name
   - Capacity
   - Location
   - Price per hour
   - Amenities (multi-select)
   - Description
   - Image URL (optional)
3. Submit
4. ✅ Room instantly available for booking

### Check Availability Before Booking
Before creating a booking:
1. Select room
2. Select dates/times
3. Click "Check Availability"
4. System shows:
   - ✅ "Room is available!"
   - OR ❌ "Room already booked by [Name]"

## 🔧 API Usage (For Developers)

### Cancel Booking via API
```bash
curl -X PATCH http://localhost:5000/api/bookings/{bookingId}/cancel \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"reason": "Meeting postponed"}'
```

### Reschedule Booking via API
```bash
curl -X POST http://localhost:5000/api/bookings/{bookingId}/reschedule \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "startTime": "2025-11-20T14:00:00Z",
    "endTime": "2025-11-20T16:00:00Z",
    "reason": "Time conflict"
  }'
```

### Check Availability via API
```bash
curl -X POST http://localhost:5000/api/rooms/check-availability \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "roomId": "ROOM_ID",
    "startTime": "2025-11-20T10:00:00Z",
    "endTime": "2025-11-20T12:00:00Z"
  }'
```

## ❓ Troubleshooting

### Problem: "Booking not found"
**Solution**: Check booking ID, refresh page, ensure booking exists

### Problem: "You do not have permission"
**Solution**: You can only cancel/reschedule YOUR OWN bookings (unless you're admin)

### Problem: "Cannot cancel already cancelled booking"
**Solution**: Booking is already cancelled, cannot cancel twice

### Problem: "Room is already booked for this time slot"
**Solution**: Choose different time or use Quick Book to find alternative room

### Problem: "Cannot reschedule to past time"
**Solution**: Ensure new date/time is in the future

### Problem: "End time must be after start time"
**Solution**: Check your date/time inputs, end must come after start

## 📊 Booking Status Guide

| Status | Meaning | Can Cancel? | Can Reschedule? |
|--------|---------|-------------|-----------------|
| **pending** | Awaiting confirmation | ✅ Yes | ✅ Yes |
| **confirmed** | Active booking | ✅ Yes | ✅ Yes |
| **cancelled** | Cancelled by user/admin | ❌ No | ❌ No |
| **completed** | Past booking (ended) | ❌ No | ❌ No |

## 🎓 Best Practices

1. **Cancel Early**: Cancel bookings you don't need so others can use the room
2. **Provide Reasons**: Help admins understand cancellation patterns
3. **Check Availability**: Always check before rescheduling to avoid errors
4. **Use Quick Book**: When rescheduling, consider using Quick Book for better options
5. **Create Rooms**: If you need specific configurations, create custom rooms

## 📱 Mobile-Friendly

All features work on mobile browsers:
- ✅ Responsive design
- ✅ Touch-friendly buttons
- ✅ Mobile-optimized forms
- ✅ Works on iOS and Android

## 🔐 Security Notes

- ✅ All operations require authentication (JWT token)
- ✅ You can only manage YOUR bookings
- ✅ Admins can manage ALL bookings
- ✅ All actions are logged with timestamps
- ✅ Secure password requirements enforced

## 📞 Support

For issues or questions:
1. Check `CANCELLATION_RESCHEDULING_COMPLETE.md` for detailed documentation
2. Check `API_DOCUMENTATION.md` for API reference
3. Check `USER_BOOKING_GUIDE.md` for comprehensive user guide
4. Contact system administrator

---

**Quick Links**:
- [Complete Documentation](./CANCELLATION_RESCHEDULING_COMPLETE.md)
- [API Reference](./API_DOCUMENTATION.md)
- [User Guide](./USER_BOOKING_GUIDE.md)
- [Completion Report](./FEATURE_COMPLETION_REPORT.md)

**Last Updated**: 2025-01-14  
**Version**: 1.0.0  
**Status**: ✅ Production Ready
