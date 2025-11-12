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

## Testing Flow

1. Open http://localhost:3000 in your browser (the opener window)

2. **Step 1: Click "Open Popup on Port 3001"**
    - Opens a popup on a different origin (port 3001)
    - The popup immediately shows `window.opener is NULL` in a red status box
    - NO messages are sent automatically
    - The popup logs confirm it cannot access the opener directly

3. **Wait a few seconds**
    - Notice that nothing happens - no communication occurs
    - The popup shows a timer message after 2 seconds confirming no messages received

4. **Step 2: Click "Send Initial Handshake"** (in the opener window)
    - The opener sends the first message to the popup
    - The popup receives the message WITH `event.source` (a reference back to the opener)
    - The popup stores `event.source` and `event.origin`
    - The status box turns GREEN showing connection established
    - The popup automatically sends a "ready" confirmation back

5. **Test the connection:**
    - Click "Send Another Message" in the opener to send additional messages
    - Click "Send Response to Opener" in the popup to send messages back
    - Click "Test window.opener" in the popup to verify it's still null but communication works

## What This Demonstrates

### The Problem:
- The `Referrer-Policy: strict-origin-when-cross-origin` header causes `window.opener` to be `null` in cross-origin popups
- Without `window.opener`, the popup cannot initiate communication with `window.opener.postMessage()`
- This breaks traditional popup-to-opener communication patterns

### The Solution:
1. **Opener keeps the reference**: The opener maintains its reference to the popup (`popup = window.open(...)`)
2. **Opener initiates contact**: The opener must send the first message (`popup.postMessage(...)`)
3. **Popup uses event.source**: When the popup receives a message, it gets `event.source` which is a reference to the opener
4. **Bidirectional communication established**: The popup can now send messages back using `event.source.postMessage()`

## Key Observations

### In the Opener Window (port 3000):
- Server sets `Referrer-Policy: strict-origin-when-cross-origin` header
- The opener maintains its reference to the popup even when popup's `window.opener` is null
- The opener must initiate communication first
- All messages to/from the popup are logged with timestamps

### In the Popup Window (port 3001):
- `window.opener` is `null` immediately on load (shown in red status box)
- The popup cannot communicate until it receives a message from the opener
- Once a message is received, `event.source` provides a way to communicate back
- `window.opener` remains `null` even after communication is established (but `event.source` works)

## Security Considerations

- Always verify `event.origin` before processing messages
- Never use '*' as the target origin in `postMessage()`
- Store and validate the expected origin
- The popup should only trust the first message's `event.source` as the legitimate opener

## Technical Details

### Why does window.opener become null?
The `Referrer-Policy: strict-origin-when-cross-origin` header triggers a security feature that "disowns" the opener relationship for cross-origin windows, setting `window.opener` to `null`.

### How does event.source work?
When a window receives a message via `postMessage`, the event object includes:
- `event.source`: A reference to the window that sent the message
- `event.origin`: The origin of the sender
- `event.data`: The message data

This `event.source` can be used to send messages back, effectively replacing the lost `window.opener` reference.

## Browser Compatibility
This solution works in all modern browsers that support `postMessage` (IE8+, and all modern versions of Chrome, Firefox, Safari, Edge).