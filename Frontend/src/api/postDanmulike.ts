import request from '@/utils/Interceptor'

export async function postDanMuLike(videoId: string, danmuId: string) {
  try {
    const response = await request(`/video/postlikedanmu`, {
      method: 'post',
      data: {
        videoId: videoId,
        danmuId: danmuId, // 点赞的是视频，所以danmuId传空字符串
      }
    }
    )
    const data = response.data
    return data;
  } catch (error) {
    console.error("Error sending code:", error);
    return { code: 500, message: "点赞失败，请稍后重试" };
  }
}