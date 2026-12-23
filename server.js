
const WebSocket = require('ws');
const express = require('express');
const http = require('http');

const app = express();
const server = http.createServer(app);

app.use(express.json());

// WebSocket Server
const wss = new WebSocket.Server({
    server,
    path: '/'
});

// Menyimpan client yang terkoneksi
const clients = new Set();

wss.on('connection', (ws) => {
    clients.add(ws);

    console.log('Client connected. Total:', clients.size);

    ws.on('close', () => {
        clients.delete(ws);
        console.log('Client disconnected. Total:', clients.size);
    });

    ws.on('error', (err) => {
        console.error('WebSocket error:', err);
    });
});

// Endpoint pengecekan server
app.get('/health', (req, res) => {
    res.json({
        success: true,
        message: 'PINJAMBU WebSocket Server aktif',
        connectedClients: clients.size
    });
});

// Endpoint untuk PHP mengirim notifikasi
app.post('/notify', (req, res) => {
    const { event, data } = req.body;

    if (!event) {
        return res.status(400).json({
            success: false,
            message: 'Event wajib diisi'
        });
    }

    const message = JSON.stringify({
        event,
        data: data || {},
        timestamp: new Date().toISOString()
    });

    let sentCount = 0;

    clients.forEach((client) => {
        if (client.readyState === WebSocket.OPEN) {
            client.send(message);
            sentCount++;
        }
    });

    console.log(
        `Broadcasted "${event}" to ${sentCount} clients`
    );

    res.json({
        success: true,
        event,
        sentTo: sentCount
    });
});

// Menjalankan server
const PORT = process.env.PORT || 3000;

server.listen(PORT, () => {
    console.log(`WebSocket Server: ws://localhost:${PORT}`);
    console.log(`HTTP Notify: http://localhost:${PORT}/notify`);
});
