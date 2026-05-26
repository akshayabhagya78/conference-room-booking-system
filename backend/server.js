const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const authRoutes = require('./routes/auth.routes');
const roomRoutes = require('./routes/rooms.routes');
const bookingRoutes = require('./routes/bookings.routes');
const dropOldIndexes = require('./utils/dropOldIndexes');

// Initialize express app
const app = express();

// Security middleware
app.use(helmet()); // Set security HTTP headers
app.use(cors()); // Enable CORS
app.use(express.json({ limit: '10kb' })); // Body parser, reading data from body into req.body

// Rate limiting
const limiter = rateLimit({
    max: 100, // Limit each IP to 100 requests per windowMs
    windowMs: 60 * 60 * 1000, // 1 hour
    message: 'Too many requests from this IP, please try again in an hour!'
});
app.use('/api', limiter);

// Routes
const adminRoutes = require('./routes/admin.routes');
const reportsRoutes = require('./routes/reports.routes');
app.use('/api/auth', authRoutes);
app.use('/api/admin', adminRoutes); // Admin routes for room management
app.use('/api/reports', reportsRoutes); // Admin reports routes (daily utilization, metrics)
app.use('/api/rooms', roomRoutes); // Mounts public routes under /api/rooms (includes search, user-create, check-availability)
app.use('/api/bookings', bookingRoutes); // Booking management routes (includes cancel, reschedule)

// MongoDB connection
// Connect to MongoDB and start server only when not running in test environment.
if (process.env.NODE_ENV !== 'test') {
    mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/confo-champs', {
        useNewUrlParser: true,
        useUnifiedTopology: true
    })
    .then(() => {
        console.log('MongoDB connected successfully');
        // Clean up old indexes on connection
        dropOldIndexes();

        // Error handling middleware
        app.use((err, req, res, next) => {
            console.error(err.stack);
            res.status(500).send('Something broke!');
        });

        const PORT = process.env.PORT || 5000;
        app.listen(PORT, () => {
            console.log(`Server is running on port ${PORT}`);
        });
    })
    .catch(err => console.error('MongoDB connection error:', err));
} else {
    // In test mode, export the app without starting the server or connecting to MongoDB.
    // Tests are responsible for creating their own mongoose connections.
    app.use((err, req, res, next) => {
        console.error(err.stack);
        res.status(500).send('Something broke!');
    });
}

module.exports = app;