const express = require('express');
const router = express.Router();
const validate = require('../middleware/validator/userVailidator');
const { verifyToken } = require('../utils/jwt');
// 用户注册
router.get('/register', validate.validateRegisterGet, require('../controller/userController').getRegisterCode);
router.post('/register', validate.validateRegisterPost, require('../controller/userController').register);

// 用户登录

// 验证码登录
router.post('/login/code', validate.validateGetcode, require('../controller/userController').getcode);
router.post('/login/code/verify', validate.validatecodelogin, require('../controller/userController').codelogin);

// 密码登录

router.post('/login/password', validate.validatepasswordLogin, require('../controller/userController').passwordlogin);

// 验证token
router.post('/validateToken', validate.validateToken, require('../controller/userController').validateToken);

// 获取签名URL
router.get('/getpolicy', require('../controller/ossContronller').getpolice);
// 上传用户头像
router.post('/uploadAvatar', verifyToken(true), validate.validateUploadAvatar, require('../controller/userController').uploadAvatar);

module.exports = router;
