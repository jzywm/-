const express = require('express');
const router = express.Router();
const videoController = require('../controller/videoController');
const { verifyToken } = require('../utils/jwt');
const validate = require('../middleware/validator/vedioVailidator');

// 提交作品
router.post('/postvideo', verifyToken(true), validate.validatePostVideo, videoController.postVedio);

// 获取视频
router.get('/getvideolist', verifyToken(false), validate.validateGetVideoList, videoController.GetVideoList);

// 获取视频详细内容
router.get('/getdetailvideo', verifyToken(false), validate.validateGetDetailVideo, videoController.GetDetailVideo);

// 保存观看进度 - 核心功能
router.post('/savewatchprogress', verifyToken(false), videoController.SaveWatchProgress);

// 获取观看进度
router.get('/getwatchprogress', verifyToken(false), videoController.GetWatchProgress);

// 获取最近观看的视频列表
router.get('/getrecentwatched', verifyToken(false), videoController.GetRecentWatchedVideos);

// 提交视频喜欢状态
router.post('/postlikevideo',verifyToken(true), validate.likevideo, videoController.likevideo)

// 提交视频收藏状态
router.post('/postcollectvideo',verifyToken(true), validate.collectvideo, videoController.collectvideo)



// 提交弹幕
router.post('/postdanmaku',verifyToken(true), validate.danmaku, videoController.danmaku)

// 获取弹幕
router.get('/getdanmaku',verifyToken(false), videoController.GetDanmaku)

// 根据弹幕的时间轴获取部分弹幕
router.get('/getdanmakuByTimeline',verifyToken(false), validate.getdanmubatch, videoController.GetDanmuBatch)

// 提交回复弹幕
router.post('/postreplydanmaku',verifyToken(true), validate.replydanmaku, videoController.replydanmaku)

// 获取回复弹幕
router.get('/getreplydanmaku',verifyToken(false), videoController.GetReplyDanmaku)

// 提交弹幕喜欢状态
router.post('/postlikedanmu',verifyToken(true), validate.likedanmu, videoController.likedanmu)

// 获取评论，点赞状态
router.get('/getdanmulist',verifyToken(false), validate.getdanmulist, videoController.GetDanmuList)

module.exports = router;