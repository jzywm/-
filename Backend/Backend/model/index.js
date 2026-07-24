const mongoose = require('mongoose');
const userSchema = require('./userModel');
const videoSchema = require('./videoModel')
const videostatsSchema = require('./videoStatsModel')
const danmuSchema = require('./danmuModel')
const watchHistorySchema = require('./watchHistoryModel')
const likeSchema = require('./likeModel')
const collectionSchema = require('./collectionModel')
const replydanmuSchema = require('./replydanmuModel')
const danmulikeSchema = require('./danmulikeModel')

// 直接注册模型
const User = mongoose.model('User', userSchema);
const Video = mongoose.model('Video', videoSchema);
const Videostats = mongoose.model('videostats', videostatsSchema);
const Danmu = mongoose.model('danmu', danmuSchema);
const WatchHistory = mongoose.model('WatchHistory', watchHistorySchema);
const Like = mongoose.model('Like', likeSchema);
const Collection = mongoose.model('Collection', collectionSchema);
const ReplyDanmu = mongoose.model('ReplyDanmu', replydanmuSchema);
const Danmulike = mongoose.model('Danmulike', danmulikeSchema);

module.exports = { User, Video, Videostats, Danmu, WatchHistory, Like, Collection, ReplyDanmu, Danmulike };