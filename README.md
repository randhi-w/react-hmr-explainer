# React HMR Explainer

> AI-powered code explanations during React Hot Module Replacement (HMR) updates

An intelligent development tool that provides real-time, context-aware AI explanations when you edit React components. By integrating with Webpack's HMR system, it captures rich module graph data and uses OpenAI's GPT models to explain the implications of your code changes.

![License](https://img.shields.io/badge/license-MIT-blue.svg)
![Node](https://img.shields.io/badge/node-%3E%3D16.0.0-brightgreen.svg)
![React](https://img.shields.io/badge/react-18.2.0-blue.svg)

## 🎯 Features

- **Real-time AI Explanations**: Get instant feedback on code changes using OpenAI GPT models
- **HMR Context Integration**: Captures module dependencies, component tree, and React-specific patterns
- **Smart Classification**: Automatically filters trivial changes (comments, formatting) to save API costs
- **Cost Controls**: Built-in rate limiting and budget management for OpenAI API calls
- **Zero Component Changes**: Webpack plugin automatically tracks all components - no manual instrumentation needed
- **Live Sidebar**: Beautiful UI showing explanations with severity indicators and HMR impact analysis

## 📸 How It Works

When you modify a React component:
1. **File watcher** detects the change and generates a diff
2. **Classifier** determines if change is significant (skips comments/formatting)
3. **HMR plugin** captures module graph context from Webpack
4. **OpenAI API** analyzes the change with full context
5. **Sidebar UI** displays explanation in real-time

## 🚀 Quick Start

### Prerequisites

- Node.js >= 16.0.0
- npm or yarn  
- OpenAI API key ([Get one here](https://platform.openai.com/api-keys))

### Installation

```bash
# Clone or download the project
cd your-project-directory

# Install dependencies
npm install

# Create .env file with your OpenAI API key
echo "OPENAI_API_KEY=sk-your-key-here" > .env
```

### Running the Application

**Option 1: Automated startup (recommended)**
```bash
chmod +x startup.sh
./startup.sh
```

**Option 2: Manual startup (two terminals)**
```bash
# Terminal 1: Start the watcher
node enhanced-watcher.js

# Terminal 2: Start webpack dev server
npm start
```

The application will open at `http://localhost:3000`

### Test the System

1. Edit `demo-app/Counter.jsx`
2. Change the `useEffect` dependency array:
   ```javascript
   // Before
   }, [count]);
   
   // After  
   }, []); // Missing dependency!
   ```
3. Save the file
4. Watch the explanation appear in the sidebar! 🎉

## 📁 Project Structure

```
react-hmr-explainer/
├── demo-app/                    # Demo React components
│   ├── Counter.jsx             # Simple counter with hooks
│   ├── TodoList.jsx            # Todo list with optimizations
│   └── DataFetcher.jsx         # Async data fetching component
├── public/
│   ├── index.html              # Minimal HTML template
│   └── app.js                  # Main React app entry point
├── enhanced-watcher.js         # File watcher + HMR context receiver
├── hmr-context-injector.js     # Webpack plugin for HMR tracking
├── real-llm-explainer.js       # OpenAI API integration
├── webpack.config.js           # Webpack configuration
├── .babelrc                    # Babel configuration
├── .env                        # Environment variables (API key)
├── package.json                # Dependencies and scripts
└── startup.sh                  # Automated startup script
```

## 🏗️ Architecture

See [ARCHITECTURE_DIAGRAM.md](./ARCHITECTURE_DIAGRAM.md) for detailed visual architecture.

### System Components

1. **File Watcher** - Monitors file changes, generates diffs, classifies changes
2. **HMR Context Injector** - Webpack plugin capturing module graph automatically
3. **OpenAI Explainer** - Cost-aware API wrapper with rate limiting
4. **React UI** - Real-time sidebar displaying AI analysis
5. **Webpack Dev Server** - HMR enabled, proxies WebSocket messages

### Data Flow

```
User Edit → File Watcher → Classifier → OpenAI API → WebSocket → Browser Sidebar
              ↓                           ↑
         File Diff                  HMR Context
                                 (from Webpack plugin)
```

## 🔧 Configuration

### OpenAI Model Selection

Edit `openai-llm-explainer.js`:

```javascript
constructor(apiKey, options = {}) {
  this.model = options.model || 'gpt-3.5-turbo'; // Change to 'gpt-4-turbo-preview'
}
```

**Available models:**
- `gpt-3.5-turbo` - Fast, cheap ($0.001-0.002/call)
- `gpt-4-turbo-preview` - Best quality ($0.02-0.04/call)

### Budget Controls

Edit `enhanced-watcher.js`:

```javascript
this.explainer = new CostAwareOpenAIExplainer(process.env.OPENAI_API_KEY, {
  maxCallsPerHour: 60,    // Maximum API calls per hour
  maxDailyCost: 5.0       // Maximum daily spend in USD
});
```

## 💰 Cost Estimates

### GPT-3.5-turbo (Default)
- Cost: ~$0.001-0.002 per explanation
- 60 calls/hour: ~$0.06-0.12/hour

### GPT-4-turbo-preview
- Cost: ~$0.02-0.04 per explanation
- 60 calls/hour: ~$1.20-2.40/hour

## 🧪 Testing

### Test the connection
```bash
./test-connection.sh
```

### Send a test explanation
```bash
node test-explanation.js
```

## 🐛 Troubleshooting

### "Watcher not available on port 8080"
Start `enhanced-watcher.js` first, then `npm start`

### No explanations appearing
1. Check `.env` has valid OpenAI API key
2. Verify both watcher and webpack are running
3. Check browser console for WebSocket connection
4. Ensure changes are "significant" (not just comments)

### "Quota exceeded"
Add credits at [platform.openai.com](https://platform.openai.com/account/billing)

## 📊 Performance

- File watcher overhead: ~1-2ms
- HMR plugin overhead: ~1-2ms  
- OpenAI API latency: ~1-3 seconds
- WebSocket latency: <10ms
- **Development only** - No production impact

## 🤝 Contributing

This is a research prototype exploring LLM-assisted development workflows. Contributions welcome!

### Ideas for improvement
- Support for Vite
- Batch explanation requests
- Caching of similar changes
- VS Code extension integration
- Support for other LLMs (Claude, local models)

## 📄 License

MIT License

## 🙏 Acknowledgments

- OpenAI for GPT API
- React team for Fast Refresh/HMR
- Webpack team for extensible plugin system

---

**Built for better developer experiences** ❤️