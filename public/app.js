// public/app.js
// Main entry point - imports demo-app components and sets up the UI

import React, { useState, useEffect } from 'react';
import { createRoot } from 'react-dom/client';

// Import your demo-app components
import Counter from '../demo-app/Counter.jsx';
import TodoList from '../demo-app/TodoList.jsx';
import DataFetcher from '../demo-app/DataFetcher.jsx';

// Add some basic styles
const styles = `
  * { margin: 0; padding: 0; box-sizing: border-box; }
  body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }
  
  .app-container { display: flex; height: 100vh; }
  
  .main-content {
    flex: 1;
    padding: 2rem;
    overflow-y: auto;
    background: #f5f7fa;
  }
  
  .app-header {
    text-align: center;
    margin-bottom: 3rem;
  }
  
  .app-header h1 {
    font-size: 2.5rem;
    color: #2d3748;
    margin-bottom: 0.5rem;
  }
  
  .app-header p {
    color: #718096;
    font-size: 1.1rem;
  }
  
  .components-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(350px, 1fr));
    gap: 2rem;
    margin-bottom: 2rem;
  }
  
  .component-card {
    background: white;
    border-radius: 12px;
    padding: 1.5rem;
    box-shadow: 0 4px 6px rgba(0,0,0,0.07);
    transition: transform 0.2s;
  }
  
  .component-card:hover {
    transform: translateY(-2px);
  }
  
  .component-card h2 {
    color: #2d3748;
    margin-bottom: 0.5rem;
    font-size: 1.5rem;
  }
  
  .component-description {
    color: #718096;
    margin-bottom: 1.5rem;
    font-size: 0.9rem;
  }
  
  button {
    padding: 0.75rem 1.5rem;
    border: none;
    border-radius: 6px;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.2s;
    font-size: 1rem;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
  }
  
  button:hover {
    transform: translateY(-1px);
    box-shadow: 0 4px 8px rgba(102, 126, 234, 0.3);
  }
  
  .explanation-sidebar {
    width: 450px;
    background: white;
    border-left: 1px solid #e2e8f0;
    display: flex;
    flex-direction: column;
    box-shadow: -2px 0 10px rgba(0,0,0,0.05);
  }
  
  .sidebar-header {
    padding: 1.5rem;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    color: white;
  }
  
  .sidebar-header h2 {
    font-size: 1.3rem;
    margin-bottom: 0.25rem;
  }
  
  .explanations-list {
    flex: 1;
    overflow-y: auto;
    padding: 1rem;
  }
  
  .empty-state {
    text-align: center;
    padding: 3rem 1rem;
    color: #a0aec0;
  }
  
  .empty-icon {
    font-size: 3rem;
    margin-bottom: 1rem;
  }
  
  .explanation-card {
    background: white;
    border: 2px solid #e2e8f0;
    border-radius: 10px;
    padding: 1.25rem;
    margin-bottom: 1rem;
    animation: slideIn 0.3s ease-out;
  }
  
  .explanation-card.significant {
    border-color: #fc8181;
    background: #fff5f5;
  }
  
  .explanation-card.moderate {
    border-color: #f6ad55;
    background: #fffaf0;
  }
  
  @keyframes slideIn {
    from { opacity: 0; transform: translateX(20px); }
    to { opacity: 1; transform: translateX(0); }
  }
  
  .card-header {
    display: flex;
    justify-content: space-between;
    margin-bottom: 0.75rem;
    padding-bottom: 0.75rem;
    border-bottom: 1px solid #e2e8f0;
  }
  
  .file-name {
    font-weight: 700;
    color: #2d3748;
  }
  
  .badge {
    padding: 0.25rem 0.75rem;
    border-radius: 12px;
    font-size: 0.7rem;
    font-weight: 700;
    text-transform: uppercase;
    background: #fc8181;
    color: white;
  }
  
  .explanation-summary {
    font-weight: 600;
    color: #2d3748;
    margin-bottom: 0.75rem;
  }
  
  .explanation-details {
    list-style: none;
    padding: 0;
  }
  
  .explanation-details li {
    padding: 0.5rem 0 0.5rem 1.25rem;
    position: relative;
    color: #4a5568;
    font-size: 0.9rem;
  }
  
  .explanation-details li:before {
    content: "→";
    position: absolute;
    left: 0;
    color: #667eea;
    font-weight: bold;
  }
  
  .hmr-context {
    background: #f7fafc;
    padding: 0.75rem;
    border-radius: 6px;
    margin-top: 0.75rem;
    font-size: 0.85rem;
  }
  
  .timestamp {
    font-size: 0.75rem;
    color: #a0aec0;
    margin-top: 0.75rem;
    text-align: right;
  }
`;

// Inject styles
const styleSheet = document.createElement("style");
styleSheet.innerText = styles;
document.head.appendChild(styleSheet);

// Explanation Sidebar Component
function ExplanationSidebar() {
  const [explanations, setExplanations] = useState([]);
  const [connected, setConnected] = useState(false);

  useEffect(() => {
    // Connect to the dev server WebSocket
    const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const ws = new WebSocket(`${protocol}//${window.location.host}/ws`);
    
    ws.onopen = () => {
      console.log('✅ Connected to explanation stream');
      setConnected(true);
    };
    
    ws.onmessage = (event) => {
      try {
        const message = JSON.parse(event.data);
        
        console.log('📬 WebSocket message received:', message);
        
        // Webpack dev server sends various messages, we only want our explanations
        if (message.type === 'explanation' || message.file) {
          console.log('📨 Received explanation:', message);
          console.log('  - File:', message.file);
          console.log('  - Classification:', message.classification);
          console.log('  - Explanation:', message.explanation);
          console.log('  - HMR Context:', message.hmrContext);
          
          setExplanations(prev => [message, ...prev].slice(0, 10));
        }
      } catch (error) {
        console.log('⚠️  Non-JSON message (ignored):', event.data?.substring(0, 100));
      }
    };
    
    ws.onerror = () => setConnected(false);
    ws.onclose = () => setConnected(false);
    
    return () => ws.close();
  }, []);

  return (
    <div className="explanation-sidebar">
      <div className="sidebar-header">
        <h2>🔍 HMR Explanations</h2>
        <p>{connected ? '🟢 Connected' : '🔴 Disconnected'}</p>
      </div>

      <div className="explanations-list">
        {explanations.length === 0 ? (
          <div className="empty-state">
            <div className="empty-icon">📝</div>
            <p>Edit files in demo-app/</p>
            <small>Explanations will appear here</small>
          </div>
        ) : (
          explanations.map((exp, idx) => (
            <div key={idx} className={`explanation-card ${exp.classification?.type || exp.changeType || 'moderate'}`}>
              <div className="card-header">
                <span className="file-name">{exp.file || 'Unknown file'}</span>
                <span className="badge">
                  {(exp.classification?.type || exp.changeType || 'CHANGE').toUpperCase()}
                </span>
              </div>
              
              {exp.explanation && (
                <>
                  <div className="explanation-summary">
                    {exp.explanation.summary || exp.explanation.message || 'Code change detected'}
                  </div>
                  
                  {exp.explanation.details && exp.explanation.details.length > 0 && (
                    <ul className="explanation-details">
                      {exp.explanation.details.map((detail, i) => (
                        <li key={i}>{detail}</li>
                      ))}
                    </ul>
                  )}
                  
                  {exp.explanation.suggestions && exp.explanation.suggestions.length > 0 && (
                    <div style={{ marginTop: '0.75rem', fontSize: '0.85rem' }}>
                      <strong>💡 Suggestions:</strong>
                      <ul className="explanation-details">
                        {exp.explanation.suggestions.map((suggestion, i) => (
                          <li key={i}>{suggestion}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </>
              )}
              
              {!exp.explanation && (
                <div style={{ color: '#a0aec0', fontStyle: 'italic' }}>
                  Explanation unavailable
                </div>
              )}
              
              {exp.hmrContext && (
                <div className="hmr-context">
                  <strong>🔥 HMR Context:</strong>
                  <div style={{ marginTop: '0.5rem' }}>
                    Dependencies: {exp.hmrContext.dependencies?.length || 0} |
                    Dependents: {exp.hmrContext.dependents?.length || 0} |
                    Hot: {exp.hmrContext.hot ? 'Yes' : 'No'}
                  </div>
                </div>
              )}
              
              <div className="timestamp">
                {new Date(exp.timestamp || Date.now()).toLocaleTimeString()}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

// Main App Component
function App() {
  return (
    <div className="app-container">
      <div className="main-content">
        <header className="app-header">
          <h1>🚀 React HMR Explainer Demo</h1>
          <p>Edit components in demo-app/ and watch AI explanations appear! →</p>
        </header>

        <div className="components-grid">
          <div className="component-card">
            <h2>Counter Component</h2>
            <p className="component-description">
              Try changing the useEffect dependencies!
            </p>
            <Counter />
          </div>

          <div className="component-card">
            <h2>Todo List Component</h2>
            <p className="component-description">
              Try removing useCallback or useMemo!
            </p>
            <TodoList />
          </div>

          <div className="component-card">
            <h2>Data Fetcher Component</h2>
            <p className="component-description">
              Try removing the cleanup function!
            </p>
            <DataFetcher />
          </div>
        </div>
      </div>

      <ExplanationSidebar />
    </div>
  );
}

// Render the app
const root = createRoot(document.getElementById('root'));
root.render(<App />);