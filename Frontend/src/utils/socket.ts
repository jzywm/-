import { io } from 'socket.io-client';
import { useDetailVideoStore } from '@/stores/detailVediio';
import type { Socket } from 'socket.io-client';

let socket: Socket | null = null;

// 修改点：initSocket 接收一个可选的 roomId 参数
export function initSocket(roomId?: string) {
    // 如果已经连接，直接返回
    if (socket) return socket;

    // 在函数内部获取 store 实例
    const store = useDetailVideoStore();

    // 初始化连接
    socket = io('http://localhost:3000', {
        transports: ['websocket']
    });

    socket.on('connect', () => {
        console.log('✅ WebSocket 连接成功');
        store.setConnected(true);

        // 将 socket 暴露到 window 便于调试
        try {
            // @ts-ignore
            window.__socket = socket
            // @ts-ignore
            window._socket_connected = true
        } catch (e) {}

        // --- 核心修改 1: 如果传入了 roomId 参数优先加入；否则从 localStorage 尝试恢复上次的 room
        try {
            const target = roomId || (localStorage && localStorage.getItem && localStorage.getItem('currentRoom'))
            if (target) {
                console.log('[socket] reconnect/join attempt for room', target)
                socket.emit('joinVideo', target, (res: any) => {
                    console.log('[socket] joinVideo ack after connect', res)
                })
            }
        } catch (e) {
            console.warn('[socket] rejoin error', e)
        }
    });

    socket.on('reconnect', (attempt) => {
        console.log('[socket] reconnect attempt', attempt)
    })

    // --- 核心修改 2: 修正监听事件名称 ---
    // 必须与后端 io.to(...).emit('newDanmu', ...) 中的 'newDanmu' 保持一致
    socket.on('newDanmu', (data: any) => {
        console.log(1232132131)
        console.log('🚀 收到新弹幕:', data);
        store.addDanmaku(data);
    });

    // 私信消息监听 (保持原有逻辑，除非后端也改了名字)
    socket.on('receive_private_msg', (data: any) => {
        store.addMessage(data);
    });

    socket.on('disconnect', () => {
        console.log('❌ WebSocket 断开');
        store.setConnected(false);
    });

    // 标记 window 上的连接状态为 false
    try { window._socket_connected = false } catch (e) {}

    return socket;
}

export function emitEvent(event: string, data?: any) {
    if (!socket) {
        console.warn('[socket] emitEvent: socket not initialized', event, data)
        return
    }
    if (!socket.connected) {
        console.warn('[socket] emitEvent: socket not connected', event)
    }
    socket.emit(event, data)
}

export function getSocket() {
    return socket
}

// 使用 ack 回调加入房间并返回结果
export function joinRoom(roomId: string) {
    if (!socket) initSocket(roomId);
    return new Promise<any>(async (resolve) => {
        if (!socket) {
            console.warn('[socket] joinRoom called but socket not initialized')
            return resolve({ success: false, error: 'no_socket' })
        }

        console.log(`[socket] try joinRoom -> ${roomId}`)
        // 优先尝试服务端实现的事件名 'joinVideo'
        const candidateEmits = ['joinVideo', 'join_room', 'joinRoom', 'join', 'room:join', 'room_join']
        const confirmEvents = ['joined_room', 'join_success', 'joined', 'joinedRoom']

        let settled = false

        const tryEmitOnce = (emitName: string, timeoutMs = 2000) => {
            return new Promise<any>((resolveAttempt) => {
                if (settled) return resolveAttempt({ success: false, skipped: true })
                let timer: any = null

                const onConfirm = (data: any) => {
                    if (settled) return
                    const roomFromServer = data?.room || data?.roomId || data?.id || data
                    if (roomFromServer && String(roomFromServer) !== String(roomId)) return
                    settled = true
                    cleanupAttempt()
                    console.log(`[socket] confirmation event ${emitName} ->`, data)
                    resolveAttempt({ success: true, event: true, data })
                }

                const cleanupAttempt = () => {
                    if (timer) clearTimeout(timer)
                    confirmEvents.forEach(ev => socket?.off(ev, onConfirm))
                }

                confirmEvents.forEach(ev => socket?.once(ev, onConfirm))

                try {
                    socket!.emit(emitName, roomId, (res: any) => {
                        if (settled) return
                        settled = true
                        cleanupAttempt()
                        console.log(`[socket] ack from ${emitName}:`, res)
                        resolveAttempt(res)
                    })
                } catch (e) {
                    console.warn('[socket] emit error', e)
                }

                timer = setTimeout(() => {
                    cleanupAttempt()
                    if (settled) return
                    resolveAttempt({ success: false, timeout: true, emitName })
                }, timeoutMs)
            })
        }

        for (const name of candidateEmits) {
            const res = await tryEmitOnce(name, 2000)
            // 兼容不同后端返回格式：{ ok: true } 或 { success: true } 或 truthy ack
            const ok = res && (res.success || res.ok || res === true || (res && res.data && (res.data.success || res.data.ok)));
            if (res && ok) {
                settled = true
                return resolve({ success: true, method: name, data: res })
            }
        }

        if (!settled) {
            console.warn('[socket] all join attempts failed for', roomId)
            return resolve({ success: false, timeout: true })
        }
    });
}

// 使用 ack 回调离开房间
export function leaveRoom(roomId: string) {
    if (!socket) return Promise.resolve({ success: false, error: 'no_socket' });
    return new Promise<any>((resolve) => {
        console.log(`[socket] emit leave_room -> ${roomId}`)
        let settled = false
        const timer = setTimeout(() => {
            if (settled) return
            settled = true
            console.warn('[socket] leaveRoom ack timeout', roomId)
            resolve({ success: false, timeout: true })
        }, 5000)
        socket.emit('leave_room', roomId, (res: any) => {
            if (settled) return
            settled = true
            clearTimeout(timer)
            console.log('[socket] leaveRoom ack received', res)
            resolve(res)
        });
    });
}