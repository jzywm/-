const { json } = require('express');
const crypto = require('crypto');
var lodash = require('lodash');
const { toTime } = require('../utils/totime');
const { User, Video, Videostats, WatchHistory, Like, Collection, Danmu, ReplyDanmu, Danmulike } = require('../model/index');

// 提交视频
exports.postVedio = async (req, res) => { // 1. 加上 async
    try {
        const { _id, username, avatarImage } = req.user;
        const { title, tags, description, videourl, coverurl, longer } = req.body; // 2. 补全变量，改句号为分号
        // 3. 创建并保存视频
        const request = req
        const newVideo = await new Video({
            title,
            avatar: avatarImage,
            hostName: username,
            hostID: _id,
            tags,
            description,
            videourl,
            coverurl,
            longer,
        }).save(); // 4. 加上分号

        // 5. 创建并保存统计数据
        const videostats = new Videostats({
            videoID: newVideo._id,
            tab: tags
        });
        await videostats.save(); // 6. 必须加上 await，否则数据可能存不进去
        // 7. 返回成功结果
        res.status(200).json({ message: '视频发布成功', data: newVideo });
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: '服务器错误', error: error.message });
    }
};
// 获取视频列表
exports.GetVideoList = async (req, res) => {
    const { tab, pages = 1, pageSize = 12 } = req.query;
    try {
        if (tab == 1) {
            const videoList = await Videostats.find()
                .skip((pages - 1) * pageSize)
                .limit(pageSize)
                .populate('videoID') // 核心代码：自动合并
                .sort({ createAT: -1 }); // 可以顺便排序
            const videocount = await Videostats.find().countDocuments()
            console.log(req.query)
            return res.status(200).json({ code: 201, message: '成功', data: videoList, videocount: videocount })
        } else {
            const videoList = await Videostats.find({ tab: tab })
                .skip((pages - 1) * pageSize)
                .limit(pageSize)
                .populate('videoID') // 核心代码：自动合并
                .sort({ createAT: -1 }); // 可以顺便排序
            const videocount = await Videostats.find({ tab }).countDocuments()
            console.log(req.query)
            return res.status(200).json({ code: 202, message: '成功', data: videoList, videocount: videocount, tab: tab })
        }
    } catch (error) {
        console.error(error);
        res.status(500).json({ error: error.message });
    }
}
// 获取详细视频
exports.GetDetailVideo = async (req, res) => {
        const userid = req.user._id;
        const { videoID } = req.query;
        if(userid){
            try {
            const videodetail = await Videostats.find({ videoID: videoID })
                .populate('videoID') // 核心代码：自动合并
            const existingLike = await Like.findOne({ userId: userid, videoId: videoID });
            const existingCollect = await Collection.findOne({ userId: userid, videoId: videoID });
            const type = {
                islike: false,
                iscollect: false,
                isdislike: false,
                isdiscollect: false,
            }
            if (existingLike) {
                if (existingLike.type == 1) {
                    type.islike = true
                } else if (existingLike.type == -1) {
                    type.isdislike = true
                }
            }
            if (existingCollect) {
                if (existingCollect.type == 1) {
                    type.iscollect = true
                } else if (existingCollect.type == -1) {
                    type.isdiscollect = true
                }
            }
            
            const timeline = await Danmu.find({ videoID: videoID })
                                        .select('time -_id') 
                                        .sort({ time: 1 })
                                        .lean(); // 使用 lean() 提升查询性能

            res.status(200).json({ code: 200, message: '成功', data: videodetail, type: type, danmutimeline: timeline })
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: error.message });
        }
    }else{
        try{
            const videodetail = await Videostats.find({ videoID: videoID })
                .populate('videoID') // 核心代码：自动合并
            const timeline = await Danmu.find({ videoID: videoID })
                                        .select('time -_id') 
                                        .sort({ time: 1 })
                                        .lean(); // 使用 lean() 提升查询性能
            res.status(200).json({ code: 200, message: '成功', data: videodetail, type: type, danmutimeline: timeline })
        } catch (error) {
            console.error(error);
            res.status(500).json({ error: error.message });
        }
    }
    
}

// 保存观看记录 - 核心功能：正确处理倍速下的进度记录
exports.SaveWatchProgress = async (req, res) => {
    try {
        const { _id: userID } = req.user; // 从JWT获取用户ID
        const { videoID, currentTime, duration, playbackRate = 1 } = req.body;

        if (!videoID || currentTime === undefined || !duration) {
            return res.status(400).json({
                error: '缺少必要字段: videoID, currentTime, duration'
            });
        }

        // currentTime 是视频的实际内容时长（秒数），已正确处理倍速
        // playbackRate 只是记录当前倍速，不影响进度计算

        const isCompleted = currentTime >= duration * 0.95; // 看完95%视频视为已完成

        const watchRecord = await WatchHistory.findOneAndUpdate(
            { userID, videoID },
            {
                currentTime: Math.min(currentTime, duration), // 防止超过视频时长
                duration,
                playbackRate,
                isCompleted,
                lastWatchedAt: new Date(),
                $inc: { totalWatchDuration: Math.max(0, currentTime) } // 累计观看时长
            },
            { upsert: true, new: true } // 如果不存在则创建
        );

        res.status(200).json({
            message: '观看进度保存成功',
            data: {
                currentTime: watchRecord.currentTime,
                isCompleted: watchRecord.isCompleted,
                lastWatchedAt: watchRecord.lastWatchedAt
            }
        });
    } catch (error) {
        console.error('SaveWatchProgress error:', error);
        res.status(500).json({ error: error.message });
    }
};

// 获取观看记录
exports.GetWatchProgress = async (req, res) => {
    try {
        const { _id: userID } = req.user;
        const { videoID } = req.query;

        if (!videoID) {
            return res.status(400).json({ error: '缺少videoID' });
        }

        const watchRecord = await WatchHistory.findOne({ userID, videoID });

        if (!watchRecord) {
            // 没有观看记录，返回0秒
            return res.status(200).json({
                data: {
                    watchRecord: watchRecord,
                    currentTime: 0,
                    playbackRate: 1,
                    isCompleted: false
                }
            });
        }

        res.status(200).json({
            data: {
                currentTime: watchRecord.currentTime,
                playbackRate: watchRecord.playbackRate,
                isCompleted: watchRecord.isCompleted,
                lastWatchedAt: watchRecord.lastWatchedAt,
                totalWatchDuration: watchRecord.totalWatchDuration
            }
        });
    } catch (error) {
        console.error('GetWatchProgress error:', error);
        res.status(500).json({ error: error.message });
    }
};

// 获取用户最近观看的视频列表
exports.GetRecentWatchedVideos = async (req, res) => {
    try {
        const { _id: userID } = req.user;
        const { limit = 10, skip = 0 } = req.query;

        const recentVideos = await WatchHistory.find({ userID })
            .populate('videoID')
            .sort({ lastWatchedAt: -1 })
            .limit(parseInt(limit))
            .skip(parseInt(skip));

        const total = await WatchHistory.countDocuments({ userID });

        res.status(200).json({
            data: recentVideos,
            total
        });
    } catch (error) {
        console.error('GetRecentWatchedVideos error:', error);
        res.status(500).json({ error: error.message });
    }
}

// 切换视频喜欢状态
exports.likevideo = async (req, res) => {
    try {
        // 1. 获取用户ID和视频ID
        const userid = req.user._id;
        const videoid = req.body.videoId;

        // 2. 查找是否已经存在点赞记录
        const existingLike = await Like.findOne({ userId: userid, videoId: videoid });

        // 3. 查找视频统计信息
        const videodetail = await Videostats.findOne({ videoID: videoid });

        // 初始化返回的类型状态
        let type = {
            islike: false , // 确保初始化这个字段
            isdislike:false
        };

        if (existingLike) {
            // --- 情况 A: 记录已存在，执行更新逻辑 ---
            if (existingLike.type === 1) {
                // 取消点赞 (1 -> -1)
                existingLike.type = -1;
                type.isdislike = true;
            } else {
                // 重新点赞 (-1 -> 1)
                existingLike.type = 1;
                type.islike = true;
            }
            // 保存更改
            await existingLike.save();

            // 更新点赞计数
            if (videodetail) {
                videodetail.likeCount = await Like.countDocuments({ videoId: videoid, type: 1 });
                await videodetail.save(); // 记得保存视频统计信息
            }
        } else {
            // --- 情况 B: 记录不存在，执行新增逻辑 ---
            // 修复点：不要使用 'const res'，直接使用 'new Like' 并保存
            const newLikeRecord = new Like({
                userId: userid,      // 确保字段名与 Schema 一致
                videoId: videoid,    // 确保字段名与 Schema 一致
                type: 1
            });

            await newLikeRecord.save();

            type.islike = true; // 新增时通常视为点赞状态

            // 更新视频统计信息
            if (videodetail) {
                videodetail.likeCount = await Like.countDocuments({ videoId: videoid, type: 1 });
                await videodetail.save();
            }
        }

        // 4. 统一返回结果
        // 修复点：这里的 res 是 express 的响应对象，没有被遮蔽
        return res.status(200).json({
            type: type,
            likecount: videodetail ? videodetail.likeCount : 0
        });

    } catch (error) {
        console.error('likevideo error:', error);
        // 专门处理重复键错误，返回更友好的提示
        if (error.code === 11000) {
            return res.status(400).json({ error: "点赞记录已存在或数据重复" });
        }
        return res.status(500).json({ error: error.message });
    }
}

// 切换视频收藏状态
exports.collectvideo = async (req, res) => {
    try {
        // 1. 获取用户ID和视频ID
        const userid = req.user._id;
        const videoid = req.body.videoId;

        // 2. 查找是否已经存在收藏记录
        const existingCollect = await Collection.findOne({ userId: userid, videoId: videoid });

        // 3. 查找视频统计信息
        const videodetail = await Videostats.findOne({ videoID: videoid });

        // 初始化返回的类型状态
        let type = {
            iscollect: false,
            isdiscollect: false
        };

        if (existingCollect) {
            // --- 情况 A: 记录已存在，执行更新逻辑 ---
            if (existingCollect.type === 1) {
                // 取消收藏 (1 -> -1)
                existingCollect.type = -1;
                type.isdiscollect = true;
            } else {
                // 重新收藏 (-1 -> 1)
                existingCollect.type = 1;
                type.iscollect = true;
            }
            // 保存更改
            await existingCollect.save();

            // 更新收藏计数
            if (videodetail) {
                videodetail.collectionCount = await Collection.countDocuments({ videoId: videoid, type: 1 });
                await videodetail.save(); // 记得保存视频统计信息
            }

        } else {
            // --- 情况 B: 记录不存在，执行新增逻辑 ---
            const newCollectRecord = new Collection({
                userId: userid,      // 确保字段名与 Schema 一致
                videoId: videoid,    // 确保字段名与 Schema 一致
                type: 1
            });

            await newCollectRecord.save();

            type.iscollect = true;

            // 更新视频统计信息
            if (videodetail) {
                videodetail.collectionCount = await Collection.countDocuments({ videoId: videoid, type: 1 });
                await videodetail.save();
            }
        }

        // 4. 统一返回结果
        return res.status(200).json({
            type: type,
            collectcount: videodetail ? videodetail.collectionCount : 0
        });

    } catch (error) {
        console.error('collectvideo error:', error);
        // 专门处理重复键错误，返回更友好的提示
        if (error.code === 11000) {
            return res.status(400).json({ error: "收藏记录已存在或数据重复" });
        }
        return res.status(500).json({ error: error.message });
    }
}

// 提交弹幕
exports.danmaku = async (req, res) => {
    try {
        const { _id: userID } = req.user;
        const { videoId, content, color, startTime } = req.body;
        if (!videoId || !content || !startTime) {
            return res.status(400).json({ error: '缺少必要字段: videoId, content, startTime' });
        }
        const danmakuCount = await Danmu.countDocuments({ videoID: videoId });
        const danmuhost = await User.findById(userID);
        const newDanmaku = new Danmu({
            videoID: videoId,
            userid: userID,
            content,
            color,
            seq: danmakuCount + 1, // 保持弹幕顺序
            username: danmuhost ? danmuhost.username : '未知用户',
            userAvatar: danmuhost ? danmuhost.avatarImage : '', // 假设用户模型有 avatarImage 字段
            // 时间为当前视频的播放时间，前端需要传递过来，单位为秒
            time: startTime ? new Date(startTime) : new Date(0) // 如果没有提供startTime，默认为0
        });
        await newDanmaku.save();
        console.log('New danmaku saved:', newDanmaku);
        const videodetail = await Videostats.findOne({ videoID: videoId });
        if (videodetail) {
            videodetail.commentCount = await Danmu.countDocuments({ videoID: videoId });
            console.log('Updated comment count:', videodetail.commentCount);
            await videodetail.save();
        }
        // 实时推送弹幕到已加入该视频房间的客户端
        try {
            const { getIo } = require('../config/websocket');
            const io = getIo();
            // 推荐客户端在观看视频时加入以 videoId 为 room 的房间： socket.join(videoId)
            const sockets = await io.in(videoId).fetchSockets();
            console.log(`👀 房间 ${videoId} 当前在线人数: ${sockets.length}`);
            if (sockets.length === 0) {
                console.log(`⚠️ 房间 ${videoId} 没有在线用户，跳过弹幕推送`);
                return res.status(200).json({ message: '弹幕提交成功，但当前没有在线用户接收', data: newDanmaku, danmakuCount: videodetail ? videodetail.commentCount : 0 });
            } else {
                console.log(111111111111111111,'Emitting newDanmu to room:', videoId, 'Content:', newDanmaku,newDanmaku.toObject());
                io.to(videoId).emit('newDanmu', newDanmaku.toObject());
                console.log('newDanmu emitted successfully');
            }
        } catch (err) {
            // socket 未初始化或发送失败时不影响主流程
            // eslint-disable-next-line no-console
            console.warn('Emit newDanmu skipped:', err.message || err);
        }

        res.status(200).json({ message: '弹幕提交成功', data: newDanmaku, danmakuCount: videodetail ? videodetail.commentCount : 0 });
    } catch (error) {
        console.error('danmaku error:', error);
        return res.status(500).json({ error: error.message });
    }
}

// 根据时间轴获取部分弹幕
exports.GetDanmuBatch = async (req, res) => {
    const { videoId, startTime, endTime } = req.query;
    try {
        const start = parseFloat(startTime);
        const end = parseFloat(endTime);
        console.log(`Fetching danmu batch for videoID: ${videoId}, startTime: ${start}, endTime: ${end}`);
        // 查询该时间段内的所有弹幕
        console.log(`Querying Danmu with videoID: ${videoId}, time >= ${new Date(start).toISOString()}, time <= ${new Date(end).toISOString()}`);
        console.log(11111111111, start, end)
        const batch = await Danmu.find({
            videoID: videoId,
            time: { $gte: start, $lte: end }
        })
        .sort({ time: 1 })
        .lean()
        .select('_id time content likeCount username '); // 不返回回复列表，减少数据量

        console.log(`Found ${batch.length} danmu in the specified time range.`);
        res.status(200).json({ code: 200, message: '获取弹幕批次成功', data: batch });
    } catch (error) {
        console.error(error);
        res.status(500).json({ code: 500, error: error.message });
    }
};

// 获取弹幕
exports.GetDanmaku = async (req, res) => {
    try {
        const { videoId } = req.query;
        const start = Number(req.query.start || 0)
        const end = Number(req.query.end || start + 30)
        const startTime = new Date(start * 1000);
        const endTime = new Date(end * 1000);
        
        const type = {
                islike: false,
                isdislike:false
        }
        if (!videoId) {
            return res.status(400).json({ error: '缺少必要字段: videoId' });
        }
        
        const danmuscount = await Danmu.countDocuments({ videoID: videoId });
        if (danmuscount <= 30) {
            isfullreplyshow = true;
            const danmus = await Danmu.find({ videoID: videoId }).sort({ time: 1 }).lean();
            return res.status(200).json({ message: '获取弹幕成功', data: danmus });
            danmus.forEach(async danmu => {
                // 将创建弹幕的时间调整为合适的时间，24小时之内按照小时计量，7天使内按照天计量，超过7天按照日期计量
                danmu.time = new Date(danmu.createAT).getTime() - new Date().getTime();
                danmu.time = toTime(danmu.time);
                if (req.user) {
                    const existingLike = await Danmulike.findOne({ userId: req.user._id, videoId: videoId, danmuId: danmu._id, type: 1 });
                    const existingDislike = await Danmulike.findOne({ userId: req.user._id, videoId: videoId, danmuId: danmu._id, type: -1 });
                    if (existingLike) {
                        type.islike = true;
                    } else {
                        type.islike = false;
                    }
                    if (existingDislike) {
                        type.isdislike = true;
                    } else {
                        type.isdislike = false;
                    }
                } else {
                    type.islike = false;
                    type.isdislike = false;
                }
                danmu.islike = type.islike;
                danmu.isdislike = type.isdislike;
            });
        }else{
            isfullreplyshow = false;
            const danmus = await Danmu
            .find({
              videoID: videoId,
              time: {
                $gte: startTime,
                $lt: endTime
              }
            })
            .sort({ time: 1 })
            .lean()
            .limit(30) // 限制最多返回30条弹幕，防止数据过大
            res.status(200).json({ message: '获取弹幕成功', data: danmus });
        }
    } catch (error) {
        console.error('GetDanmaku error:', error);
        return res.status(500).json({ error: error.message });
    }
}

// 提交回复弹幕
exports.replydanmaku = async (req, res) => {
    try {
        const { _id: userID } = req.user;
        const { videoId, danmuId, content } = req.body;
        if (!videoId || !danmuId || !content) {
            return res.status(400).json({ error: '缺少必要字段: videoId, danmuId, content' });
        }
        const replyCount = await ReplyDanmu.countDocuments({ videoId: videoId, danmuId: danmuId });
        const danmuhost = await User.findById(userID);
        const newReplyDanmaku = new ReplyDanmu({
            videoId: videoId,
            danmuId: danmuId,
            userId: userID,
            content,
            username: danmuhost ? danmuhost.username : '未知用户',
            userAvatar: danmuhost ? danmuhost.avatarImage : '', // 假设用户模型有 avatarImage 字段
            seq: replyCount + 1,
            time: new Date()
        });
        await newReplyDanmaku.save();
        const videodetail = await Videostats.findOne({ videoID: videoId });
        const danmudetail = await Danmu.findById(danmuId);
        if (videodetail && danmudetail) {
            videodetail.replyNum = await ReplyDanmu.countDocuments({ videoId: videoId, danmuId: danmuId });
            console.log(11111111111111111111111111111111,'Updated reply count1:', videodetail.replyNum);
            await videodetail.save();
            danmudetail.replyNum = await ReplyDanmu.countDocuments({ videoId: videoId, danmuId: danmuId });
            console.log('Updated reply count2:', danmudetail.replyNum);
            await danmudetail.save();
        }
        res.status(200).json({ message: '回复弹幕提交成功', data: newReplyDanmaku });
    } catch (error) {
        console.error('replydanmaku error:', error);
        return res.status(500).json({ error: error.message });
    }
}

// 获取回复弹幕
exports.GetReplyDanmaku = async (req, res) => {
    try {
        const { videoId, danmuId } = req.query;
        if (!videoId || !danmuId) {
            return res.status(400).json({ error: '缺少必要字段: videoId, danmuId' });
        }
        let isfullreplyshow = false; // 是否全量展示回复弹幕，默认为false，超过30条弹幕时才开启
        if (await ReplyDanmu.countDocuments({ videoId: videoId, danmuId: danmuId }) <= 30) {
            isfullreplyshow = true;
        }else{
            isfullreplyshow = false;
        }
        const replyDanmakus = await ReplyDanmu
            .find({ videoId: videoId, danmuId: danmuId })
            .sort({ seq: 1 })
            .lean()
            .limit(30) // 限制最多返回30条回复弹幕，防止数据过大;
        replyDanmakus.forEach(danmu => {
                // 将创建弹幕的时间调整为合适的时间，24小时之内按照小时计量，7天使内按照天计量，超过7天按照日期计量
                danmu.time = new Date(danmu.createAT).getTime()
                danmu.time = toTime(danmu.time);
            });
        res.status(200).json({ message: '获取回复弹幕成功', data: replyDanmakus, isfullreplyshow: isfullreplyshow });
    } catch (error) {
        console.error('GetReplyDanmaku error:', error);
        return res.status(500).json({ error: error.message });
    }
}

// 切换回复弹幕点赞状态
exports.likedanmu = async (req, res) => {
    try {
        const { _id: userID } = req.user;
        const { videoId, danmuId } = req.body;
        if (!danmuId) {
            return res.status(400).json({ error: '缺少必要字段: danmuId' });
        }
        const existingLike = await Danmulike.findOne({ userId: userID, videoId: videoId, danmuId: danmuId });
        let type = {
            islike: false,
            isdislike: false
        }
        if (existingLike) {
            if (existingLike.type == 1) {
                existingLike.type = -1;
                type.isdislike = true;
            } else {
                existingLike.type = 1;
                type.islike = true;
            }
            await existingLike.save();
        } else {
            const newLikeRecord = new Danmulike({
                userId: userID,
                videoId: videoId,
                danmuId: danmuId,
                type: 1
            });
            await newLikeRecord.save();
            type.islike = true;
        }
        const likeCount = await Danmulike.countDocuments({ videoId: videoId, danmuId: danmuId, type: 1 });
        await Danmu.findByIdAndUpdate(danmuId, { likenumber: likeCount });
        return res.status(200).json({
            type: type,
            likecount: likeCount
        });
    }
        catch (error) {
        console.error('likeReplyDanmaku error:', error);
        if (error.code === 11000) {
            return res.status(400).json({ error: "点赞记录已存在或数据重复" });
        }
        return res.status(500).json({ error: error.message });
    }     
}

// 获取评论，点赞状态
exports.GetDanmuList = async (req, res) => {
    try {
        const { videoId } = req.query;
        if (!videoId) {
            return res.status(400).json({ error: '缺少必要字段: videoId' });
        }
        const danmus = await Danmu.find({ videoID: videoId }).sort({ time: -1 }).lean();
        const danmuIds = danmus.map(danmu => danmu._id);
        const userId = req.user ? req.user._id : null;
        if (userId) {
            const likedDanmus = await Danmulike.find({ userId: userId, danmuId: { $in: danmuIds }, type: 1 });
            likedDanmuIds = likedDanmus.map(like => like.danmuId.toString());
        }
        const danmuList = danmus.map(danmu => ({
            ...danmu,
            isLiked: likedDanmuIds.includes(danmu._id.toString()),
            posttime: toTime(new Date(danmu.posttime).getTime())
        }));
        res.status(200).json({ message: '获取评论成功', data: danmuList });
    } catch (error) {
        console.error('GetDanmuLikelist error:', error);
        return res.status(500).json({ error: error.message });
    }
}