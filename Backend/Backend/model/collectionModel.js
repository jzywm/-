const mongoose = require('mongoose');
const { baseModel } = require('./baseModel')
const user = require('./userModel')
const videostuts = require('./videoStatsModel')

const collectionSchema = new mongoose.Schema({
    userId: { type: String, required: true, ref: 'user', },
    videoId: { type: String, required: true, ref:'videostuts'},
    type: { type: Number, default: 0, enum: [1, -1, 0]},
    ...baseModel
})
module.exports = collectionSchema;