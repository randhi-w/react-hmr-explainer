// enhanced-watcher.js
// This version watches files AND connects to your React app's HMR to get context

require('dotenv').config();
const chokidar = require('chokidar');
const fs = require('fs');
const path = require('path');
const { createTwoFilesPatch } = require('diff');
const http = require('http');
const WebSocket = require('ws');
const { CostAwareOpenAIExplainer } = require('./real-llm-explainer');

// Store file contents for diff generation
const fileCache = new Map();
// Store HMR context received from the React app
const hmrContextCache = new Map();

// Simple change classifier
class ChangeClassifier {
  constructor() {
    this.significantPatterns = [
      /useState/,
      /useEffect/,
      /useCallback/,
      /useMemo/,
      /useContext/,
      /useReducer/,
      /async|await|Promise/,
      /fetch|axios/,
      /\[.*\]/,
      /setState/,
      /dispatch/,
      /reducer/,
      /createContext/,
      /Provider/
    ];

    this.trivialPatterns = [
      /^\s*\/\//,
      /^\s*\/\*/,
      /^\s*\*\//,
      /^\s*$/,
      /^\s+$/,
      /className=/,
      /style=/
    ];
  }

  classify(diff, filename) {
    const lines = diff.split('\n').filter(line => 
      line.startsWith('+') || line.startsWith('-')
    );

    const changedLines = lines.map(line => line.substring(1));

    const allTrivial = changedLines.every(line => 
      this.trivialPatterns.some(pattern => pattern.test(line))
    );

    if (allTrivial) {
      return { type: 'trivial', reason: 'Only formatting or comment changes' };
    }

    const hasSignificantChange = changedLines.some(line =>
      this.significantPatterns.some(pattern => pattern.test(line))
    );

    if (hasSignificantChange) {
      return { 
        type: 'significant', 
        reason: 'Contains React hooks, state management, or async operations'
      };
    }

    return { 
      type: 'moderate', 
      reason: 'General code changes that may affect behavior'
    };
  }
}

// Enhanced watcher with HMR context
class EnhancedCodeWatcher {
  constructor(watchPath) {
    this.watchPath = watchPath;
    this.classifier = new ChangeClassifier();
    
    this.explainer = new CostAwareOpenAIExplainer(process.env.OPENAI_API_KEY, {
      maxCallsPerHour: 60,
      maxDailyCost: 5.0
    });
    
    this.processedFiles = new Set();
    
    // WebSocket server to receive HMR context from React app
    this.setupHMRContextReceiver();
  }

  // Setup WebSocket server to receive HMR context from React app
  setupHMRContextReceiver() {
    const wss = new WebSocket.Server({ port: 8080 });
    
    wss.on('connection', (ws) => {
      console.log('✅ React app connected - HMR context receiver ready');
      
      ws.on('message', (message) => {
        try {
          const data = JSON.parse(message);
          
          if (data.type === 'hmr-update') {
            console.log(`📨 Received HMR context for: ${data.file}`);
            
            // Store HMR context
            hmrContextCache.set(data.file, {
              moduleId: data.moduleId,
              dependencies: data.dependencies || [],
              dependents: data.dependents || [],
              hot: data.hot || false,
              timestamp: Date.now(),
              componentInfo: data.componentInfo || {}
            });
            
            console.log('  Module ID:', data.moduleId);
            console.log('  Dependencies:', data.dependencies?.length || 0);
            console.log('  Dependents:', data.dependents?.length || 0);
          }
        } catch (error) {
          console.error('Error processing HMR context:', error);
        }
      });
      
      ws.on('close', () => {
        console.log('⚠️  React app disconnected');
      });
    });
    
    console.log('🔌 HMR context receiver listening on ws://localhost:8080');
  }

  start() {
    const watcher = chokidar.watch(this.watchPath, {
      ignored: /(^|[\/\\])\../,
      persistent: true,
      ignoreInitial: false
    });

    watcher
      .on('add', (filepath) => this.handleFileChange(filepath, 'added'))
      .on('change', (filepath) => this.handleFileChange(filepath, 'changed'))
      .on('ready', () => {
        console.log('✅ File watcher ready. Watching for changes...');
        console.log(`📂 Watching: ${this.watchPath}`);
        console.log(`🤖 Using OpenAI model: ${this.explainer.model}`);
      });
  }

  async handleFileChange(filepath, changeType) {
    if (!/\.(js|jsx|ts|tsx)$/.test(filepath)) {
      return;
    }

    try {
      const content = fs.readFileSync(filepath, 'utf8');
      const oldContent = fileCache.get(filepath) || '';

      if (changeType === 'changed' && oldContent) {
        // Generate diff
        const diff = createTwoFilesPatch(
          filepath,
          filepath,
          oldContent,
          content,
          'before',
          'after'
        );

        // Get HMR context if available
        const filename = path.basename(filepath);
        const hmrContext = hmrContextCache.get(filename) || null;

        // Classify the change
        const classification = this.classifier.classify(diff, filepath);
        
        console.log(`\n${'='.repeat(60)}`);
        console.log(`📝 Change Detected`);
        console.log(`${'='.repeat(60)}`);
        console.log(`File: ${filepath}`);
        console.log(`Type: ${classification.type}`);
        console.log(`Reason: ${classification.reason}`);
        
        if (hmrContext) {
          console.log(`\n🔥 HMR Context Available:`);
          console.log(`  Module: ${hmrContext.moduleId}`);
          console.log(`  Hot: ${hmrContext.hot}`);
          console.log(`  Dependencies: ${hmrContext.dependencies.length}`);
          console.log(`  Dependents: ${hmrContext.dependents.length}`);
        } else {
          console.log(`\n⚠️  No HMR context (file-only analysis)`);
        }

        // Generate explanation with both file diff AND HMR context
        if (classification.type !== 'trivial') {
          console.log('\n🤖 Generating AI explanation...');
          
          const stats = this.explainer.getStats();
          console.log(`💰 Budget: ${stats.remainingCalls} calls left, $${stats.remainingBudget.toFixed(2)} remaining`);
          
          const explanation = await this.generateEnhancedExplanation(
            filepath,
            diff,
            classification,
            hmrContext,
            content
          );

          this.sendExplanation({
            file: filename,
            fullPath: filepath,
            changeType: classification.type,
            diff: diff.split('\n').slice(0, 20).join('\n'),
            explanation,
            hmrContext,
            timestamp: new Date().toISOString()
          });
        } else {
          console.log('✓ Trivial change - no LLM explanation needed');
        }
      }

      fileCache.set(filepath, content);
    } catch (error) {
      console.error('❌ Error processing file change:', error);
    }
  }

  async generateEnhancedExplanation(filepath, diff, classification, hmrContext, currentContent) {
    // Extract React-specific information from the current file
    const reactInfo = this.analyzeReactCode(currentContent);
    
    // Build enhanced prompt with HMR context if available
    let prompt = `You are analyzing a React code change.

File: ${path.basename(filepath)}
Classification: ${classification.type}
Reason: ${classification.reason}

`;

    // Add HMR context if available
    if (hmrContext) {
      prompt += `HMR Context (from React Dev Server):
- Module ID: ${hmrContext.moduleId}
- Hot Reload Enabled: ${hmrContext.hot}
- Dependencies: ${hmrContext.dependencies.length} modules
- Dependent Modules: ${hmrContext.dependents.length} modules

`;

      if (hmrContext.dependencies.length > 0) {
        prompt += `Dependencies:\n${hmrContext.dependencies.slice(0, 5).map(d => `  - ${d}`).join('\n')}\n\n`;
      }

      if (hmrContext.dependents.length > 0) {
        prompt += `Dependent Modules:\n${hmrContext.dependents.slice(0, 5).map(d => `  - ${d}`).join('\n')}\n\n`;
      }
    }

    // Add React analysis
    if (reactInfo.isComponent) {
      prompt += `React Component Analysis:
- Is React Component: Yes
- Hooks Found: ${reactInfo.hooks.join(', ') || 'none'}
- State Variables: ${reactInfo.stateVars.join(', ') || 'none'}
- Props: ${reactInfo.props.join(', ') || 'none'}

`;
    }

    prompt += `Code Diff:
\`\`\`diff
${diff.split('\n').slice(0, 30).join('\n')}
\`\`\`

Provide a detailed analysis in JSON format:
{
  "summary": "Brief one-line summary",
  "details": [
    "Key implication 1",
    "Key implication 2",
    "..."
  ],
  "severity": "info" or "warning" or "error",
  "hmrImpact": {
    "affectedModules": number,
    "statePreservation": "preserved" or "lost" or "unknown",
    "performanceImpact": "low" or "medium" or "high"
  },
  "suggestions": [
    "Recommendation 1",
    "..."
  ]
}

Focus on:
1. Behavioral changes (not just syntax)
2. How HMR will handle this update${hmrContext ? ' (using the HMR context provided)' : ''}
3. Which ${hmrContext ? 'dependent modules' : 'components'} might be affected
4. Performance implications
5. Potential bugs or anti-patterns`;

    // Call LLM with enhanced prompt
    const explanation = await this.explainer.explain(
      prompt,
      path.basename(filepath),
      classification
    );

    return explanation;
  }

  analyzeReactCode(code) {
    const info = {
      isComponent: false,
      hooks: [],
      stateVars: [],
      props: []
    };

    // Check if it's a React component
    info.isComponent = /export\s+(default\s+)?function\s+\w+/.test(code) ||
                       /export\s+default\s+class\s+\w+\s+extends/.test(code) ||
                       (/const\s+\w+\s*=\s*\([^)]*\)\s*=>/.test(code) && /return\s*\(?\s*</.test(code));

    // Extract hooks
    const hookMatches = code.matchAll(/use(State|Effect|Context|Reducer|Callback|Memo|Ref|LayoutEffect)/g);
    for (const match of hookMatches) {
      if (!info.hooks.includes(match[0])) {
        info.hooks.push(match[0]);
      }
    }

    // Extract state variables
    const stateMatches = code.matchAll(/const\s+\[(\w+),\s*set\w+\]\s*=\s*useState/g);
    for (const match of stateMatches) {
      info.stateVars.push(match[1]);
    }

    // Extract props
    const propsMatch = code.match(/function\s+\w+\s*\(\s*\{\s*([^}]+)\s*\}/);
    if (propsMatch) {
      info.props = propsMatch[1].split(',').map(p => p.trim()).filter(Boolean);
    }

    return info;
  }

  sendExplanation(data) {
    const postData = JSON.stringify(data);
    
    const options = {
      hostname: 'localhost',
      port: 3000,
      path: '/api/explanation',
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Content-Length': Buffer.byteLength(postData)
      }
    };

    const req = http.request(options, (res) => {
      if (res.statusCode === 200) {
        console.log('✅ Explanation sent to dev server');
      } else {
        console.log(`⚠️  Server responded with status: ${res.statusCode}`);
      }
    });

    req.on('error', (error) => {
      console.error('❌ Error sending explanation:', error.message);
    });

    req.write(postData);
    req.end();
  }
}

// Start watching
const watchPath = path.join(__dirname, 'demo-app');
const watcher = new EnhancedCodeWatcher(watchPath);
watcher.start();

console.log(`
${'='.repeat(60)}
🚀 Enhanced React Code Watcher Started
${'='.repeat(60)}

Features:
  ✅ File change detection
  ✅ HMR context receiver (ws://localhost:8080)
  ✅ AI-powered explanations
  ✅ Cost tracking

Waiting for:
  📁 File changes in: ${watchPath}
  🔥 HMR updates from React app

To connect your React app, add this to your component:
  // In your React component
  useEffect(() => {
    if (module.hot) {
      const ws = new WebSocket('ws://localhost:8080');
      ws.onopen = () => {
        ws.send(JSON.stringify({
          type: 'hmr-update',
          file: 'YourComponent.jsx',
          moduleId: module.id,
          hot: true,
          // Add more context...
        }));
      };
    }
  }, []);

${'='.repeat(60)}
`);