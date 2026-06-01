require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const bodyParser = require('body-parser');
const path = require('path');

const authRoutes = require('./routes/auth');
const reportRoutes = require('./routes/reports');

const app = express();
// Security middleware
app.use(helmet());
app.use(cors({ origin: 'http://localhost:3000' }));
// Basic rate limiting
app.use(rateLimit({ windowMs: 1 * 60 * 1000, max: 120 }));
app.use(bodyParser.json());
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));
app.use('/reports', express.static(path.join(__dirname, '..', 'reports')));

app.use('/api/auth', authRoutes);
app.use('/api/reports', reportRoutes);

const PORT = process.env.PORT || 5000;

mongoose.connect(process.env.MONGO_URI || 'mongodb://localhost:27017/pneumonia_db', {
  useNewUrlParser: true,
  useUnifiedTopology: true
}).then(()=>{
  console.log('MongoDB connected');
  app.listen(PORT, ()=>console.log('Server running on', PORT));
}).catch(err=>{
  console.error('DB connection error', err);
  process.exit(1);
});
