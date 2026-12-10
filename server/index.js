require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const connectDB = require('./config/db');
const authRoutes = require('./routes/auth');
const frameRoutes = require('./routes/frames');
const seedDefaultFrames = require('./seedDefaults');

const app = express();
const PORT = process.env.PORT || 5000;

app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
    credentials: true,
  })
);
app.use(express.json());

// Serve uploaded frame images with open CORS so HTML5 Canvas compositing stays untainted
app.use(
  '/uploads',
  (_req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
    next();
  },
  express.static(path.join(__dirname, 'uploads'))
);

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok', service: 'avengers-doomsday-camera-api' });
});

app.use('/api/auth', authRoutes);
app.use('/api/frames', frameRoutes);

// Multer & general error handler
app.use((err, _req, res, _next) => {
  if (err && err.message) {
    return res.status(400).json({ message: err.message });
  }
  res.status(500).json({ message: 'Internal server error' });
});

const startServer = async () => {
  try {
    await connectDB();
    await seedDefaultFrames();
    app.listen(PORT, () => {
      console.log(`Server running on http://localhost:${PORT}`);
    });
  } catch (err) {
    console.error('Failed to start server:', err.message);
    process.exit(1);
  }
};

startServer();
