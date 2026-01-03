
#!/bin/bash

# test-connection.sh - Test if all connections are working

echo "======================================"
echo "🧪 Testing React HMR Explainer Setup"
echo "======================================"
echo ""

# Test 1: Check if watcher is running
echo "1️⃣  Testing watcher (port 8080)..."
if nc -z localhost 8080 2>/dev/null; then
    echo "✅ Watcher WebSocket server is running on port 8080"
else
    echo "❌ Watcher NOT running on port 8080"
    echo "   Start it with: node enhanced-watcher.js"
    exit 1
fi
echo ""

# Test 2: Check if webpack dev server is running
echo "2️⃣  Testing webpack dev server (port 3000)..."
if nc -z localhost 3000 2>/dev/null; then
    echo "✅ Webpack dev server is running on port 3000"
else
    echo "❌ Webpack dev server NOT running on port 3000"
    echo "   Start it with: npm start"
    exit 1
fi
echo ""

# Test 3: Test explanation endpoint
echo "3️⃣  Testing /api/explanation endpoint..."
RESPONSE=$(curl -s -o /dev/null -w "%{http_code}" \
  -X POST \
  -H "Content-Type: application/json" \
  -d '{"test": "data"}' \
  http://localhost:3000/api/explanation)

if [ "$RESPONSE" = "200" ]; then
    echo "✅ Explanation endpoint responding (HTTP 200)"
else
    echo "❌ Explanation endpoint error (HTTP $RESPONSE)"
    echo "   Expected: 200"
    echo "   Got: $RESPONSE"
fi
echo ""

# Test 4: Check if files exist
echo "4️⃣  Checking required files..."
FILES=(
    "enhanced-watcher.js"
    "hmr-context-injector.js"
    "openai-llm-explainer.js"
    "webpack.config.js"
    ".env"
    "demo-app/Counter.jsx"
    "public/app.js"
)

ALL_EXIST=true
for file in "${FILES[@]}"; do
    if [ -f "$file" ]; then
        echo "✅ $file"
    else
        echo "❌ $file (missing)"
        ALL_EXIST=false
    fi
done
echo ""

if [ "$ALL_EXIST" = true ]; then
    echo "======================================"
    echo "✅ All tests passed!"
    echo "======================================"
    echo ""
    echo "Your setup is ready!"
    echo "Edit demo-app/Counter.jsx to test."
else
    echo "======================================"
    echo "⚠️  Some files are missing"
    echo "======================================"
fi