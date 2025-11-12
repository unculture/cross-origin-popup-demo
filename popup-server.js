const express = require('express');
const path = require('path');

const app = express();
const PORT = 3001;

// Serve the popup HTML page
app.get('/', (req, res) => {
    res.send(`
<!DOCTYPE html>
<html>
<head>
  <title>Popup Window - Port ${PORT}</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      max-width: 600px;
      margin: 30px auto;
      padding: 20px;
      background: #f5f5f5;
    }
    .container {
      background: white;
      padding: 30px;
      border-radius: 10px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.1);
    }
    h1 { 
      color: #333; 
      font-size: 24px;
      border-bottom: 2px solid #007bff;
      padding-bottom: 10px;
    }
    button {
      background: #28a745;
      color: white;
      border: none;
      padding: 10px 20px;
      font-size: 16px;
      border-radius: 5px;
      cursor: pointer;
      margin: 10px 5px;
    }
    button:hover { background: #218838; }
    .message-log {
      background: #f8f9fa;
      border: 1px solid #dee2e6;
      border-radius: 5px;
      padding: 15px;
      margin-top: 20px;
      min-height: 200px;
      white-space: pre-wrap;
      font-family: 'Courier New', monospace;
      font-size: 14px;
    }
    .status {
      padding: 10px;
      margin: 10px 0;
      border-radius: 5px;
    }
    .error { background: #f8d7da; color: #721c24; }
    .success { background: #d4edda; color: #155724; }
    .info { background: #d1ecf1; color: #0c5460; }
    .warning { background: #fff3cd; color: #856404; }
  </style>
</head>
<body>
  <div class="container">
    <h1>Popup Window (Origin: http://localhost:${PORT})</h1>
    
    <div id="openerStatus" class="status warning">
      Checking window.opener status...
    </div>
    
    <button onclick="sendResponse()">Send Response to Opener</button>
    <button onclick="testOpener()">Test window.opener</button>
    <button onclick="clearLog()">Clear Log</button>
    
    <h3>Message Log:</h3>
    <div id="log" class="message-log">Waiting for messages...</div>
  </div>

  <script>
    let openerOrigin = null;
    let openerSource = null;
    let connectionEstablished = false;
    
    function log(message, type = 'info') {
      const logEl = document.getElementById('log');
      const timestamp = new Date().toLocaleTimeString();
      const prefix = type === 'sent' ? '→ SENT' : 
                     type === 'received' ? '← RECEIVED' : 
                     'ℹ INFO';
      logEl.innerHTML += \`[\${timestamp}] \${prefix}: \${message}\\n\`;
      logEl.scrollTop = logEl.scrollHeight;
    }
    
    function updateOpenerStatus() {
      const statusEl = document.getElementById('openerStatus');
      
      if (!connectionEstablished) {
        if (window.opener === null) {
          statusEl.className = 'status error';
          statusEl.innerHTML = \`
            <strong>⚠️ window.opener is NULL</strong><br>
            This is caused by Referrer-Policy: strict-origin-when-cross-origin<br>
            No messages received from opener yet<br>
            Waiting for opener to send initial handshake...
          \`;
        } else {
          statusEl.className = 'status warning';
          statusEl.innerHTML = \`
            <strong>window.opener exists but is not accessible (cross-origin)</strong><br>
            Waiting for opener to send initial handshake...
          \`;
        }
      } else {
        statusEl.className = 'status success';
        statusEl.innerHTML = \`
          <strong>✅ Connection Established!</strong><br>
          window.opener is still \${window.opener === null ? 'NULL' : 'present but inaccessible'}<br>
          But we have event.source from postMessage!<br>
          Communication channel is active
        \`;
      }
    }
    
    function testOpener() {
      log('===== TESTING window.opener =====', 'info');
      
      if (window.opener === null) {
        log('❌ window.opener is NULL', 'info');
        log('Cannot access opener directly due to referrer policy', 'info');
      } else {
        log('window.opener exists but let\\'s try to access it...', 'info');
        try {
          // This will fail due to cross-origin
          const openerLocation = window.opener.location.href;
          log(\`✅ Opener location: \${openerLocation}\`, 'info');
        } catch (e) {
          log(\`❌ Cannot access opener properties: \${e.message}\`, 'info');
        }
      }
      
      if (openerSource) {
        log('✅ But we have event.source from postMessage!', 'info');
        log('We can communicate using event.source', 'info');
        
        // Send test result back to opener
        openerSource.postMessage({
          type: 'opener-test',
          result: \`window.opener is \${window.opener === null ? 'NULL' : 'present but inaccessible'}, but communication works via event.source\`
        }, openerOrigin);
      } else {
        log('❌ No event.source available yet', 'info');
        log('Opener needs to send a message first', 'info');
      }
      
      log('===== END TEST =====', 'info');
    }
    
    function sendResponse() {
      if (openerSource && openerOrigin) {
        const message = {
          type: 'response',
          message: 'Manual message from popup (using event.source)',
          timestamp: Date.now(),
          windowOpenerStatus: window.opener === null ? 'null' : 'exists',
          random: Math.random()
        };
        openerSource.postMessage(message, openerOrigin);
        log(\`Sent to opener: \${JSON.stringify(message)}\`, 'sent');
      } else {
        log('❌ No opener reference available yet', 'info');
        log('Waiting for opener to send the initial handshake first', 'info');
      }
    }
    
    function clearLog() {
      document.getElementById('log').innerHTML = 'Log cleared\\n';
    }
    
    // Listen for messages from opener
    window.addEventListener('message', (event) => {
      log(\`Message received from \${event.origin}\`, 'received');
      log(\`Data: \${JSON.stringify(event.data)}\`, 'received');
      
      // Store the source and origin from the first message
      if (!openerOrigin && event.data.type === 'init') {
        openerOrigin = event.origin;
        openerSource = event.source;
        connectionEstablished = true;
        
        log('🎉 INITIAL HANDSHAKE RECEIVED!', 'info');
        log(\`Established communication with opener at \${openerOrigin}\`, 'info');
        log('Stored event.source reference for replies', 'info');
        log('window.opener is still: ' + (window.opener === null ? 'NULL' : 'present'), 'info');
        
        updateOpenerStatus();
        
        // Send ready confirmation
        const readyMessage = {
          type: 'ready',
          message: 'Popup is ready and has stored event.source',
          windowOpenerIsNull: (window.opener === null)
        };
        event.source.postMessage(readyMessage, event.origin);
        log(\`Sent ready confirmation: \${JSON.stringify(readyMessage)}\`, 'sent');
      }
      
      // Handle subsequent messages from the established opener
      if (event.origin === openerOrigin) {
        if (event.data.type === 'data') {
          log(\`Received data from opener: \${event.data.message}\`, 'info');
          // Auto-reply to show bidirectional communication
          const reply = {
            type: 'response',
            message: 'Auto-reply: received your data message',
            originalMessage: event.data.message
          };
          event.source.postMessage(reply, event.origin);
          log(\`Auto-replied: \${JSON.stringify(reply)}\`, 'sent');
        }
      } else if (openerOrigin) {
        log(\`Rejected message from untrusted origin: \${event.origin}\`, 'info');
      }
    });
    
    // Check opener status immediately on load
    window.addEventListener('load', () => {
      log('===== POPUP LOADED =====', 'info');
      log(\`Popup origin: \${window.location.origin}\`, 'info');
      log(\`Checking window.opener immediately....\`, 'info');
      
      if (window.opener === null) {
        log('❌ window.opener is NULL on load', 'info');
        log('This confirms the Referrer-Policy blocks window.opener', 'info');
      } else {
        log('window.opener exists (but may not be accessible)', 'info');
        try {
          // Try to access it
          const test = window.opener.location.href;
          log('✅ Can access window.opener (same origin?)', 'info');
        } catch (e) {
          log(\`❌ window.opener exists but is not accessible (cross-origin): \${e.message}\`, 'info');
        }
      }
      
      log('Waiting for opener to send initial handshake...', 'info');
      log('===== END INITIAL CHECK =====', 'info');
      
      updateOpenerStatus();
    });
    
    // Also test immediately
    setTimeout(() => {
      if (!connectionEstablished) {
        log('\\n⏰ 2 seconds have passed, still no message from opener', 'info');
        log('window.opener is still: ' + (window.opener === null ? 'NULL' : 'present but inaccessible'), 'info');
      }
    }, 2000);
  </script>
</body>
</html>
  `);
});

app.listen(PORT, () => {
    console.log(`\n✅ Popup server running at http://localhost:${PORT}`);
    console.log(`   No special headers set on this server`);
});