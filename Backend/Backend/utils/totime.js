// 获取时间差，返回相对时间字符串
export const toTime = (timestamp) => {
    const now = new Date();
    const timeDiff = now.getTime() - timestamp;

    if (timeDiff < 0) {
        return '刚刚';
    } else if (timeDiff < 60 * 1000) {
        return Math.floor(timeDiff / 1000) + '秒前';
    } else if (timeDiff < 60 * 60 * 1000) {
        return Math.floor(timeDiff / (60 * 1000)) + '分钟前';
    } else if (timeDiff < 24 * 60 * 60 * 1000) {
        return Math.floor(timeDiff / (60 * 60 * 1000)) + '小时前';
    } else if (timeDiff < 7 * 24 * 60 * 60 * 1000) {
        return Math.floor(timeDiff / (24 * 60 * 60 * 1000)) + '天前';
    } else {
        return new Date(timestamp).toLocaleDateString();
    }
};