exports.baseModel = {
    createAT: { type: Date, default: Date.now },
    updateAT: { type: Date, default: Date.now, set: Date.now },
    posttime: { type: Number, default: Date.now },
}