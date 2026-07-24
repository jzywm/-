const jwt = require('jsonwebtoken');
const { promisify } = require('util');
const tojwt = promisify(jwt.sign);
const verifyjwt = promisify(jwt.verify);
const { myConfig } = require('../config/config');

module.exports.createToken = async userInfo => {
    const token = await tojwt(userInfo, myConfig.secretKey, { expiresIn: myConfig.expiresIn });
    return token;
}
module.exports.verifytoken = async token => {
    const decoded = await verifyjwt(token, myConfig.secretKey);
    return decoded;
}
module.exports.verifyToken = (flag) => {
    if (flag) {
        // ✅ 加上 return
        return async (req, res, next) => {
            // 防御性编程：先检查 header 是否存在
            if (!req.headers.authorization) {
                return res.status(401).json({ code: 401, message: '未提供Token头' });
            }
            
            const token = req.headers.authorization.substring(7);

            if (!token) {
                return res.status(401).json({ code: 401, message: '未提供token' });
            }
            try {
                const userinfo = await verifyjwt(token, myConfig.secretKey);
                req.user = userinfo;
                // 注意：这里不需要 res.json，直接 next() 即可，除非你要在这里结束响应
                next();
            } catch (err) {
                return res.status(401).json({ code: 401, message: '无效的token' });
            }
        };
    } else {
        // ✅ 加上 return
        return async (req, res, next) => {
            // 如果没有 Authorization 头，直接跳过，不报错
            if (!req.headers.authorization) {
                return next(); 
            }

            const token = req.headers.authorization.substring(7);
            
            // 如果有 token，就验证；如果没有 token，直接跳过
            if (token) {
                try {
                    const userinfo = await verifyjwt(token, myConfig.secretKey);
                    req.user = userinfo;
                    next();
                } catch (err) {
                    // 注意：可选验证通常意味着 token 错了也只算作“未登录”，而不是报错中断
                    // 如果你希望 token 错了必须报错，保留下面的代码
                    return res.status(401).json({ code: 401, message: '无效的token' });
                }
            } else {
                // 没有 token，但也算成功，继续向下执行
                return next();
            }
        };
    }
};
