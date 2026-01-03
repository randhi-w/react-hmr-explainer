# Architecture Diagram: React HMR Explainer

## System Overview

```
┌─────────────────────────────────────────────────────────────────────────┐
│                         REACT HMR EXPLAINER                             │
│                     Real-time AI Code Explanations                      │
└─────────────────────────────────────────────────────────────────────────┘

    USER                 DEVELOPMENT ENVIRONMENT              AI SERVICE
     │                            │                               │
     │                            │                               │
     ▼                            ▼                               ▼
┌─────────┐              ┌──────────────┐               ┌─────────────┐
│ Browser │              │ Node.js      │               │   OpenAI    │
│         │◄────────────►│ Backend      │◄─────────────►│  GPT API    │
│ React   │  WebSocket   │              │  HTTPS        │             │
│ UI      │              │ • Watcher    │               │ gpt-3.5-    │
└─────────┘              │ • Webpack    │               │ turbo       │
                         └──────────────┘               └─────────────┘
```

## Detailed Component Architecture

```
┌────────────────────────────────────────────────────────────────────────────┐
│                           COMPONENT LAYER VIEW                             │
└────────────────────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────┐
│                          1. BROWSER LAYER                                   │
│ ┌─────────────────────────────────────────────────────────────────────────┐ │
│ │  React Application (http://localhost:3000)                              │ │
│ │                                                                          │ │
│ │  ┌──────────────────────────────────────────────────────────────────┐  │ │
│ │  │ Main UI (public/app.js)                                          │  │ │
│ │  │                                                                   │  │ │
│ │  │  ┌────────────────┐  ┌────────────────┐  ┌─────────────────┐   │  │ │
│ │  │  │ Counter        │  │ TodoList       │  │ DataFetcher     │   │  │ │
│ │  │  │ Component      │  │ Component      │  │ Component       │   │  │ │
│ │  │  └────────────────┘  └────────────────┘  └─────────────────┘   │  │ │
│ │  │                                                                   │  │ │
│ │  │  ┌────────────────────────────────────────────────────────────┐ │  │ │
│ │  │  │  Explanation Sidebar (ExplanationSidebar component)       │ │  │ │
│ │  │  │                                                            │ │  │ │
│ │  │  │  • WebSocket Client (ws://localhost:3000/ws)             │ │  │ │
│ │  │  │  • Receives explanation messages                         │ │  │ │
│ │  │  │  • Renders cards with:                                   │ │  │ │
│ │  │  │    - File name & badge                                   │ │  │ │
│ │  │  │    - Summary & details                                   │ │  │ │
│ │  │  │    - HMR context info                                    │ │  │ │
│ │  │  │    - Timestamp                                           │ │  │ │
│ │  │  └────────────────────────────────────────────────────────────┘ │  │ │
│ │  └──────────────────────────────────────────────────────────────────┘  │ │
│ └─────────────────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────────────┘
                                     │ ▲
                                     │ │ WebSocket (explanations)
                                     ▼ │
┌─────────────────────────────────────────────────────────────────────────────┐
│                    2. WEBPACK DEV SERVER LAYER                              │
│ ┌─────────────────────────────────────────────────────────────────────────┐ │
│ │  webpack-dev-server (Port 3000)                                         │ │
│ │                                                                          │ │
│ │  ┌────────────────────────────────────────────────────────────────┐    │ │
│ │  │ Configuration (webpack.config.js)                              │    │ │
│ │  │                                                                 │    │ │
│ │  │  • mode: 'development'                                         │    │ │
│ │  │  • entry: './public/app.js'                                    │    │ │
│ │  │  • hot: true (HMR enabled)                                     │    │ │
│ │  │                                                                 │    │ │
│ │  │  Plugins:                                                       │    │ │
│ │  │  ┌──────────────────────────────────────────────────┐         │    │ │
│ │  │  │ HMRContextInjectorPlugin                          │         │    │ │
│ │  │  │  • Hooks into compilation lifecycle              │         │    │ │
│ │  │  │  • Captures module graph                         │         │    │ │
│ │  │  │  • Sends HMR context via WebSocket (port 8080)   │────┐    │    │ │
│ │  │  └──────────────────────────────────────────────────┘    │    │    │ │
│ │  └────────────────────────────────────────────────────────────────┘    │ │
│ │                                                              │          │ │
│ │  ┌────────────────────────────────────────────────────────────────┐    │ │
│ │  │ setupMiddlewares (Custom middleware)                           │    │ │
│ │  │                                                                 │    │ │
│ │  │  POST /api/explanation:                                        │    │ │
│ │  │  1. Parse JSON body (custom body parser)                       │    │ │
│ │  │  2. Extract explanation data                                   │    │ │
│ │  │  3. Broadcast to all WebSocket clients                         │    │ │
│ │  │  4. Respond with { success: true }                             │    │ │
│ │  └────────────────────────────────────────────────────────────────┘    │ │
│ └─────────────────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────────────┘
           ▲                                    │
           │ HTTP POST                          │ WebSocket
           │ /api/explanation                   │ (HMR context)
           │                                    ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                    3. FILE WATCHER LAYER                                    │
│ ┌─────────────────────────────────────────────────────────────────────────┐ │
│ │  Enhanced Watcher (enhanced-watcher.js)                                 │ │
│ │                                                                          │ │
│ │  ┌────────────────────────────────────────────────────────────────┐    │ │
│ │  │ File Monitoring (Chokidar)                                     │    │ │
│ │  │  • Watches: demo-app/*.{js,jsx,ts,tsx}                        │    │ │
│ │  │  • Events: 'add', 'change'                                     │    │ │
│ │  │  • Generates diffs (old vs new content)                        │    │ │
│ │  └────────────────────────────────────────────────────────────────┘    │ │
│ │                           ↓                                              │ │
│ │  ┌────────────────────────────────────────────────────────────────┐    │ │
│ │  │ Change Classifier                                              │    │ │
│ │  │                                                                 │    │ │
│ │  │  Trivial Patterns:          Significant Patterns:              │    │ │
│ │  │  • Comments (//)            • useState, useEffect              │    │ │
│ │  │  • Whitespace               • async, await, Promise            │    │ │
│ │  │  • className, style         • dispatch, reducer                │    │ │
│ │  │                                                                 │    │ │
│ │  │  Decision:                                                      │    │ │
│ │  │  • Trivial → SKIP (no API call)                               │    │ │
│ │  │  • Significant → PROCESS                                       │    │ │
│ │  │  • Moderate → PROCESS                                          │    │ │
│ │  └────────────────────────────────────────────────────────────────┘    │ │
│ │                           ↓                                              │ │
│ │  ┌────────────────────────────────────────────────────────────────┐    │ │
│ │  │ HMR Context Receiver (WebSocket Server on port 8080)          │    │ │
│ │  │                                                                 │    │ │
│ │  │  Receives from HMR Plugin:                                     │    │ │
│ │  │  • moduleId, dependencies, dependents                          │    │ │
│ │  │  • componentInfo (isComponent, hooks, stateVariables)          │    │ │
│ │  │  • hot reload status                                           │    │ │
│ │  │                                                                 │    │ │
│ │  │  Stores in: hmrContextCache Map                                │    │ │
│ │  └────────────────────────────────────────────────────────────────┘    │ │
│ │                           ↓                                              │ │
│ │  ┌────────────────────────────────────────────────────────────────┐    │ │
│ │  │ Explanation Generator                                          │    │ │
│ │  │                                                                 │    │ │
│ │  │  Combines:                                                      │    │ │
│ │  │  • File diff (from Chokidar)                                   │    │ │
│ │  │  • HMR context (from WebSocket)                                │    │ │
│ │  │  • React analysis (hooks, state, props)                        │    │ │
│ │  │                                                                 │    │ │
│ │  │  Constructs prompt for OpenAI:                                 │    │ │
│ │  │  "You are analyzing a React code change.                       │    │ │
│ │  │   File: Counter.jsx                                            │    │ │
│ │  │   HMR Context: module has 2 dependencies, 1 dependent          │    │ │
│ │  │   Hooks: useState, useEffect                                   │    │ │
│ │  │   Diff: [shows actual code changes]                            │    │ │
│ │  │   Provide detailed analysis in JSON format..."                 │    │ │
│ │  └────────────────────────────────────────────────────────────────┘    │ │
│ │                           ↓                                              │ │
│ │  ┌────────────────────────────────────────────────────────────────┐    │ │
│ │  │ Explanation Sender                                             │    │ │
│ │  │                                                                 │    │ │
│ │  │  HTTP POST to: http://localhost:3000/api/explanation           │    │ │
│ │  │                                                                 │    │ │
│ │  │  Payload: {                                                     │    │ │
│ │  │    file: 'Counter.jsx',                                        │    │ │
│ │  │    changeType: 'significant',                                  │    │ │
│ │  │    explanation: { summary, details, suggestions },             │    │ │
│ │  │    hmrContext: { dependencies, dependents, hot },              │    │ │
│ │  │    timestamp: '2024-01-04T...'                                 │    │ │
│ │  │  }                                                              │    │ │
│ │  └────────────────────────────────────────────────────────────────┘    │ │
│ └─────────────────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────────────┘
                                     ↓ ▲
                                     │ │ HTTPS
                                     │ │ API Calls
                                     ▼ │
┌─────────────────────────────────────────────────────────────────────────────┐
│                      4. AI SERVICE LAYER                                    │
│ ┌─────────────────────────────────────────────────────────────────────────┐ │
│ │  OpenAI Explainer (openai-llm-explainer.js)                             │ │
│ │                                                                          │ │
│ │  ┌────────────────────────────────────────────────────────────────┐    │ │
│ │  │ Cost Management (CostAwareOpenAIExplainer)                     │    │ │
│ │  │                                                                 │    │ │
│ │  │  Rate Limiting:                                                │    │ │
│ │  │  • maxCallsPerHour: 60                                         │    │ │
│ │  │  • Tracks: callHistory Map<hour, count>                        │    │ │
│ │  │                                                                 │    │ │
│ │  │  Budget Control:                                               │    │ │
│ │  │  • maxDailyCost: $5.00                                         │    │ │
│ │  │  • Tracks: costHistory Map<day, totalCost>                     │    │ │
│ │  │                                                                 │    │ │
│ │  │  Automatic Cleanup:                                            │    │ │
│ │  │  • Removes data older than 1 hour/day                          │    │ │
│ │  └────────────────────────────────────────────────────────────────┘    │ │
│ │                           ↓                                              │ │
│ │  ┌────────────────────────────────────────────────────────────────┐    │ │
│ │  │ OpenAI API Client (openai npm package)                         │    │ │
│ │  │                                                                 │    │ │
│ │  │  Configuration:                                                │    │ │
│ │  │  • Model: gpt-3.5-turbo (default)                             │    │ │
│ │  │  • Temperature: 0.7                                            │    │ │
│ │  │  • Max tokens: 1000                                            │    │ │
│ │  │  • API Key: from .env file                                     │    │ │
│ │  │                                                                 │    │ │
│ │  │  Request Format:                                               │    │ │
│ │  │  messages: [                                                   │    │ │
│ │  │    { role: 'user', content: [enriched prompt] }               │    │ │
│ │  │  ]                                                              │    │ │
│ │  │                                                                 │    │ │
│ │  │  Response Format (JSON):                                       │    │ │
│ │  │  {                                                              │    │ │
│ │  │    summary: "Brief explanation",                               │    │ │
│ │  │    details: ["Point 1", "Point 2", ...],                      │    │ │
│ │  │    severity: "info"|"warning"|"error",                         │    │ │
│ │  │    suggestions: ["Fix 1", "Fix 2", ...]                       │    │ │
│ │  │  }                                                              │    │ │
│ │  └────────────────────────────────────────────────────────────────┘    │ │
│ │                           ↓                                              │ │
│ │  ┌────────────────────────────────────────────────────────────────┐    │ │
│ │  │ OpenAI API (External Service)                                  │    │ │
│ │  │                                                                 │    │ │
│ │  │  • Endpoint: https://api.openai.com/v1/chat/completions       │    │ │
│ │  │  • Model: gpt-3.5-turbo                                        │    │ │
│ │  │  • Latency: ~1-3 seconds                                       │    │ │
│ │  │  • Pricing:                                                     │    │ │
│ │  │    - Input: $0.0005 / 1K tokens                                │    │ │
│ │  │    - Output: $0.0015 / 1K tokens                               │    │ │
│ │  └────────────────────────────────────────────────────────────────┘    │ │
│ └─────────────────────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────────────────────┘
```

## Sequence Diagram

```
┌──────────────────────────────────────────────────────────────────────────────┐
│                    TYPICAL INTERACTION SEQUENCE                              │
└──────────────────────────────────────────────────────────────────────────────┘

Developer    File          Webpack       HMR           Enhanced      OpenAI    Browser
   │         System        Dev Server    Plugin        Watcher       API       Client
   │            │              │            │              │           │          │
   │ Edit       │              │            │              │           │          │
   │ Counter.jsx│              │            │              │           │          │
   │───────────>│              │            │              │           │          │
   │            │              │            │              │           │          │
   │            │ File Change  │            │              │           │          │
   │            │──────────────>            │              │           │          │
   │            │              │            │              │           │          │
   │            │              │ Compilation│              │           │          │
   │            │              │  Started   │              │           │          │
   │            │              │───────────>│              │           │          │
   │            │              │            │              │           │          │
   │            │              │            │ Extract      │           │          │
   │            │              │            │ Module Graph │           │          │
   │            │              │            │──────┐       │           │          │
   │            │              │            │      │       │           │          │
   │            │              │            │<─────┘       │           │          │
   │            │              │            │              │           │          │
   │            │              │            │ Send HMR     │           │          │
   │            │              │            │ Context      │           │          │
   │            │              │            │ (WebSocket   │           │          │
   │            │              │            │  port 8080)  │           │          │
   │            │              │            │──────────────>           │          │
   │            │              │            │              │           │          │
   │            │ Detect       │            │              │           │          │
   │            │ Change       │            │              │           │          │
   │            │ (Chokidar)   │            │              │           │          │
   │            │──────────────────────────────────────────>           │          │
   │            │              │            │              │           │          │
   │            │              │            │              │ Generate  │          │
   │            │              │            │              │ Diff      │          │
   │            │              │            │              │───┐       │          │
   │            │              │            │              │   │       │          │
   │            │              │            │              │<──┘       │          │
   │            │              │            │              │           │          │
   │            │              │            │              │ Classify  │          │
   │            │              │            │              │ Change    │          │
   │            │              │            │              │───┐       │          │
   │            │              │            │              │   │       │          │
   │            │              │            │              │<──┘       │          │
   │            │              │            │              │           │          │
   │            │              │            │              │ [If Significant]     │
   │            │              │            │              │           │          │
   │            │              │            │              │ Construct │          │
   │            │              │            │              │ Prompt    │          │
   │            │              │            │              │ with HMR  │          │
   │            │              │            │              │ Context   │          │
   │            │              │            │              │───┐       │          │
   │            │              │            │              │   │       │          │
   │            │              │            │              │<──┘       │          │
   │            │              │            │              │           │          │
   │            │              │            │              │ API Call  │          │
   │            │              │            │              │ (HTTPS)   │          │
   │            │              │            │              │──────────>│          │
   │            │              │            │              │           │          │
   │            │              │            │              │           │ Process  │
   │            │              │            │              │           │ ~1-3s    │
   │            │              │            │              │           │──┐       │
   │            │              │            │              │           │  │       │
   │            │              │            │              │           │<─┘       │
   │            │              │            │              │           │          │
   │            │              │            │              │ Response  │          │
   │            │              │            │              │ (JSON)    │          │
   │            │              │            │              │<──────────│          │
   │            │              │            │              │           │          │
   │            │              │            │              │ HTTP POST │          │
   │            │              │            │              │ /api/     │          │
   │            │              │            │              │ explanation│         │
   │            │              │            │              │──────────>│          │
   │            │              │            │              │           │          │
   │            │              │ Parse JSON Body          │           │          │
   │            │              │ & Broadcast              │           │          │
   │            │              │ (WebSocket)              │           │          │
   │            │              │────────────────────────────────────────────────>│
   │            │              │            │              │           │          │
   │            │              │            │              │           │          │ Render
   │            │              │            │              │           │          │ in
   │            │              │            │              │           │          │ Sidebar
   │            │              │            │              │           │          │───┐
   │            │              │            │              │           │          │   │
   │            │              │            │              │           │          │<──┘
   │            │              │            │              │           │          │
   │<──────────────────────────────────────────────────────────────────────────────┘
   │ See Explanation in Browser
   │
```

## Data Structures

### HMR Context Message
```javascript
{
  type: 'hmr-update',
  file: 'Counter.jsx',
  fullPath: '/Users/.../demo-app/Counter.jsx',
  moduleId: './src/components/Counter.jsx',
  hot: true,
  dependencies: ['react', 'useState', 'useEffect'],
  dependents: ['App.jsx'],
  componentInfo: {
    isComponent: true,
    hooks: ['useState', 'useEffect'],
    stateVariables: ['count', 'isEven']
  },
  timestamp: 1704398400000
}
```

### Explanation Message
```javascript
{
  type: 'explanation',
  file: 'Counter.jsx',
  fullPath: '/Users/.../demo-app/Counter.jsx',
  changeType: 'significant',
  classification: {
    type: 'significant',
    reason: 'Contains React hooks, state management'
  },
  explanation: {
    summary: 'useEffect dependency array modified',
    details: [
      'Missing dependency: count',
      'Effect won\'t re-run when count changes',
      'May cause stale closures'
    ],
    severity: 'warning',
    suggestions: [
      'Add count to dependency array',
      'Use useCallback for event handlers'
    ]
  },
  hmrContext: { /* HMR context from above */ },
  diff: '--- before\n+++ after\n...',
  timestamp: '2024-01-04T12:00:00.000Z'
}
```

## Network Topology

```
Port 8080: WebSocket Server (Enhanced Watcher)
    ↑
    │ HMR Context Messages
    │
    └──── HMR Context Injector Plugin (in Webpack process)

Port 3000: Webpack Dev Server
    ↑
    │ HTTP POST /api/explanation
    │
    └──── Enhanced Watcher

Port 3000: WebSocket Client (Browser)
    ↑
    │ Explanation Broadcasts
    │
    └──── Webpack Dev Server WebSocket

External: OpenAI API (HTTPS)
    ↑
    │ Chat Completion Requests
    │
    └──── OpenAI Explainer (in Watcher process)
```

## File Organization

```
project-root/
│
├── demo-app/                    # React components to monitor
│   ├── Counter.jsx
│   ├── TodoList.jsx
│   └── DataFetcher.jsx
│
├── public/                      # Frontend entry point
│   ├── index.html              # Minimal HTML template
│   └── app.js                  # React app with sidebar
│
├── enhanced-watcher.js         # Main orchestrator
│   ├── File monitoring (Chokidar)
│   ├── Change classification
│   ├── HMR context receiver (WebSocket server)
│   ├── Explanation generator
│   └── HTTP client
│
├── hmr-context-injector.js     # Webpack plugin
│   ├── Compilation hooks
│   ├── Module graph extraction
│   ├── React pattern detection
│   └── WebSocket client
│
├── openai-llm-explainer.js     # AI integration
│   ├── OpenAI API client
│   ├── Cost tracking
│   ├── Rate limiting
│   └── Budget enforcement
│
├── webpack.config.js           # Build configuration
│   ├── Entry/output
│   ├── Babel loader
│   ├── HMR plugin registration
│   └── Dev server middleware
│
├── .env                        # API key storage
├── .babelrc                    # Babel presets
├── package.json                # Dependencies
└── startup.sh                  # Startup script
```

## Technology Dependencies

```
Runtime Layer:
├── Node.js v16+ (JavaScript runtime)
└── Modern Browser (Chrome/Firefox/Safari)

Backend Dependencies:
├── chokidar v3.5.3 (File watching)
├── diff v5.1.0 (Diff generation)
├── ws v8.14.2 (WebSocket server/client)
├── openai v4.20.0 (OpenAI SDK)
└── dotenv v16.3.1 (Environment config)

Frontend Dependencies:
├── react v18.2.0 (UI framework)
└── react-dom v18.2.0 (DOM rendering)

Build Dependencies:
├── webpack v5.89.0 (Module bundler)
├── webpack-dev-server v4.15.1 (Dev server)
├── @babel/core v7.23.0 (Transpiler)
├── @babel/preset-react v7.22.0 (JSX support)
└── html-webpack-plugin v5.5.3 (HTML generation)
```

---

## Mermaid Diagrams

### Component Diagram
\`\`\`mermaid
graph TB
    User[👤 Developer] --> Browser[🌐 Browser React UI]
    Browser <-->|WebSocket| WDS[⚙️ Webpack Dev Server]
    
    User -->|Edits| Files[📁 demo-app/*.jsx]
    Files -->|Change Event| Watcher[🔍 Enhanced Watcher]
    Files -->|HMR Trigger| Webpack[📦 Webpack Compiler]
    
    Webpack --> HMRPlugin[🔌 HMR Context Plugin]
    HMRPlugin -->|WebSocket :8080| Watcher
    
    Watcher -->|Classify| Classifier{Significant?}
    Classifier -->|Yes| AI[🤖 OpenAI Explainer]
    Classifier -->|No| Skip[❌ Skip]
    
    AI -->|HTTPS| OpenAI[☁️ OpenAI API]
    OpenAI -->|JSON| AI
    
    AI -->|HTTP POST| WDS
    WDS -->|Broadcast| Browser
    
    Browser -->|Display| Sidebar[📊 Explanation Sidebar]
\`\`\`

### Sequence Diagram
\`\`\`mermaid
sequenceDiagram
    participant Dev as Developer
    participant FS as File System
    participant WP as Webpack
    participant HMR as HMR Plugin
    participant Watch as Enhanced Watcher
    participant AI as OpenAI API
    participant WDS as Dev Server
    participant Browser as Browser

    Dev->>FS: Edit Counter.jsx
    FS->>WP: File change detected
    WP->>HMR: Compilation started
    HMR->>HMR: Extract module graph
    HMR->>Watch: Send HMR context (WS :8080)
    
    FS->>Watch: File change (Chokidar)
    Watch->>Watch: Generate diff
    Watch->>Watch: Classify change
    
    alt Significant Change
        Watch->>Watch: Construct enriched prompt
        Watch->>AI: API request (HTTPS)
        AI-->>Watch: JSON explanation
        Watch->>WDS: POST /api/explanation
        WDS->>Browser: Broadcast via WebSocket
        Browser->>Browser: Render in sidebar
    end
\`\`\`

---

**Last Updated**: January 4, 2026  
**Version**: 1.0.0  
**Author**: React HMR Explainer Project