const mongoose = require('mongoose');
const { baseModel } = require('./baseModel')
const user = require('./userModel')
const videostuts = require('./videoStatsModel')

const danmulikeSchema = new mongoose.Schema({
    userId: { type: String, required: true, ref: 'user', },
    videoId: { type: String, required: true, ref:'videostuts'},
    danmuId: { type: String, required: true, ref:'danmu'},
    type: { type: Number, default: 0, enum: [1, -1, 0] },
    ...baseModel
})
module.exports = danmulikeSchema;