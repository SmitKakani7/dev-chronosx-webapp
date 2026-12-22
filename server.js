const http = require('http');
const next = require('next');
const { WebSocketServer, WebSocket } = require('ws');
const { tvBridge } = require('./src/server/tvBridge');

const args = process.argv.slice(2);
const isProdFlag = args.includes('--prod');
if (isProdFlag) {
    process.env.NODE_ENV = 'production';
}

const dev = process.env.NODE_ENV !== 'production';
const hostname = process.env.HOST || 'localhost';
const port = parseInt(process.env.PORT || '3000', 10);
const rawWsPath = (process.env.NEXT_PUBLIC_TRADINGVIEW_WS_PATH || process.env.TRADINGVIEW_WS_PATH || '/api/tradingview/ws').trim();
const TV_WS_PATH = rawWsPath.startsWith('/') ? rawWsPath : `/${rawWsPath}`;

const server = http.createServer();

const app = next({
    dev,
    hostname,
    port,
    webpack: dev,
    httpServer: server
});

const handle = app.getRequestHandler();

function attachTradingViewWebSocket(httpServer, nextUpgradeHandler) {
    const wss = new WebSocketServer({ noServer: true });

    const broadcast = (payload) => {
        if (wss.clients.size === 0) return;
        const message = JSON.stringify(payload);
        for (const client of wss.clients) {
            if (client.readyState === WebSocket.OPEN) {
                try {
                    client.send(message);
                } catch (_) {}
            }
        }
    };

    // Forward every live TradingView tick directly to connected browser clients
    const unsubscribeTicks = tvBridge.onTick((quote) => {
        broadcast({
            type: 'tick',
            quote,
            source: 'tv-websocket',
            timestamp: Date.now()
        });
    });

    wss.on('connection', (ws) => {
        ws.isAlive = true;

        ws.on('pong', () => {
            ws.isAlive = true;
        });

        // Push current quotes snapshot immediately upon connection
        try {
            ws.send(JSON.stringify({
                type: 'snapshot',
                quotes: tvBridge.getQuotes(),
                source: 'tv-websocket',
                timestamp: Date.now()
            }));
        } catch (_) {}

        ws.on('message', (raw) => {
            try {
                const msg = JSON.parse(raw.toString());
                if (msg?.action === 'ping') {
                    ws.send(JSON.stringify({ type: 'pong', timestamp: Date.now() }));
                } else if (msg?.action === 'snapshot') {
                    ws.send(JSON.stringify({
                        type: 'snapshot',
                        quotes: tvBridge.getQuotes(),
                        source: 'tv-websocket',
                        timestamp: Date.now()
                    }));
                }
            } catch (_) {}
        });

        ws.on('error', () => {});
    });

    // Heartbeat to detect and close dead client sockets
    const heartbeatInterval = setInterval(() => {
        for (const ws of wss.clients) {
            if (ws.isAlive === false) {
                ws.terminate();
                continue;
            }
            ws.isAlive = false;
            try {
                ws.ping();
            } catch (_) {}
        }
    }, 30000);

    wss.on('close', () => {
        clearInterval(heartbeatInterval);
        unsubscribeTicks();
    });

    httpServer.on('upgrade', (req, socket, head) => {
        let pathname = '';
        try {
            const host = req.headers.host || `${hostname}:${port}`;
            pathname = new URL(req.url || '/', `http://${host}`).pathname;
        } catch (_) {
            pathname = (req.url || '').split('?')[0];
        }

        if (pathname === TV_WS_PATH) {
            wss.handleUpgrade(req, socket, head, (ws) => {
                wss.emit('connection', ws, req);
            });
            return;
        }

        // Preserve Next.js HMR and any other upgrade handlers
        if (typeof nextUpgradeHandler === 'function') {
            nextUpgradeHandler(req, socket, head);
        }
    });

    return wss;
}

app.prepare().then(() => {
    const upgradeHandler = app.getUpgradeHandler();

    server.on('request', (req, res) => {
        handle(req, res);
    });

    attachTradingViewWebSocket(server, upgradeHandler);

    server.listen(port, () => {
        console.log(
            `> Server listening at http://${hostname}:${port} (${dev ? 'development' : 'production'}) | TradingView WS: ${TV_WS_PATH}`
        );
    });
}).catch((err) => {
    console.error('Failed to start custom server:', err);
    process.exit(1);
});
