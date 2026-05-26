# 📈 Monthly Booking Statistics Feature

## Overview
The Monthly Booking Statistics feature provides a comprehensive visualization of booking trends, room utilization, user engagement, and revenue analytics for administrators. This feature offers deep insights into facility usage patterns and helps make data-driven decisions.

## ✨ Key Features

### 1. **Comprehensive Overview Dashboard**
- **Total Bookings**: Count of all bookings for the selected month
- **Total Revenue**: Aggregate revenue generated from all bookings
- **Active Rooms**: Number of rooms that received bookings
- **Average Daily Bookings**: Average number of bookings per day
- **Total Hours**: Total hours of room utilization
- **Total Attendees**: Sum of all meeting attendees

### 2. **Month-over-Month Comparison**
- **Trend Indicators**: Visual arrows showing increase/decrease
- **Percentage Changes**: Calculate growth or decline compared to previous month
- **Color-Coded Trends**: Green for positive growth, red for decline

### 3. **Status Distribution Breakdown**
- **Visual Bar Chart**: Horizontal bars showing booking status distribution
- **Status Categories**:
  - ✅ Confirmed (Green)
  - ⏳ Pending (Yellow)
  - ❌ Cancelled (Red)
  - ✔️ Completed (Blue)
  - 🚫 No-Show (Gray)
- **Percentage Breakdown**: Shows what portion of bookings fall into each category

### 4. **Top Performing Rooms**
- **Ranking System**: Rooms sorted by booking count (#1 to #5)
- **Room Metrics**:
  - Total bookings count
  - Total revenue generated
  - Total hours utilized
  - Utilization rate (percentage)
- **Color-Coded Utilization**:
  - 🟢 High (>70%): Green
  - 🟡 Medium (40-70%): Orange
  - 🔴 Low (<40%): Red
- **Room Details**: Name, capacity, and location

### 5. **Daily Booking Trend Chart**
- **Interactive Visualization**: Bar chart showing daily patterns
- **Dual Metrics**: Bookings count and revenue per day
- **Visual Legend**: Differentiate between booking counts and revenue bars
- **Trend Analysis**: Identify peak booking days and slow periods
- **Responsive Design**: Scrollable for months with many days

### 6. **Peak Hours Analysis**
- **Top 6 Busiest Hours**: Identifies when rooms are most in demand
- **Hour-wise Breakdown**: Shows booking count for each hour
- **Visual Bar Indicators**: Relative comparison of booking volumes
- **Time Optimization**: Helps understand usage patterns for scheduling

### 7. **User Engagement Metrics**
- **Total Active Users**: Count of unique users who made bookings
- **Average Bookings per User**: Engagement level indicator
- **Top User Bookings**: Maximum bookings made by single user
- **Top 5 Active Users Table**:
  - User name
  - Booking count
  - Total amount spent
  - Ranking (#1 to #5)

### 8. **Flexible Date Selection**
- **Month Selector**: Dropdown with all 12 months
- **Year Selector**: Last 5 years available
- **Historical Data Access**: View past months' statistics
- **Current Month Default**: Automatically loads current month data

## 🔒 Access Control

### Admin-Only Feature
- **Role Verification**: Only users with `role: 'admin'` can access
- **Frontend Protection**: `ProtectedAdminRoute` component guards the route
- **Backend Security**: `adminOnly` middleware on API endpoint
- **Automatic Redirect**: Non-admin users redirected to dashboard with alert

### Authentication Requirements
- **JWT Token Required**: Must be logged in
- **Token Validation**: Server verifies token on each request
- **Session Expiry**: Redirects to login if token expires
- **Unauthorized Access**: Returns 401/403 status codes

## 🎨 User Interface

### Visual Design
- **Purple Gradient Theme**: Consistent with application branding
- **Card-Based Layout**: Organized sections for easy scanning
- **Responsive Design**: Mobile-friendly with adaptive layouts
- **Interactive Elements**: Hover effects and smooth transitions
- **Color-Coded Insights**: Quick visual interpretation of metrics

### UI Components

#### Header Section
```
📊 Monthly Booking Statistics
Comprehensive analytics and trends visualization
[← Back to Dashboard]
```

#### Controls Panel
```
Month: [Dropdown: January-December]
Year: [Dropdown: 2021-2025]
[Generate Statistics Button]
```

#### Overview Cards (6 Cards Grid)
```
[📅 Icon]  Total Bookings     [💰 Icon]  Total Revenue
    150                           ₹75,000
    ↑ 12.5%                      ↑ 8.3%

[🏢 Icon]  Active Rooms       [📈 Icon]  Avg. Daily Bookings
    8                             5.2
    Rooms used this month        Per day average
```

#### Status Breakdown
```
📋 Booking Status Distribution
[Confirmed]  ████████████████████ 80 (53.3%)
[Pending]    █████████           30 (20.0%)
[Cancelled]  ████                20 (13.3%)
[Completed]  ███████             20 (13.3%)
```

#### Top Rooms (Card Grid)
```
┌─────────────────────────────┐
│ #1                          │
│ Conference Room A           │
│ Capacity: 20 people         │
├─────────────────────────────┤
│ Bookings    Revenue         │
│    45       ₹22,500         │
│ Hours       Utilization     │
│    90       75% (High)      │
└─────────────────────────────┘
```

#### Daily Trend Chart
```
Daily Booking Trend
                        ┐
                        │ ▅▆
                        │▃▅▆█
                        │████
                        └────────────►
                         1 2 3 4...30
Legend: [■ Bookings] [■ Revenue]
```

#### Peak Hours
```
⏰ Peak Booking Hours
┌──────┬──────┬──────┐
│10:00 │14:00 │16:00 │
│  25  │  22  │  20  │
│bookings bookings   │
└──────┴──────┴──────┘
```

#### User Engagement Table
```
🌟 Top Active Users
┌──────┬──────────────┬──────────┬────────────┐
│ Rank │     User     │ Bookings │ Total Spent│
├──────┼──────────────┼──────────┼────────────┤
│  #1  │  John Doe    │    15    │  ₹7,500   │
│  #2  │  Jane Smith  │    12    │  ₹6,000   │
│  #3  │  Bob Wilson  │    10    │  ₹5,000   │
└──────┴──────────────┴──────────┴────────────┘
```

## 🔌 API Endpoint

### Route Information
```
GET /api/reports/monthly-statistics
```

### Authentication
```
Headers: {
  "Authorization": "Bearer <JWT_TOKEN>"
}
```

### Query Parameters
| Parameter | Type   | Required | Description           | Example |
|-----------|--------|----------|-----------------------|---------|
| month     | string | Yes      | Month number (01-12)  | "11"    |
| year      | string | Yes      | Four-digit year       | "2025"  |

### Request Example
```javascript
axios.get('http://localhost:5000/api/reports/monthly-statistics', {
  params: {
    month: '11',
    year: '2025'
  },
  headers: {
    Authorization: `Bearer ${token}`
  }
});
```

### Response Structure
```json
{
  "status": "success",
  "data": {
    "period": {
      "month": 11,
      "year": 2025,
      "monthName": "November"
    },
    "overview": {
      "totalBookings": 150,
      "totalRevenue": "75000.00",
      "totalRooms": 8,
      "totalHours": "300.0",
      "totalAttendees": 850,
      "averageDailyBookings": "5.0",
      "previousMonthBookings": 134,
      "previousMonthRevenue": "67000.00"
    },
    "statusBreakdown": {
      "confirmed": 80,
      "pending": 30,
      "cancelled": 20,
      "completed": 20
    },
    "topRooms": [
      {
        "roomId": "6733abc123...",
        "roomName": "Conference Room A",
        "capacity": 20,
        "totalBookings": 45,
        "totalRevenue": "22500.00",
        "totalHours": "90.0",
        "utilizationRate": 75.00
      }
    ],
    "dailyTrend": [
      {
        "date": 1,
        "bookings": 5,
        "revenue": "2500.00"
      }
    ],
    "peakHours": [
      {
        "hour": "10:00",
        "bookings": 25
      },
      {
        "hour": "14:00",
        "bookings": 22
      }
    ],
    "userEngagement": {
      "totalUsers": 45,
      "averageBookingsPerUser": "3.3",
      "topUserBookings": 15,
      "topUsers": [
        {
          "userName": "John Doe",
          "bookingCount": 15,
          "totalSpent": "7500.00"
        }
      ]
    }
  }
}
```

### Error Responses

#### Missing Parameters (400)
```json
{
  "status": "fail",
  "message": "Month and year are required"
}
```

#### Unauthorized (401)
```json
{
  "status": "fail",
  "message": "Authentication required"
}
```

#### Forbidden - Non-Admin (403)
```json
{
  "status": "fail",
  "message": "Admin access required"
}
```

#### Server Error (500)
```json
{
  "status": "fail",
  "message": "Error generating statistics: <error details>"
}
```

## 📊 Calculation Logic

### Utilization Rate
```javascript
// Workday: 12 hours (9 AM - 9 PM) = 720 minutes per day
const workdayMinutes = 12 * 60;
const daysInMonth = 30; // or actual days
const totalAvailableMinutes = workdayMinutes * daysInMonth;

// Calculate booking duration
const bookingMinutes = (endTime - startTime) / (1000 * 60);

// Utilization percentage
const utilizationRate = (totalBookingMinutes / totalAvailableMinutes) * 100;
```

### Trend Calculation
```javascript
// Month-over-month change
const change = ((currentMonth - previousMonth) / previousMonth) * 100;

// Display
const isPositive = change > 0;
const indicator = isPositive ? '↑' : '↓';
const color = isPositive ? 'green' : 'red';
```

### Average Daily Bookings
```javascript
const daysInMonth = new Date(year, month, 0).getDate();
const averageDailyBookings = (totalBookings / daysInMonth).toFixed(1);
```

## 🧪 Testing

### Test Suite Coverage
**File**: `backend/__tests__/monthlyStatistics.test.js`

#### Test Categories (12 Tests Total)

1. **Successful Data Retrieval** (1 test)
   - Validates complete response structure
   - Checks all required fields present

2. **Overview Metrics Validation** (1 test)
   - Verifies metric calculations
   - Ensures data accuracy

3. **Status Breakdown** (1 test)
   - Tests status categorization
   - Validates count aggregation

4. **Top Rooms Analysis** (1 test)
   - Checks room ranking logic
   - Verifies utilization calculations

5. **Daily Trend Data** (1 test)
   - Validates daily aggregation
   - Tests date range filtering

6. **Peak Hours Analysis** (1 test)
   - Tests hour-wise grouping
   - Verifies sorting logic

7. **User Engagement** (1 test)
   - Checks user metrics calculation
   - Validates top users ranking

8. **Parameter Validation** (2 tests)
   - Missing month parameter
   - Missing year parameter

9. **Authorization** (2 tests)
   - Non-admin access denied (403)
   - Unauthenticated access denied (401)

10. **Historical Data** (1 test)
    - Tests past month retrieval
    - Validates year transition handling

### Run Tests
```bash
cd backend
npm test -- monthlyStatistics.test.js
```

### CI/CD Integration
```yaml
- name: 📈 Test Monthly Statistics
  run: npm test -- monthlyStatistics.test.js --testTimeout=15000
  env:
    NODE_ENV: test
    MONGODB_URI: mongodb://localhost:27017/test
    JWT_SECRET: test-secret
```

## 🚀 Usage Guide

### Step 1: Login as Admin
```
1. Navigate to http://localhost:3000/login
2. Login with admin credentials
   Email: admin@example.com
   Password: Admin@123
```

### Step 2: Access Statistics
```
1. From Dashboard, locate "📈 Monthly Statistics" card
2. Click "View Statistics →" button
3. Or navigate directly to /monthly-statistics
```

### Step 3: Select Period
```
1. Choose month from dropdown (e.g., "November")
2. Choose year from dropdown (e.g., "2025")
3. Click "Generate Statistics" button
```

### Step 4: Analyze Data
```
1. Review overview cards for key metrics
2. Check status distribution for booking health
3. Identify top performing rooms
4. Analyze daily trends for patterns
5. Review peak hours for scheduling
6. Check user engagement metrics
```

### Step 5: Make Decisions
```
Based on insights:
- Adjust room pricing for high-demand periods
- Promote underutilized rooms
- Optimize staff scheduling for peak hours
- Reward top active users
- Plan capacity expansions
```

## 🎯 Use Cases

### 1. **Revenue Optimization**
- Identify high-revenue rooms
- Analyze revenue trends
- Implement dynamic pricing

### 2. **Resource Planning**
- Track room utilization rates
- Identify underutilized spaces
- Plan room upgrades

### 3. **User Engagement**
- Recognize top users
- Design loyalty programs
- Improve user retention

### 4. **Operational Efficiency**
- Optimize staff scheduling based on peak hours
- Reduce no-show rates
- Improve booking confirmation rates

### 5. **Strategic Planning**
- Historical trend analysis
- Capacity planning
- Budget forecasting

## 📁 File Structure

```
backend/
├── routes/
│   └── reports.routes.js              # Added monthly-statistics endpoint
├── __tests__/
│   └── monthlyStatistics.test.js      # Comprehensive test suite
└── middleware/
    └── auth.middleware.js             # adminOnly middleware

frontend/
├── src/
│   ├── components/
│   │   ├── MonthlyStatistics.js       # Main statistics component
│   │   ├── MonthlyStatistics.css      # Styling
│   │   ├── Dashboard.js               # Updated with stats button
│   │   └── App.js                     # Added route
```

## 🔄 Future Enhancements

- [ ] **Export to PDF**: Generate downloadable PDF reports
- [ ] **Email Reports**: Schedule automated email delivery
- [ ] **Comparison View**: Compare multiple months side-by-side
- [ ] **Custom Date Ranges**: Select specific date ranges
- [ ] **Predictive Analytics**: ML-based booking predictions
- [ ] **Real-time Updates**: WebSocket for live statistics
- [ ] **Department-wise Analytics**: Break down by departments
- [ ] **Equipment Usage**: Track amenity utilization
- [ ] **Customer Satisfaction**: Integrate feedback metrics
- [ ] **Budget vs Actual**: Compare planned vs actual revenue

## 🐛 Troubleshooting

### Issue: "Month and year are required"
**Solution**: Ensure both month and year are selected before clicking "Generate Statistics"

### Issue: "Access Denied: Admin privileges required"
**Solution**: Verify user account has `role: 'admin'` in database

### Issue: Empty statistics displayed
**Solution**: 
- Check if bookings exist for selected month/year
- Verify database connection
- Ensure rooms are created in system

### Issue: Incorrect trend percentages
**Solution**: 
- Previous month data might be missing
- Ensure continuous booking data for accurate comparisons

### Issue: Charts not rendering
**Solution**:
- Clear browser cache
- Check browser console for JavaScript errors
- Verify CSS file is loaded

## 📞 Support

For issues or questions:
- **Documentation**: [Full API Docs](#api-endpoint)
- **GitHub Issues**: Report bugs and feature requests
- **Email**: support@confo-champs.com

---

**Built with** ❤️ **for data-driven facility management**
