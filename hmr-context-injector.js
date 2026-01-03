// hmr-context-injector.js
// Webpack plugin that automatically sends HMR context without modifying components

const WebSocket = require('ws');

class HMRContextInjectorPlugin {
  constructor(options = {}) {
    this.watcherPort = options.watcherPort || 8080;
    this.verbose = options.verbose || false;
    this.ws = null;
    this.moduleGraph = new Map();
  }

  apply(compiler) {
    const pluginName = 'HMRContextInjectorPlugin';

    // Connect to the watcher's WebSocket server
    this.connectToWatcher();

    // Track module graph during compilation
    compiler.hooks.compilation.tap(pluginName, (compilation) => {
      
      // Track modules as they're built
      compilation.hooks.buildModule.tap(pluginName, (module) => {
        if (module.resource && /\.(jsx?|tsx?)$/.test(module.resource)) {
          this.trackModule(module);
        }
      });

      // When compilation is done, update our module graph
      compilation.hooks.finishModules.tap(pluginName, (modules) => {
        this.updateModuleGraph(modules, compilation);
      });
    });

    // Hook into webpack-dev-server to detect HMR updates
    compiler.hooks.done.tap(pluginName, (stats) => {
      const info = stats.toJson({
        all: false,
        modules: true,
        hash: true
      });

      // Detect which modules were updated
      if (stats.compilation.modifiedFiles) {
        stats.compilation.modifiedFiles.forEach((file) => {
          this.sendHMRContext(file, stats.compilation);
        });
      }
    });

    if (this.verbose) {
      console.log('✅ HMR Context Injector Plugin initialized');
    }
  }

  connectToWatcher() {
    try {
      this.ws = new WebSocket(`ws://localhost:${this.watcherPort}`);
      
      this.ws.on('open', () => {
        console.log(`✅ Connected to watcher on port ${this.watcherPort}`);
      });

      this.ws.on('error', (error) => {
        if (this.verbose) {
          console.log(`⚠️  Watcher not available on port ${this.watcherPort}`);
        }
      });

      this.ws.on('close', () => {
        if (this.verbose) {
          console.log('🔌 Disconnected from watcher');
        }
        // Reconnect after 3 seconds
        setTimeout(() => this.connectToWatcher(), 3000);
      });
    } catch (error) {
      if (this.verbose) {
        console.error('Error connecting to watcher:', error);
      }
    }
  }

  trackModule(module) {
    if (!module.resource) return;

    const moduleInfo = {
      resource: module.resource,
      dependencies: [],
      dependents: [],
      hot: !!module.hot,
      type: module.type
    };

    this.moduleGraph.set(module.resource, moduleInfo);
  }

  updateModuleGraph(modules, compilation) {
    // Build dependency relationships using new Webpack 5 API
    modules.forEach((module) => {
      if (!module.resource || !/\.(jsx?|tsx?)$/.test(module.resource)) {
        return;
      }

      const moduleInfo = this.moduleGraph.get(module.resource) || {
        resource: module.resource,
        dependencies: [],
        dependents: [],
        hot: !!module.hot
      };

      // Get dependencies using Webpack 5 ModuleGraph API
      if (module.dependencies && compilation && compilation.moduleGraph) {
        moduleInfo.dependencies = [];
        module.dependencies.forEach(dep => {
          try {
            const depModule = compilation.moduleGraph.getModule(dep);
            if (depModule && depModule.resource) {
              moduleInfo.dependencies.push(depModule.resource);
            }
          } catch (e) {
            // Ignore errors accessing module graph
          }
        });
      }

      this.moduleGraph.set(module.resource, moduleInfo);
    });

    // Build reverse dependencies (dependents)
    this.moduleGraph.forEach((info, path) => {
      info.dependencies.forEach(depPath => {
        const depInfo = this.moduleGraph.get(depPath);
        if (depInfo && !depInfo.dependents.includes(path)) {
          depInfo.dependents.push(path);
        }
      });
    });
  }

  sendHMRContext(file, compilation) {
    if (!this.ws || this.ws.readyState !== WebSocket.OPEN) {
      return;
    }

    const moduleInfo = this.moduleGraph.get(file);
    if (!moduleInfo) {
      if (this.verbose) {
        console.log(`⚠️  No module info for ${file}`);
      }
      return;
    }

    // Build HMR context without using deprecated module.id
    const context = {
      type: 'hmr-update',
      file: file.split('/').pop(),
      fullPath: file,
      moduleId: file, // Use file path as ID instead of module.id
      hot: moduleInfo.hot,
      dependencies: moduleInfo.dependencies.map(d => d.split('/').pop()),
      dependents: moduleInfo.dependents.map(d => d.split('/').pop()),
      timestamp: Date.now()
    };

    // Analyze if it's a React component
    try {
      const fs = require('fs');
      const content = fs.readFileSync(file, 'utf8');
      context.componentInfo = this.analyzeReactComponent(content);
    } catch (error) {
      // Ignore errors reading file
    }

    // Send to watcher
    try {
      this.ws.send(JSON.stringify(context));
      if (this.verbose) {
        console.log(`📤 Sent HMR context for ${context.file}`);
      }
    } catch (error) {
      if (this.verbose) {
        console.error('Error sending HMR context:', error);
      }
    }
  }

  analyzeReactComponent(code) {
    return {
      isComponent: /export\s+(default\s+)?function\s+\w+/.test(code) ||
                   /export\s+default\s+class\s+\w+\s+extends/.test(code),
      hooks: this.extractHooks(code),
      stateVariables: this.extractStateVars(code)
    };
  }

  extractHooks(code) {
    const hooks = [];
    const hookPattern = /use(State|Effect|Context|Reducer|Callback|Memo|Ref|LayoutEffect)/g;
    let match;
    
    while ((match = hookPattern.exec(code)) !== null) {
      if (!hooks.includes(match[0])) {
        hooks.push(match[0]);
      }
    }
    
    return hooks;
  }

  extractStateVars(code) {
    const states = [];
    const statePattern = /const\s+\[(\w+),\s*set\w+\]\s*=\s*useState/g;
    let match;
    
    while ((match = statePattern.exec(code)) !== null) {
      states.push(match[1]);
    }
    
    return states;
  }
}

module.exports = HMRContextInjectorPlugin;