const { body, query, validationResult } = require('express-validator');
const errorBack = require('./errorBack');

exports.validatePostVideo = errorBack([
    body('title')
        .notEmpty().withMessage('Username is required').bail()
        .isLength({ min: 3, max: 20 }).withMessage('Vedio title must be between 3 and 20 characters'),
    body('tags')
        .notEmpty().withMessage('tags is required').bail(),
    body('description')
        .notEmpty().withMessage('description is required').bail()
        .isLength({ min: 3, max: 60 }).withMessage('Vedio title must be between 3 and 60 characters'),
    body('videourl')
        .notEmpty().withMessage('videourl is required').bail(),
    body('coverurl')
        .notEmpty().withMessage('coverurl is required').bail()
])

exports.validateGetVideoList = errorBack([
    query('page').optional().isInt().withMessage('Page must be an integer'),
    query('limit').optional().isInt().withMessage('Limit must be an integer')
])

exports.validateGetDetailVideo = errorBack([
    query('videoID')
        .notEmpty().withMessage('Video ID is required')
        .isString().withMessage('Video ID must be a string')
])

exports.likevideo = errorBack([
    body('videoId')
        .notEmpty().withMessage('Video ID is required,11111111111111')
        .isString().withMessage('Video ID must be a string')
])

exports.collectvideo = errorBack([
    body('videoId')
        .notEmpty().withMessage('Video ID is required')
        .isString().withMessage('Video ID must be a string')
])

exports.getdanmaku = errorBack([
    query('videoId')
        .notEmpty().withMessage('Video ID is required')
        .isString().withMessage('Video ID must be a string'),
    query('content')
        .notEmpty().withMessage('Danmaku content is required')
        .isLength({ max: 200 }).withMessage('Danmaku content must be less than 200 characters'),
    query('color')
        // 如果没有提供颜色，默认为白色
        .default('#FFFFFF')
        .isHexColor().withMessage('Color must be a valid hex color code'),
    query('start')
        .optional()
        .isISO8601().withMessage('StartTime must be a valid date'),
])

exports.danmaku = errorBack([
    body('videoId')
        .notEmpty().withMessage('Video ID is required')
        .isString().withMessage('Video ID must be a string'),
    body('content')
        .notEmpty().withMessage('Danmaku content is required')
        .isLength({ max: 200 }).withMessage('Danmaku content must be less than 200 characters'),
    body('color')
        // 如果没有提供颜色，默认为白色
        .default('#FFFFFF')
        .isHexColor().withMessage('Color must be a valid hex color code'),
    body('startTime')
        .optional()
        .isNumeric().withMessage('StartTime must be a valid number'),
    ])

exports.replydanmaku = errorBack([
    body('videoId')
        .notEmpty().withMessage('Video ID is required').bail()
        .isString().withMessage('Video ID must be a string').bail(),
    body('danmuId')
        .notEmpty().withMessage('Danmaku ID is required')
        .isString().withMessage('Danmaku ID must be a string').bail(),
    body('content')
        .notEmpty().withMessage('Reply content is required')
        .isLength({ max: 200 }).withMessage('Reply content must be less than 200 characters'),
])

exports.GetReplyDanmaku = errorBack([
    query('videoId')
        .notEmpty().withMessage('Video ID is required')
        .isString().withMessage('Video ID must be a string'),
    query('danmuid')
        .notEmpty().withMessage('Danmaku ID is required')
        .isString().withMessage('Danmaku ID must be a string'),
])

exports.likedanmu = errorBack([
    body('videoId')
        .notEmpty().withMessage('Video ID is required')
        .isString().withMessage('Video ID must be a string'),
    body('danmuId')
        .notEmpty().withMessage('Danmaku ID is required')
        .isString().withMessage('Danmaku ID must be a string'),
])

exports.getdanmulist = errorBack([
    query('videoId')
        .notEmpty().withMessage('Video ID is required')
        .isString().withMessage('Video ID must be a string'),
]) 

exports.getdanmubatch = errorBack([
    query('videoId')
        .notEmpty().withMessage('Video ID is required')
        .isString().withMessage('Video ID must be a string'),
    query('startTime')
        .notEmpty().withMessage('Start time is required')
        .isNumeric().withMessage('Start time must be a number'),
    query('endTime')
        .notEmpty().withMessage('End time is required')
        .isNumeric().withMessage('End time must be a number'),
])