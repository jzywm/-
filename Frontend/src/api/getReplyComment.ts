import request from '@/utils/Interceptor'

export async function getreplycomment(videoId: string, danmuId: string) {
  try {
    const response = await request(`/video/getreplydanmaku`, {
      method: 'get',
      params: {
        videoId: videoId,
        danmuId: danmuId,
      }
    }
    )
    const data = response.data
    return data;
  } catch (error) {
    console.error("Error sending code:", error);
    return { code: 500, message: "获取弹幕回复失败，请稍后重试" };
  }
}