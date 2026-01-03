#!/bin/bash

# Demo script for React LLM Explainer PoC
# This script demonstrates the system by making programmatic changes

echo "======================================"
echo "React LLM Explainer - Demo Script"
echo "======================================"
echo ""
echo "This script will make changes to demo files"
echo "to trigger explanations in the browser."
echo ""
echo "Make sure the server is running (npm start)"
echo "and you have the browser open at http://localhost:3000"
echo ""
read -p "Press Enter to continue..."

echo ""
echo "Demo 1: Adding a missing dependency to useEffect"
echo "This should trigger a WARNING explanation"
sleep 2

# Backup original file
cp demo-app/Counter.jsx demo-app/Counter.jsx.backup

# Modify useEffect to have missing dependency
cat > demo-app/Counter.jsx << 'EOF'
import React, { useState, useEffect } from 'react';

function Counter() {
  const [count, setCount] = useState(0);
  const [isEven, setIsEven] = useState(true);

  // Missing 'count' in dependency array - should trigger warning!
  useEffect(() => {
    setIsEven(count % 2 === 0);
    console.log('Count changed:', count);
  }, []); // ⚠️ Empty dependency array!

  const increment = () => {
    setCount(count + 1);
  };

  const decrement = () => {
    setCount(count - 1);
  };

  const reset = () => {
    setCount(0);
  };

  return (
    <div className="counter">
      <h2>Counter Component</h2>
      <div className="count-display">
        <span className="count-value">{count}</span>
        <span className="count-status">
          {isEven ? '(Even)' : '(Odd)'}
        </span>
      </div>
      <div className="button-group">
        <button onClick={decrement}>-</button>
        <button onClick={reset}>Reset</button>
        <button onClick={increment}>+</button>
      </div>
    </div>
  );
}

export default Counter;
EOF

echo "✓ Change applied - check the browser sidebar!"
sleep 5

echo ""
echo "Demo 2: Restoring the correct dependency array"
echo "This should trigger an INFO explanation"
sleep 2

# Restore correct version
cat > demo-app/Counter.jsx << 'EOF'
import React, { useState, useEffect } from 'react';

function Counter() {
  const [count, setCount] = useState(0);
  const [isEven, setIsEven] = useState(true);

  // Correct dependency array restored
  useEffect(() => {
    setIsEven(count % 2 === 0);
    console.log('Count changed:', count);
  }, [count]); // ✓ Correct dependencies

  const increment = () => {
    setCount(count + 1);
  };

  const decrement = () => {
    setCount(count - 1);
  };

  const reset = () => {
    setCount(0);
  };

  return (
    <div className="counter">
      <h2>Counter Component</h2>
      <div className="count-display">
        <span className="count-value">{count}</span>
        <span className="count-status">
          {isEven ? '(Even)' : '(Odd)'}
        </span>
      </div>
      <div className="button-group">
        <button onClick={decrement}>-</button>
        <button onClick={reset}>Reset</button>
        <button onClick={increment}>+</button>
      </div>
    </div>
  );
}

export default Counter;
EOF

echo "✓ Change applied - check the browser sidebar!"
sleep 5

echo ""
echo "Demo 3: Adding async operation to DataFetcher"
echo "This should trigger a WARNING about async handling"
sleep 2

# Add fetch without proper error handling
cat > demo-app/DataFetcher.jsx << 'EOF'
import React, { useState, useEffect } from 'react';

function DataFetcher({ apiUrl = 'https://api.example.com/data' }) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);

  // Added fetch without cleanup - potential memory leak!
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      
      try {
        await new Promise(resolve => setTimeout(resolve, 1000));
        const response = {
          items: [
            { id: 1, name: 'Item 1', value: Math.random() },
            { id: 2, name: 'Item 2', value: Math.random() }
          ],
          timestamp: new Date().toISOString()
        };
        setData(response);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
    // ⚠️ No cleanup function!
  }, [apiUrl]);

  if (loading) {
    return <div className="loading">Loading data...</div>;
  }

  return (
    <div className="data-fetcher">
      <h2>Data Fetcher</h2>
      {data && (
        <div className="data-display">
          <p>Last updated: {new Date(data.timestamp).toLocaleString()}</p>
          <ul>
            {data.items.map(item => (
              <li key={item.id}>
                {item.name}: {item.value.toFixed(3)}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default DataFetcher;
EOF

echo "✓ Change applied - check the browser sidebar!"
sleep 5

echo ""
echo "Demo 4: Making only cosmetic changes"
echo "This should NOT trigger an LLM explanation (trivial)"
sleep 2

# Make only comment changes
cat > demo-app/Counter.jsx << 'EOF'
import React, { useState, useEffect } from 'react';

// This is just a comment change
// Adding more documentation
function Counter() {
  const [count, setCount] = useState(0);
  const [isEven, setIsEven] = useState(true);

  useEffect(() => {
    setIsEven(count % 2 === 0);
    console.log('Count changed:', count);
  }, [count]);

  const increment = () => {
    setCount(count + 1);
  };

  const decrement = () => {
    setCount(count - 1);
  };

  const reset = () => {
    setCount(0);
  };

  return (
    <div className="counter">
      <h2>Counter Component</h2>
      <div className="count-display">
        <span className="count-value">{count}</span>
        <span className="count-status">
          {isEven ? '(Even)' : '(Odd)'}
        </span>
      </div>
      <div className="button-group">
        <button onClick={decrement}>-</button>
        <button onClick={reset}>Reset</button>
        <button onClick={increment}>+</button>
      </div>
    </div>
  );
}

export default Counter;
EOF

echo "✓ Change applied - should see 'Trivial change' in console only"
sleep 3

echo ""
echo "======================================"
echo "Demo Complete!"
echo "======================================"
echo ""
echo "The system demonstrated:"
echo "  ✓ Hook dependency detection"
echo "  ✓ Async operation analysis"
echo "  ✓ Trivial change filtering"
echo "  ✓ Real-time explanation delivery"
echo ""
echo "Check the browser sidebar for all explanations!"
echo ""

# Restore original files
if [ -f demo-app/Counter.jsx.backup ]; then
  mv demo-app/Counter.jsx.backup demo-app/Counter.jsx
  echo "Original files restored."
fi
