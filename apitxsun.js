const WebSocket = require('ws');
const express = require('express');
const cors = require('cors');
const os = require('os');
const http = require('http'); // Thêm thư viện http để tự ping

const app = express();
app.use(cors());
const PORT = process.env.PORT || 3001;

// Thay đổi tên hiển thị sang by hoàng
let apiResponseData = {
    "Phien": "Đang chờ...",
    "Xuc_xac_1": "Đang chờ...",
    "Xuc_xac_2": "Đang chờ...",
    "Xuc_xac_3": "Đang chờ...",
    "Tong": "Đang chờ...",
    "Ket_qua": "Đang chờ...",
    "id": "by hoàng",
    "tele": "@hoangvip247",
    "server_time": new Date().toISOString()
};

let currentSessionId = null;
const patternHistory = [];

const WEBSOCKET_URL = "wss://websocket.azhkthg1.net/websocket?token=eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJhbW91bnQiOjAsInVzZXJuYW1lIjoiU0NfYXBpc3Vud2luMTIzIn0.hgrRbSV6vnBwJMg9ZFtbx3rRu9mX_hZMZ_m5gMNhkw0";
const WS_HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.0.0 Safari/537.36",
    "Origin": "https://play.sun.win"
};
const RECONNECT_DELAY = 2500;
const PING_INTERVAL = 15000;

const initialMessages = [
    [
        1,
        "MiniGame",
        "GM_apivopnhaan",
        "WangLin",
        {
            "info": "{\"ipAddress\":\"113.185.45.88\",\"wsToken\":\"eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9.eyJnZW5kZXIiOjAsImNhblZpZXdTdGF0IjpmYWxzZSwiZGlzcGxheU5hbWUiOiJwbGFtYW1hIiwiYm90IjowLCJpc01lcmNoYW50IjpmYWxzZSwidmVyaWZpZWRCYW5rQWNjb3VudCI6ZmFsc2UsInBsYXlFdmVudExvYmJ5IjpmYWxzZSwiY3VzdG9tZXJJZCI6MzMxNDgxMTYyLCJhZmZJZCI6IkdFTVdJTiIsImJhbm5lZCI6ZmFsc2UsImJyYW5kIjoiZ2VtIiwidGltZXN0YW1wIjoxNzY2NDc0NzgwMDA2LCJsb2NrR2FtZXMiOltdLCJhbW91bnQiOjAsImxvY2tDaGF0IjpmYWxzZSwicGhvbmVWZXJpZmllZCI6ZmFsc2UsImlwQWRkcmVzcyI6IjExMy4xODUuNDUuODgiLCJtdXRlIjpmYWxzZSwiYXZhdGFyIjoiaHR0cHM6Ly9pbWFnZXMuc3dpbnNob3AubmV0L2ltYWdlcy9hdmF0YXIvYXZhdGFyXzE4LnBuZyIsInBsYXRmb3JtSWQiOjUsInVzZXJJZCI6IjZhOGI0ZDM4LTFlYzEtNDUxYi1hYTA1LWYyZDkwYWFhNGM1MCIsInJlZ1RpbWUiOjE3NjY0NzQ3NTEzOTEsInBob25lIjoiIiwiZGVwb3NpdCI6ZmFsc2UsInVzZXJuYW1lIjoiR01fYXBpdm9wbmhhYW4ifQ.YFOscbeojWNlRo7490BtlzkDGYmwVpnlgOoh04oCJy4\",\"locale\":\"vi\",\"userId\":\"6a8b4d38-1ec1-451b-aa05-f2d90aaa4c50\",\"username\":\"GM_apivopnhaan\",\"timestamp\":1766474780007,\"refreshToken\":\"63d5c9be0c494b74b53ba150d69039fd.7592f06d63974473b4aaa1ea849b2940\"}",
            "signature": "66772A1641AA8B18BD99207CE448EA00ECA6D8A4D457C1FF13AB092C22C8DECF0C0014971639A0FBA9984701A91FCCBE3056ABC1BE1541D1C198AA18AF3C45595AF6601F8B048947ADF8F48A9E3E074162F9BA3E6C0F7543D38BD54FD4C0A2C56D19716CC5353BBC73D12C3A92F78C833F4EFFDC4AB99E55C77AD2CDFA91E296"
        }
    ],
    [6, "MiniGame", "taixiuPlugin", { cmd: 1005 }],
    [6, "MiniGame", "lobbyPlugin", { cmd: 10001 }]
];

let ws = null;
let pingInterval = null;
let reconnectTimeout = null;
let lastMessageTime = Date.now(); // Biến theo dõi thời gian nhận message cuối

function connectWebSocket() {
    if (ws) {
        ws.removeAllListeners();
        ws.close();
    }

    ws = new WebSocket(WEBSOCKET_URL, { headers: WS_HEADERS });

    ws.on('open', () => {
        console.log('[✅] WebSocket connected to Sun.Win');
        lastMessageTime = Date.now();
        initialMessages.forEach((msg, i) => {
            setTimeout(() => {
                if (ws.readyState === WebSocket.OPEN) {
                    ws.send(JSON.stringify(msg));
                }
            }, i * 600);
        });

        clearInterval(pingInterval);
        pingInterval = setInterval(() => {
            if (ws.readyState === WebSocket.OPEN) {
                ws.ping();
            }
        }, PING_INTERVAL);
    });

    ws.on('pong', () => {
        // Tắt bớt log ping để tránh tràn bộ nhớ log của Render gói free
        lastMessageTime = Date.now();
    });

    ws.on('message', (message) => {
        try {
            lastMessageTime = Date.now(); // Cập nhật thời gian mỗi khi có gói tin
            const data = JSON.parse(message);

            if (!Array.isArray(data) || typeof data[1] !== 'object') {
                return;
            }

            const { cmd, sid, d1, d2, d3, gBB } = data[1];

            // Bắt đầu phiên mới
            if (cmd === 1008 && sid) {
                currentSessionId = sid;
                apiResponseData = {
                    "Phien": currentSessionId,
                    "Xuc_xac_1": "Đang chờ...",
                    "Xuc_xac_2": "Đang chờ...",
                    "Xuc_xac_3": "Đang chờ...",
                    "Tong": "Đang chờ...",
                    "Ket_qua": "Đang chờ...",
                    "id": "by hoàng",
                    "tele": "@hoangvip247",
                    "server_time": new Date().toISOString(),
                    "update_count": apiResponseData.update_count || 0
                };
            }

            // Có kết quả xúc xắc
            if (cmd === 1003 && gBB) {
                if (!d1 || !d2 || !d3) return;

                const total = d1 + d2 + d3;
                const result = (total > 10) ? "Tài" : "Xỉu";

                apiResponseData = {
                    "Phien": currentSessionId,
                    "Xuc_xac_1": d1,
                    "Xuc_xac_2": d2,
                    "Xuc_xac_3": d3,
                    "Tong": total,
                    "Ket_qua": result,
                    "id": "by hoàng",
                    "tele": "@hoangvip247",
                    "server_time": new Date().toISOString(),
                    "update_count": (apiResponseData.update_count || 0) + 1
                };
                
                console.log(`[🎲] Phiên ${apiResponseData.Phien}: ${d1}-${d2}-${d3} = ${total} (${result})`);
                
                // Thuật toán lưu giới hạn đúng 10 phiên không bị tràn RAM
                if (patternHistory.length >= 10) {
                    patternHistory.shift(); // Xóa phiên cũ nhất (đầu mảng)
                }

                patternHistory.push({
                    session: currentSessionId,
                    dice: [d1, d2, d3],
                    total: total,
                    result: result,
                    timestamp: new Date().toISOString()
                });
                
                currentSessionId = null;
            }
        } catch (e) {
            console.error('[❌] Lỗi xử lý message:', e.message);
        }
    });

    ws.on('close', (code, reason) => {
        console.log(`[🔌] WebSocket closed. Reconnecting...`);
        clearInterval(pingInterval);
        clearTimeout(reconnectTimeout);
        reconnectTimeout = setTimeout(connectWebSocket, RECONNECT_DELAY);
    });

    ws.on('error', (err) => {
        ws.close();
    });
}

// WATCHDOG 3S - Chống đơ phiên thông minh
setInterval(() => {
    const now = Date.now();
    // Nếu quá 3s không nhận được tin nhắn hoặc tín hiệu, ép gửi ping
    if (now - lastMessageTime > 3000) {
        if (ws && ws.readyState === WebSocket.OPEN) {
            ws.ping();
        }
    }
}, 3000);

// CƠ CHẾ SELF-PING: Tự động gọi chính mình để chống ngủ đông trên Render Free
const RENDER_EXTERNAL_URL = process.env.RENDER_EXTERNAL_URL; // Render tự động cấp biến này
if (RENDER_EXTERNAL_URL) {
    console.log(`[🚀] Đã phát hiện URL Render: ${RENDER_EXTERNAL_URL}`);
    // Cứ mỗi 10 phút (600.000 ms) tự ping chính mình 1 lần để giữ server luôn "thức"
    setInterval(() => {
        http.get(RENDER_EXTERNAL_URL, (res) => {
            console.log(`[⏰] Self-Ping giữ thức thành công: Mạng ổn định.`);
        }).on('error', (err) => {
            console.error('[❌] Lỗi Self-Ping:', err.message);
        });
    }, 600000); 
} else {
    console.log(`[⚠️] Không tìm thấy RENDER_EXTERNAL_URL (Đang chạy dưới local hoặc chưa config env)`);
}

// ROUTES PUBLIC API
app.get('/api/ditmemaysun', (req, res) => {
    res.json(apiResponseData);
});

app.get('/api/history', (req, res) => {
    res.json({
        current: apiResponseData,
        history: patternHistory, // Đã tự động giới hạn 10 phiên ở logic trên
        total_requests: apiResponseData.update_count || 0
    });
});

// Route /sun yêu cầu thêm để lấy lịch sử
app.get('/sun', (req, res) => {
    res.json({
        status: "success",
        author: "by hoàng - @hoangvip247",
        current: apiResponseData,
        history_10_phien: patternHistory
    });
});

app.get('/', (req, res) => {
    res.send({ status: "Online", service: "Hoàng Data Stream API Server" });
});

// Start server
app.listen(PORT, '0.0.0.0', () => {
    console.log(`🚀 Server đang chạy tại cổng: ${PORT}`);
    connectWebSocket();
});