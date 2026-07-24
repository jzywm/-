const mongoose = require('mongoose');
const { baseModel } = require('./baseModel')

const videoSchema = new mongoose.Schema({
    title: { type: String, required: true },
    avatar: { type: String, required: true },
    hostName: { type: String, required: true },
    hostID: { type: String, required: true },
    description: { type: String, default: '' },
    videourl: { type: String, required: true },
    coverurl: { type: String, required: true },
    longer: { type: Number, required: true },
    ...baseModel
})
module.exports = videoSchema;