const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static('public')); // Serve frontend files

// Health Check
app.get('/health', (req, res) => {
  res.json({ status: 'ok', message: 'DSA Visualizer is running' });
});

// Fallback to index.html for SPA if needed (though not using SPA routing yet)
app.get('*', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});
