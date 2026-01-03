const express = require('express');
const http = require('http');
const WebSocket = require('ws');
const path = require('path');

const app = express();
const server = http.createServer(app);
const wss = new WebSocket.Server({ server });

// Store connected clients
const clients = new Set();

// WebSocket connection handler
wss.on('connection', (ws) => {
  console.log('Client connected');
  clients.add(ws);

  ws.on('close', () => {
    console.log('Client disconnected');
    clients.delete(ws);
  });

  ws.on('error', (error) => {
    console.error('WebSocket error:', error);
    clients.delete(ws);
  });
});

// Broadcast explanation to all connected clients
function broadcastExplanation(explanation) {
  const message = JSON.stringify(explanation);
  clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  });
}

// API endpoint to receive explanations from the watcher
app.use(express.json());
app.post('/api/explanation', (req, res) => {
  console.log('Received explanation:', req.body);
  broadcastExplanation(req.body);
  res.json({ success: true });
});

// Serve static files
app.use(express.static(path.join(__dirname, 'public')));

// Serve the demo React app
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
  console.log('WebSocket server ready for connections');
});

module.exports = { broadcastExplanation };
