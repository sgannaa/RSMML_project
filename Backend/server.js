require('dotenv').config();

const express = require('express');
const path = require('path');
const cors = require('cors');
const morgan = require('morgan');

const connectDB = require('./config/db');

const errorHandler = require('./middleware/errorHandler');

// ── Route imports ──────────────────────────────────────────────────

const authRoutes = require('./routes/auth.routes');

const contractRoutes = require('./routes/contract.routes');

const vendorRoutes = require('./routes/vendor.routes');

const monitoringRoutes = require('./routes/monitoring.routes');

const misRoutes = require('./routes/mis.routes');

const dashboardRoutes = require('./routes/dashboard.routes');

const notificationRoutes = require('./routes/notification.routes');

// ── Scheduler import ───────────────────────────────────────────────

const {
  startNotificationScheduler
} = require('./utils/contractNotifier');

const http = require('http');
const { initSocket } = require('./utils/socket');

const app = express();
const server = http.createServer(app);

// ── DB ─────────────────────────────────────────────────────────────

connectDB();

// ── Middleware ─────────────────────────────────────────────────────

app.use(cors());

app.use(express.json());

app.use(morgan('dev'));

// Static folder for file uploads
app.use('/uploads', express.static(path.join(__dirname, 'uploads')));

// ── Routes ─────────────────────────────────────────────────────────

app.use('/api/auth', authRoutes);

app.use('/api/contracts', contractRoutes);

app.use('/api/vendors', vendorRoutes);

app.use('/api/monitoring', monitoringRoutes);

app.use('/api/mis', misRoutes);

app.use('/api/dashboard', dashboardRoutes);

app.use('/api/notifications', notificationRoutes);

// ── Test routes ────────────────────────────────────────────────────

app.get('/', (_req, res) => {

  res.json({
    message: 'RSMML CMS API running ✔'
  });

});

app.get('/hello', (_req, res) => {

  res.send('HELLO BACKEND');

});

// ── Error handler ──────────────────────────────────────────────────

app.use(errorHandler);

// ── Start server ───────────────────────────────────────────────────

const PORT = process.env.PORT || 5000;

initSocket(server);

server.listen(PORT, () => {

  console.log(`🚀 Server running on port ${PORT}`);

});

// ── Start notification scheduler ──────────────────────────────────

startNotificationScheduler();