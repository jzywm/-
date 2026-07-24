const mongoose = require('mongoose');
const user = require('./userModel')
const videostuts = require('./videoStatsModel')
const danmu = require('./danmuModel')
const { baseModel } = require('./baseModel')
const replydanmuSchema = new mongoose.Schema({
    videoId: { type: String, required: true, ref: 'videostuts' },
    danmuId : { type: String, required: true, ref: 'danmu' },
    likeCount: { type: Number, default: 0 },
    userAvatar: { type: String },
    username: { type: String },
    userId: { type: String, required: true, ref: 'user' },
    content: { type: String, required: true },
    seq: { type: Number, required: true, index: true },
    time: { type: Date, required: true },
    ...baseModel
})
module.exports = replydanmuSchema;