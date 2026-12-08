require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const connectDB = require('./db');

const app = express();

// Middleware
app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, '../uploads'))); // serve images

// Routes
app.use('/api/auth', require('./routes/auth'));
app.use('/api/events/:id/tickets', require('./routes/tickets'));
app.use('/api/events/:id/registrations', require('./routes/registrations'));
app.use('/api/events', require('./routes/events'));
app.use('/api/uploads', require('./routes/uploads'));
app.use('/api/dashboard', require('./routes/dashboard'));
app.use('/api/public', require('./routes/public'));
app.use('/api/admin', require('./routes/admin'));

// Error handler: any error thrown in a route comes here.
app.use((err, req, res, next) => {
  console.error(err.message);
  if (err.name === 'CastError') {
    return res.status(404).json({ message: 'Not found' }); // invalid id in the URL
  }
  if (err.name === 'ValidationError' || err.name === 'MulterError' || err.message === 'Only image files are allowed') {
    return res.status(400).json({ message: err.message });
  }
  res.status(500).json({ message: 'Something went wrong' });
});

// Start
const PORT = process.env.PORT || 5000;
connectDB()
  .then(() => {
    app.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
  })
  .catch((err) => {
    console.error('Could not connect to MongoDB:', err.message);
    process.exit(1);
  });
