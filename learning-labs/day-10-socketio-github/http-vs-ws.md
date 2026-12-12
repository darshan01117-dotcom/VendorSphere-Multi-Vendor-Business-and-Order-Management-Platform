# Day 10 – HTTP vs WebSockets & Socket.IO

- **HTTP (Request/Response):** The browser must open a new request whenever it wants fresh updates (polling).
- **WebSockets:** Upgrades an HTTP handshake into a persistent, full-duplex TCP connection where both client and server can push messages immediately.
- **Socket.IO:** Adds automatic reconnection, room broadcasting (`socket.join`, `io.to(room).emit`), event names (`chat:send`, `notification:new`), and acknowledgements over WebSockets/HTTP polling fallback.
