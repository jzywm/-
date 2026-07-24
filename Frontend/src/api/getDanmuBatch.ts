import request from '@/utils/Interceptor'

export async function getdanmubatch(videoId: string, startTime: number, endTime: number) {
  try {
    const response = await request(`/video/getdanmakuByTimeline`, {
      method: 'get',
      params: {
        videoId: videoId,
        startTime: startTime, // 转换为毫秒
        endTime: endTime  // 转换为毫秒
      }
    }
    )
    const data = response.data
    return data;
  } catch (error) {
    console.error("Error sending code:", error);
    return { code: 500, message: "获取视频详情失败，请稍后重试" };
  }
}