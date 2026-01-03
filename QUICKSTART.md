# Quick Start Guide

## Installation

1. **Install Node.js** (if not already installed)
   - Download from https://nodejs.org/
   - Version 14+ required

2. **Install dependencies**
   ```bash
   npm install
   ```

## Running the PoC

### Option 1: Run everything together
```bash
npm start
```

This will start:
- Dev server on http://localhost:3000
- File watcher monitoring demo-app/

### Option 2: Run components separately (for debugging)

Terminal 1 - Start the dev server:
```bash
node server.js
```

Terminal 2 - Start the file watcher:
```bash
node watcher.js
```

## Using the System

1. **Open your browser** to http://localhost:3000

2. **Open the demo-app folder** in your code editor

3. **Edit any of the files**:
   - `Counter.jsx` - Simple state management
   - `TodoList.jsx` - Complex state with optimization
   - `DataFetcher.jsx` - Async operations

4. **Watch the sidebar** for real-time explanations!

## Running the Automated Demo

To see a automated demonstration:

```bash
./demo.sh
```

This will:
- Make a series of code changes
- Show different types of explanations
- Demonstrate the classification system

## What to Try

### Test 1: Hook Dependency Changes
Edit `Counter.jsx` and change:
```javascript
useEffect(() => {
  setIsEven(count % 2 === 0);
}, [count]);
```

to:
```javascript
useEffect(() => {
  setIsEven(count % 2 === 0);
}, []); // Empty array - missing dependency!
```

**Expected Result:** ⚠️ WARNING explanation about missing dependencies

### Test 2: Remove Optimization
Edit `TodoList.jsx` and remove `useCallback`:
```javascript
// Change from:
const addTodo = useCallback(() => {
  // ...
}, [inputValue, todos]);

// To:
const addTodo = () => {
  // ...
};
```

**Expected Result:** ℹ️ INFO explanation about removed memoization

### Test 3: Add Async Without Cleanup
Edit `DataFetcher.jsx` and remove the cleanup:
```javascript
useEffect(() => {
  // ... fetch logic ...
  
  // Remove this:
  // return () => { isMounted = false; };
}, [apiUrl]);
```

**Expected Result:** ⚠️ WARNING about potential memory leaks

### Test 4: Trivial Changes
Edit any file and just add comments or whitespace:
```javascript
// This is a comment

function MyComponent() {
  // More comments
  
  return <div>Hello</div>;
}
```

**Expected Result:** No explanation in sidebar (filtered as trivial)

## Troubleshooting

### Port already in use
If port 3000 is already in use:
```bash
PORT=3001 node server.js
```
Then open http://localhost:3001

### WebSocket not connecting
1. Check that the server is running
2. Check browser console for errors
3. Ensure no firewall is blocking WebSocket connections

### No explanations appearing
1. Verify you're editing files in `demo-app/` folder
2. Check terminal output for watcher logs
3. Ensure files have `.jsx`, `.js`, `.tsx`, or `.ts` extensions
4. Look for error messages in terminal

### Files not being watched
On some systems, file watching may not work properly. Try:
```bash
# macOS
brew install fswatch

# Linux
sudo apt-get install inotify-tools
```

## Understanding the Output

### In Terminal
```
=== Change Detected ===
File: /path/to/Counter.jsx
Type: significant
Reason: Contains React hooks, state management, or async operations
Generating explanation...
Explanation sent to dev server
```

### In Browser Sidebar
- **Purple badge**: Change type (SIGNIFICANT, MODERATE, TRIVIAL)
- **Yellow/Blue badge**: Severity (WARNING, INFO)
- **Summary**: Quick overview of the change
- **Details**: Specific implications and suggestions
- **Diff preview**: First 20 lines of the diff

## Performance Notes

This PoC is designed to demonstrate the concept with minimal latency:

- **Classification**: < 10ms (local pattern matching)
- **Explanation**: ~500ms (simulated, real LLM would be 1-3s)
- **UI Update**: < 50ms (WebSocket)

Total time from code save to explanation: **~600ms**

## Next Steps

After familiarizing yourself with the PoC:

1. Review the code architecture in `README.md`
2. Explore the classification logic in `watcher.js`
3. Customize the explanation patterns
4. Integrate real Claude API (see integration guide)
5. Add more sophisticated AST analysis

## Getting Help

For issues or questions:
1. Check the main `README.md`
2. Review the research proposal document
3. Contact: randika.24@cse.mrt.ac.lk
