const mongoose = require('mongoose');
const { baseModel } = require('./baseModel')

const watchHistorySchema = new mongoose.Schema({
    // 用户ID和视频ID
    userID: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    videoID: { type: mongoose.Schema.Types.ObjectId, ref: 'Video', required: true },
    
    // 观看进度（秒数）- 这是实际内容时长，不受倍速影响
    currentTime: { type: Number, default: 0 },
    
    // 视频总时长（用于判断是否看完）
    duration: { type: Number, required: true },
    
    // 播放速度（记录用户最后使用的倍速）
    playbackRate: { type: Number, default: 1 },
    
    // 是否已看完（当 currentTime >= duration * 0.95 时标记为true）
    isCompleted: { type: Boolean, default: false },
    
    // 最后观看时间
    lastWatchedAt: { type: Date, default: Date.now },
    
    // 总观看时长（秒数）
    totalWatchDuration: { type: Number, default: 0 },
    
    ...baseModel
})

// 创建复合索引以提高查询性能
watchHistorySchema.index({ userID: 1, videoID: 1 }, { unique: true })
watchHistorySchema.index({ userID: 1, lastWatchedAt: -1 })

module.exports = watchHistorySchema;
