const http = require('http');
const socketIo = require('socket.io');

let io = null;
let serverInstance = null;

/**
 * 初始化或附加 socket.io 到已有的 http server
 *
 * 用法示例：
 * const { init, getIo } = require('../config/websocket');
 * // 1) 将 io 附加到已有的 http.Server
 * init(httpServer, { cors: { origin: '*' } });
 * // 2) 也可以通过传入 port 创建新的 server
 * init({ port: 3001 }, { cors: { origin: '*' } });
 *
 * @param {http.Server|Object} serverOrOptions - 如果传入的是 http.Server，则直接附加；
 *                                                如果传入对象且包含 port，则创建新的 server 并监听。
 * @param {Object} options - socket.io 配置项（可选）。
 * @returns {import('socket.io').Server} io 实例
 */
function init(serverOrOptions, options = {}) {
	if (io) return io;

	// 如果传入的是一个带有 listen 方法的 server（如 http.Server 或 express app 的 server）
	if (serverOrOptions && typeof serverOrOptions.listen === 'function' && typeof serverOrOptions.on === 'function') {
		serverInstance = serverOrOptions;
	} else if (serverOrOptions && typeof serverOrOptions === 'object' && serverOrOptions.port) {
		// 支持通过 { port } 创建一个新的 http server
		serverInstance = http.createServer();
		const port = serverOrOptions.port || process.env.PORT || 3000;
		serverInstance.listen(port, () => {
			// eslint-disable-next-line no-console
			console.log(`WebSocket server listening on port ${port}`);
		});
	} else {
		throw new Error('init 需要传入 http.Server 或 包含 port 的配置对象');
	}

    // socket.io 默认配置允许所有来源的跨域请求，生产环境请根据需要调整 cors 配置
	const defaultOptions = { cors: { origin: '*' } };
   
    // 将 socket.io 附加到 server 实例上
	io = socketIo(serverInstance, Object.assign({}, defaultOptions, options));

	// 在 server 开始监听后打印 WebSocket 地址（优先显示可访问的主机名）
	const tryPrintUrl = () => {
		try {
			const addr = serverInstance.address && serverInstance.address();
			if (addr && addr.port) {
				const rawHost = addr.address || 'localhost';
				const host = (rawHost === '::' || rawHost === '0.0.0.0') ? 'localhost' : rawHost;
				// 使用 ws 协议提示，实际是否为 wss 取决于部署
				// eslint-disable-next-line no-console
				console.log(`WebSocket initialized. URL: ws://${host}:${addr.port}`);
				return true;
			}
		} catch (e) {
			// ignore
		}
		return false;
	};

	if (!tryPrintUrl()) {
		// 如果 server 还未监听，则在 listening 事件发生时打印
		if (serverInstance && typeof serverInstance.once === 'function') {
			serverInstance.once('listening', () => {
				tryPrintUrl();
			});
		}
	}

	io.on('connection', (socket) => {
		// eslint-disable-next-line no-console
		console.log('A client connected:', socket.id);
		// 客户端加入指定视频房间，便于针对某个视频广播弹幕
		socket.on('joinVideo', (videoId, ack) => {
			try {
				if (!videoId) return ack && ack({ ok: false, message: 'missing videoId' });
				socket.join(videoId);
				socket.currentVideo = videoId;
				ack && ack({ ok: true });
			} catch (err) {
				ack && ack({ ok: false, message: err.message });
			}
		});

		// 客户端主动离开视频房间
		socket.on('leaveVideo', (videoId, ack) => {
			try {
				const room = videoId || socket.currentVideo;
				if (room) socket.leave(room);
				delete socket.currentVideo;
				ack && ack({ ok: true });
			} catch (err) {
				ack && ack({ ok: false, message: err.message });
			}
		});

		socket.on('disconnect', (reason) => {
			// eslint-disable-next-line no-console
			console.log(`Client disconnected: ${socket.id}, reason: ${reason}`);
		});
	});

	return io;
}

function getIo() {
	if (!io) throw new Error('Socket.io 尚未初始化，请先调用 init(server, options)');
	return io;
}

module.exports = { init, getIo };

