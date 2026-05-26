# 📊 Room Utilization Reports Feature

## Overview
The Room Utilization Reports feature provides comprehensive analytics and insights for administrators to track room usage, bookings, and revenue metrics.

## Features

### 1. **Daily Room Utilization Reports**
- **Room-wise breakdown** of bookings and utilization
- **Utilization rate calculation** (percentage of time rooms are booked)
- **Status breakdown** (confirmed, pending, cancelled, completed)
- **Detailed booking information** including user details, purpose, timing
- **Revenue tracking** per room and total

### 2. **Weekly Analytics**
- **7-day booking trends**
- **Day-by-day breakdown** of bookings and revenue
- **Period comparison** (start and end dates)
- **Total bookings and revenue** for the week

### 3. **Monthly Statistics**
- **Current month overview**
- **Room-wise performance rankings**
- **Total bookings and revenue** for the month
- **Capacity and utilization** metrics

### 4. **CSV Export**
- **Download daily reports** in CSV format
- **Include all booking details**: room, user, timing, status, price
- **Easy integration** with Excel or data analysis tools

## Access Control

🔒 **Admin Only Feature**
- Only users with `role: 'admin'` can access reports
- Authentication required via JWT token
- Automatic redirect for unauthorized access
- All report endpoints protected by `adminOnly` middleware

## API Endpoints

### Backend Routes (`/api/reports`)

#### 1. **GET** `/daily-utilization`
```
Query Parameters:
- date (optional): YYYY-MM-DD format (default: today)

Response:
{
  status: 'success',
  data: {
    reportDate: '2025-11-16',
    summary: {
      totalRooms: 10,
      totalBookings: 25,
      averageUtilization: '45.50%',
      totalRevenue: '12500.00',
      mostBookedRoom: 'Conference Room A',
      leastBookedRoom: 'Meeting Room 3'
    },
    rooms: [
      {
        roomId: '...',
        roomName: 'Conference Room A',
        capacity: 20,
        location: 'Building 1',
        totalBookings: 8,
        totalHours: '16.00',
        utilizationRate: '66.67',
        statusBreakdown: {
          confirmed: 6,
          pending: 1,
          cancelled: 1,
          completed: 0,
          'no-show': 0
        },
        bookings: [...]
      }
    ]
  }
}
```

####2. **GET** `/weekly-utilization`
```
Response:
{
  status: 'success',
  data: {
    period: {
      start: '2025-11-10',
      end: '2025-11-16'
    },
    totalBookings: 150,
    totalRevenue: '75000.00',
    dailyBreakdown: [
      {
        date: '2025-11-10',
        bookings: 20,
        revenue: 10000
      },
      ...
    ]
  }
}
```

#### 3. **GET** `/monthly-utilization`
```
Response:
{
  status: 'success',
  data: {
    month: 'November 2025',
    summary: {
      totalBookings: 500,
      totalRevenue: '250000.00',
      totalRooms: 10
    },
    roomStatistics: [
      {
        roomName: 'Conference Room A',
        capacity: 20,
        totalBookings: 80,
        totalRevenue: '40000.00'
      },
      ...
    ]
  }
}
```

#### 4. **GET** `/export/daily-csv`
```
Query Parameters:
- date (optional): YYYY-MM-DD format (default: today)

Response: CSV file download
Headers: Content-Type: text/csv
Filename: room-utilization-YYYY-MM-DD.csv
```

## Frontend Implementation

### Route: `/reports`
- **Protected Route**: Admin authentication required
- **Component**: `Reports.js`
- **Styling**: `Reports.css`

### UI Components

#### 1. **Report Type Selector**
- Dropdown to select: Daily, Weekly, Monthly
- Date picker for daily reports
- Generate button to fetch data

#### 2. **Summary Cards**
- Total Rooms
- Total Bookings
- Average Utilization (with color coding)
- Total Revenue

#### 3. **Key Insights**
- Most booked room
- Least booked room

#### 4. **Room-wise Details Cards**
- Room name, capacity, location
- Utilization badge (color-coded: >70% green, >40% orange, else red)
- Booking count and hours
- Status breakdown
- Detailed booking list with user info

#### 5. **Download CSV Button**
- Export daily report to CSV
- Automatic file download

### Dashboard Integration

Admins see a new card in the dashboard:
```jsx
<div className="dashboard-card admin-card">
  <h3>📊 Utilization Reports</h3>
  <p>View daily, weekly, and monthly analytics</p>
  <button onClick={() => navigate('/reports')}>
    View Reports →
  </button>
</div>
```

## Utilization Calculation

```javascript
// Workday: 12 hours (9 AM - 9 PM) = 720 minutes
const workdayMinutes = 12 * 60;

// Calculate booking duration
const durationMinutes = (endTime - startTime) / (1000 * 60);

// Utilization rate
const utilizationRate = (totalBookingMinutes / workdayMinutes) * 100;
```

## Testing

### Backend Tests (`reports.test.js`)

**Test Coverage:**
- ✅ Admin can access daily utilization reports
- ✅ Reports return correct date filtering
- ✅ Non-admin users denied access (403)
- ✅ Unauthenticated users denied access (401)
- ✅ Weekly utilization reports work correctly
- ✅ Monthly utilization reports work correctly
- ✅ CSV export functionality
- ✅ Report data structure validation

**Run Tests:**
```bash
cd backend
npm test -- reports.test.js
```

### CI/CD Integration

The reports feature is included in the CI/CD pipeline:
```yaml
- name: 📊 Test Reports & Analytics
  run: npm test -- reports.test.js --testTimeout=15000
```

## Security

### Authentication
- JWT token required in Authorization header
- Token validation on every request
- Automatic session expiry handling

### Authorization
- `adminOnly` middleware checks user role
- Returns 403 Forbidden for non-admin users
- RBAC (Role-Based Access Control) enforced

### Data Access
- Admins can view all bookings across all users
- Data aggregation happens server-side
- No sensitive user data exposed (passwords filtered)

## Performance Optimizations

1. **Database Queries**
   - Efficient date range queries with indexes
   - Population of related data (rooms, users)
   - Aggregation pipelines for statistics

2. **Caching**
   - Frontend caches report data during session
   - Re-fetch only on date/type change

3. **CSV Generation**
   - Stream-based CSV generation for large datasets
   - Memory-efficient processing

## Usage Example

### 1. Login as Admin
```javascript
POST /api/auth/login
{
  "email": "admin@example.com",
  "password": "Admin@123"
}
```

### 2. Navigate to Reports
- Click "📊 Utilization Reports" card in dashboard
- Or navigate to `/reports`

### 3. Generate Report
- Select report type (Daily/Weekly/Monthly)
- For daily: Select date
- Click "Generate Report"

### 4. View Analytics
- See summary cards with key metrics
- Review room-wise details
- Check booking information

### 5. Export Data
- Click "Download CSV" button
- CSV file downloads automatically

## Color Coding

**Utilization Rate:**
- 🟢 **Green (>70%)**: High utilization, room is well-used
- 🟠 **Orange (40-70%)**: Medium utilization, room usage is moderate
- 🔴 **Red (<40%)**: Low utilization, room is underutilized

**Status Badges:**
- 🟢 **Confirmed**: Green background
- 🟡 **Pending**: Yellow background
- 🔴 **Cancelled**: Red background
- 🔵 **Completed**: Blue background

## Future Enhancements

- [ ] Real-time dashboard with auto-refresh
- [ ] Custom date range selection
- [ ] Graphical charts and visualizations
- [ ] Comparison reports (month-over-month, year-over-year)
- [ ] Room utilization predictions using ML
- [ ] Email report scheduling
- [ ] PDF export functionality
- [ ] Mobile-responsive dashboard
- [ ] Export to Excel with formatting

## File Structure

```
backend/
├── routes/
│   └── reports.routes.js          # Reports API endpoints
├── __tests__/
│   └── reports.test.js            # Comprehensive tests
└── server.js                      # Route registration

frontend/
├── src/
│   ├── components/
│   │   ├── Reports.js             # Main reports component
│   │   ├── Reports.css            # Styling
│   │   ├── Dashboard.js           # Updated with Reports card
│   │   └── App.js                 # Route configuration
```

## Dependencies

**Backend:**
- `express` - Web framework
- `mongoose` - MongoDB ODM
- `jsonwebtoken` - JWT authentication
- Existing auth middleware

**Frontend:**
- `react` - UI library
- `react-router-dom` - Routing
- `axios` - HTTP client
- `Chart.js` (optional for future visualizations)

## Troubleshooting

### Issue: "Access Denied: Admin privileges required"
**Solution**: Ensure user role is `admin` in database

### Issue: "Failed to fetch report"
**Solution**: Check backend server is running on port 5000

### Issue: "No data in report"
**Solution**: Ensure bookings exist for the selected date

### Issue: CSV download not working
**Solution**: Check browser popup blocker settings

## Support

For issues or feature requests:
- GitHub Issues: [Repository URL]
- Email: support@confo-champs.com
- Documentation: [Wiki URL]

---

✨ **Built with** ❤️ **for efficient room management and data-driven decision making**
