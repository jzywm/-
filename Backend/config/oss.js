const OSS = require('ali-oss');

// 从环境变量读取 OSS 配置，避免硬编码
const ossRegion = process.env.OSS_REGION || 'oss-cn-beijing';
const ossBucket = process.env.OSS_BUCKET_NAME || 'jiaruihangdouyin';
const ossEndpoint = process.env.OSS_ENDPOINT || `https://${ossBucket}.${ossRegion}.aliyuncs.com`;

// 初始化
exports.OSS = client = new OSS({
  // 从环境变量中获取访问凭证。运行本代码示例之前，请确保已设置环境变量OSS_ACCESS_KEY_ID和OSS_ACCESS_KEY_SECRET。
  accessKeyId: process.env.OSS_ACCESS_KEY_ID,
  accessKeySecret: process.env.OSS_ACCESS_KEY_SECRET,
  region: ossRegion,
  authorizationV4: true,
  bucket: ossBucket,
  endpoint: ossEndpoint,
});