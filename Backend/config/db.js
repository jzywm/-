const mongoose = require('mongoose');

const connectDB = async () => {
    try {
        // 从环境变量读取 MongoDB 连接串，避免硬编码
        const mongoURI = process.env.MONGODB_URI || 'mongodb://localhost:27017/express-video';
        await mongoose.connect(mongoURI);
        console.log('MongoDB Connected');
    } catch (err) {
        console.error(err);
        process.exit(1);
    }
};
module.exports = connectDB;
// 1111111111
// 2222222222