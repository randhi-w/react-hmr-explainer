#!/bin/bash

# startup.sh - Starts the enhanced watcher and webpack dev server

echo "======================================"
echo "🚀 Starting React HMR Explainer"
echo "======================================"
echo ""

# Check if .env exists
if [ ! -f .env ]; then
    echo "⚠️  Warning: .env file not found!"
    echo "Create .env with: OPENAI_API_KEY=sk-your-key-here"
    echo ""
fi

# Function to cleanup on exit
cleanup() {
    echo ""
    echo "Shutting down..."
    kill $WATCHER_PID $WEBPACK_PID 2>/dev/null
    exit
}

trap cleanup EXIT INT TERM

# Start the enhanced watcher
echo "1️⃣  Starting enhanced-watcher..."
echo "   (This provides HMR context via WebSocket on port 8080)"
if [ ! -f enhanced-watcher.js ]; then
    echo "❌ Error: enhanced-watcher.js not found!"
    echo "Make sure you have enhanced-watcher.js in the current directory"
    exit 1
fi

node enhanced-watcher.js &
WATCHER_PID=$!

# Wait for watcher to initialize
sleep 2

# Check if watcher is running
if ! kill -0 $WATCHER_PID 2>/dev/null; then
    echo "❌ Failed to start watcher"
    exit 1
fi

echo "✅ Watcher started (PID: $WATCHER_PID)"
echo ""

# Start webpack dev server
echo "2️⃣  Starting webpack dev server..."
npm start &
WEBPACK_PID=$!

echo ""
echo "======================================"
echo "✅ All services started!"
echo "======================================"
echo ""
echo "Watcher:        Running (PID: $WATCHER_PID)"
echo "Webpack:        Running (PID: $WEBPACK_PID)"
echo "Browser:        Opening at http://localhost:3000"
echo ""
echo "Press Ctrl+C to stop all services"
echo ""
echo "======================================"
echo "Edit files in demo-app/ to see AI explanations!"
echo "======================================"

# Wait for webpack to finish (keeps script running)
wait $WEBPACK_PID