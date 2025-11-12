const express = require('express');
const path = require('path');

const app = express();
const PORT = 3000;

// Add strict referrer policy header to all responses
app.use((req, res, next) => {
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
});

// Serve the opener HTML page
app.get('/', (req, res) => {
    res.send(`
<!DOCTYPE html>
<html>
<head>
  <title>Opener Window - Port ${PORT}</title>
  <style>
    body {
      font-family: Arial, sans-serif;
      max-width: 800px;
      margin: 50px auto;
      padding: 20px;
      background: #f0f0f0;
    }
    .container {
      background: white;
      padding: 30px;
      border-radius: 10px;
      box-shadow: 0 2px 10px rgba(0,0,0,0.1);
    }
    h1 { color: #333; }
    button {
      background: #007bff;
      color: white;
      border: none;
      padding: 10px 20px;
      font-size: 16px;
      border-radius: 5px;
      cursor: pointer;
      margin: 10px 5px;
    }
    button:hover { background: #0056b3; }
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
    .info { background: #d1ecf1; color: #0c5460; }
    .success { background: #d4edda; color: #155724; }
    .warning { background: #fff3cd; color: #856404; }
  </style>
</head>
<body>
  <div class="container">
    <h1>Opener Window (Origin: http://localhost:${PORT})</h1>
    
    <div class="status info">
      <strong>Referrer-Policy:</strong> strict-origin-when-cross-origin<br>
      <strong>Info:</strong> This policy will cause window.opener to be null in the cross-origin popup
    </div>
    
    <button onclick="openPopup()">Step 1: Open Popup on Port 3001</button>
    <button onclick="sendInitialHandshake()">Step 2: Send Initial Handshake</button>
    <button onclick="sendMessage()">Send Another Message</button>
    <button onclick="clearLog()">Clear Log</button>
    
    <h3>Message Log:</h3>
    <div id="log" class="message-log">Waiting for popup to open...</div>
  </div>

  <script>
    let popup = null;
    const POPUP_ORIGIN = 'http://localhost:3001';
    let popupClosed = false;
    
    function log(message, type = 'info') {
      const logEl = document.getElementById('log');
      const timestamp = new Date().toLocaleTimeString();
      const prefix = type === 'sent' ? '→ SENT' : 
                     type === 'received' ? '← RECEIVED' : 
                     'ℹ INFO';
      logEl.innerHTML += \`[\${timestamp}] \${prefix}: \${message}\\n\`;
      logEl.scrollTop = logEl.scrollHeight;
    }
    
    function openPopup() {
      // Open popup on different origin (port 3001)
      popup = window.open(POPUP_ORIGIN, 'myPopup', 'width=700,height=700');
      
      if (popup) {
        log('Popup opened successfully', 'info');
        log('Popup reference stored in opener: ' + (popup !== null), 'info');
        log('⚠️ NO MESSAGES SENT YET - Popup should show window.opener as NULL', 'info');
        log('Click "Send Initial Handshake" to establish communication', 'info');
        popupClosed = false;
      } else {
        log('Failed to open popup (might be blocked)', 'info');
      }
    }
    
    function sendInitialHandshake() {
      if (popup && !popup.closed) {
        const message = { 
          type: 'init', 
          message: 'Initial handshake from opener',
          timestamp: Date.now(),
          openerOrigin: window.location.origin
        };
        popup.postMessage(message, POPUP_ORIGIN);
        log(\`Sent initial handshake to popup: \${JSON.stringify(message)}\`, 'sent');
      } else {
        log('No popup reference available or popup is closed', 'info');
      }
    }
    
    function sendMessage() {
      if (popup && !popup.closed) {
        const message = {
          type: 'data',
          message: 'Manual message from opener',
          timestamp: Date.now(),
          random: Math.random()
        };
        popup.postMessage(message, POPUP_ORIGIN);
        log('Sent: ' + JSON.stringify(message), 'sent');
      } else {
        log('No popup reference available or popup is closed', 'info');
      }
    }
    
    function clearLog() {
      document.getElementById('log').innerHTML = 'Log cleared\\n';
    }
    
    // Listen for messages from popup
    window.addEventListener('message', (event) => {
      // Verify origin
      if (event.origin !== POPUP_ORIGIN) {
        log(\`Rejected message from untrusted origin: \${event.origin}\`, 'info');
        return;
      }
      
      log(\`From popup: \${JSON.stringify(event.data)}\`, 'received');
      
      // Handle different message types
      if (event.data.type === 'ready') {
        log('✅ Popup confirmed ready - communication channel established!', 'info');
      } else if (event.data.type === 'response') {
        log(\`Popup responded: \${event.data.message}\`, 'info');
      } else if (event.data.type === 'opener-test') {
        log(\`Popup tested window.opener: \${event.data.result}\`, 'info');
      }
    });
    
    // Check if popup closes (less frequent checking)
    setInterval(() => {
      if (popup && popup.closed && !popupClosed) {
        log('Popup was closed', 'info');
        popupClosed = true;
        popup = null;
      }
    }, 2000);
    
    log('Opener ready. Click "Open Popup" to start.', 'info');
  </script>
</body>
</html>
  `);
});

app.listen(PORT, () => {
    console.log(`\n✅ Opener server running at http://localhost:${PORT}`);
    console.log(`   Referrer-Policy: strict-origin-when-cross-origin`);
});