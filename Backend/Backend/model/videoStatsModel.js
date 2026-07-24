const mongoose = require('mongoose');
const { baseModel } = require('./baseModel')
const Video = require('./videoModel')

const VideostatsSchema = new mongoose.Schema({
    videoID: {
        type: mongoose.Schema.Types.ObjectId,
        ref: 'Video',
        required: true,
    },
    likeCount: { type: Number, default: 0 },
    commentCount: { type: Number, default: 0 },
    collectionCount: { type: Number, default: 0 },
    shareCount: { type: Number, default: 0 },
    playCount: { type: Number, default: 0 },
    danmuCount: { type: Number, default: 0 },
    tab: { type: Number, required: true }, 
    ...baseModel
})
module.exports = VideostatsSchema;