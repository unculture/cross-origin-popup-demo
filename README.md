# Cross-Origin Popup Communication Demo

This demo shows how to establish communication between an opener window and a popup window across different origins, even when `window.opener` becomes `null` due to the `Referrer-Policy: strict-origin-when-cross-origin` header.

## Setup

1. Install dependencies:
```bash
npm install
```

2. Start both servers:
```bash
npm start
```

Or run them separately in different terminals:
```bash
# Terminal 1
npm run start:opener

# Terminal 2
npm run start:popup
```

## Testing

1. Open http://localhost:3000 in your browser (the opener window)
2. Click "Open Popup on Port 3001" - this opens a popup on a different origin
3. Watch the message logs in both windows to see the communication flow

## What to Observe

### In the Opener Window (port 3000):
- The server sets `Referrer-Policy: strict-origin-when-cross-origin`
- The opener maintains a reference to the popup window
- Messages can be sent to the popup using `popup.postMessage()`
- The opener receives messages from the popup

### In the Popup Window (port 3001):
- `window.opener` will be `null` (shown in red status box)
- The popup cannot directly access `window.opener`
- BUT the popup can still communicate using `event.source` from received messages
- The popup stores the opener reference from the first message's `event.source`

## Key Communication Flow

1. **Opener** opens popup and stores the reference
2. **Opener** waits 1 second then sends an "init" message to popup
3. **Popup** receives the message and stores `event.source` and `event.origin`
4. **Popup** sends back a "ready" confirmation using `event.source.postMessage()`
5. **Opener** receives confirmation and sends a "welcome" message
6. Both windows can now exchange messages freely

## Important Security Notes

- Always verify `event.origin` before processing messages
- Never use '*' as the target origin in `postMessage()`
- Store and validate the expected origin

## How It Works

Even though `window.opener` is null in the popup:
- The opener keeps its reference to the popup window
- When the opener sends a message, the popup receives it with `event.source`
- `event.source` is a reference back to the opener window
- The popup can use `event.source.postMessage()` to send messages back

This demonstrates that cross-origin communication is possible even with strict referrer policies that null out `window.opener`.