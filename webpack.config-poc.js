// webpack.config.js
// Simple webpack setup to bundle demo-app components

const path = require('path');
const HtmlWebpackPlugin = require('html-webpack-plugin');
const HMRContextInjectorPlugin = require('./hmr-context-injector');

module.exports = {
  mode: 'development',
  
  entry: './public/app.js',
  
  output: {
    filename: 'bundle.js',
    path: path.resolve(__dirname, 'dist'),
    clean: true
  },

  module: {
    rules: [
      {
        test: /\.(js|jsx)$/,
        exclude: /node_modules/,
        use: 'babel-loader'
      }
    ]
  },

  resolve: {
    extensions: ['.js', '.jsx']
  },

  plugins: [
    new HtmlWebpackPlugin({
      template: './public/index-minimal.html'
    }),
    
    new HMRContextInjectorPlugin({
      watcherPort: 8080,
      verbose: true
    })
  ],

  devServer: {
    hot: true,
    port: 3000,
    open: true,
    
    // Setup middleware for explanation endpoint
    setupMiddlewares: (middlewares, devServer) => {
      if (!devServer) {
        throw new Error('webpack-dev-server is not defined');
      }

      // Add JSON body parser
      devServer.app.use('/api/explanation', (req, res, next) => {
        let body = '';
        req.on('data', chunk => {
          body += chunk.toString();
        });
        req.on('end', () => {
          try {
            req.parsedBody = JSON.parse(body);
          } catch (e) {
            req.parsedBody = {};
          }
          next();
        });
      });

      // Endpoint to receive explanations from the watcher
      devServer.app.post('/api/explanation', (req, res) => {
        console.log('\n📨 Explanation received from watcher');
        
        const data = req.parsedBody;
        
        console.log('📦 Parsed data:', {
          file: data.file,
          changeType: data.changeType,
          hasExplanation: !!data.explanation,
          hasHMRContext: !!data.hmrContext
        });
        
        // Broadcast to WebSocket clients
        if (devServer.webSocketServer && devServer.webSocketServer.clients) {
          const clientCount = devServer.webSocketServer.clients.size;
          
          const message = JSON.stringify({
            type: 'explanation',
            file: data.file,
            fullPath: data.fullPath,
            changeType: data.changeType,
            classification: {
              type: data.changeType,
              reason: data.classification?.reason || 'Code change detected'
            },
            explanation: data.explanation,
            hmrContext: data.hmrContext,
            diff: data.diff,
            timestamp: data.timestamp
          });
          
          let sentCount = 0;
          devServer.webSocketServer.clients.forEach((client) => {
            if (client.readyState === 1) { // WebSocket.OPEN
              try {
                client.send(message);
                sentCount++;
              } catch (error) {
                console.error('Error sending to client:', error);
              }
            }
          });
          
          console.log(`✅ Broadcasted to ${sentCount}/${clientCount} client(s)`);
        } else {
          console.log('⚠️  No WebSocket server or clients');
        }
        
        res.json({ success: true });
      });

      return middlewares;
    },

    client: {
      webSocketURL: 'auto://0.0.0.0:0/ws',
      overlay: {
        errors: true,
        warnings: false
      }
    }
  },

  devtool: 'source-map'
};