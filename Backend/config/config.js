// 从环境变量读取 JWT 密钥，避免硬编码泄露
// 如果未设置，启动时报错而非使用默认值
const jwtSecret = process.env.JWT_SECRET;
if (!jwtSecret) {
  throw new Error('JWT_SECRET 环境变量未设置，请设置后再启动');
}

exports.myConfig = {
    secretKey: jwtSecret,
    expiresIn: process.env.JWT_EXPIRES_IN || '7d'
}