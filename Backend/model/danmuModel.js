const mongoose = require('mongoose');
const user = require('./userModel')
const videostuts = require('./videoStatsModel')
const { baseModel } = require('./baseModel')
const { replydanmuSchema } = require('./replydanmuModel')
const danmuSchema = new mongoose.Schema({
    videoID: { type: String, required: true, ref: 'videostuts' },
    likeCount: { type: Number, default: 0 },
    time: { type: Number, required: true },
    userid: { type: String, required: true, ref: 'user' },
    content: { type: String, required: true },
    seq: { type: Number, required: true, index: true },
    userAvatar: { type: String },
    username: { type: String },
    replyNum: { type: Number, default: 0 },
    replylist: { type: [replydanmuSchema], default: [] },
    likenumber: { type: Number, default: 0 },
    ...baseModel
})
danmuSchema.index({ videoID: 1, time: 1 })
module.exports = danmuSchema;
    