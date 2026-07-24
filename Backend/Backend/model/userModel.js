const mongoose = require('mongoose');
const md5 = require('../utils/md5').md5;
const { baseModel } = require('./baseModel')

const userSchema = new mongoose.Schema({
    username: { type: String, required: true, },
    tel: { type: String, required: true, },
    password: { type: String, required: false, set: value => md5(value), select: false },
    avatarImage: { type: String, default: '' },
    code: { type: String, default: '' },
    codeSendTime: { type: Date },
    codeExpiresAt: { type: Date },
    loginTime: { type: Date },
    ...baseModel
})

module.exports = userSchema;