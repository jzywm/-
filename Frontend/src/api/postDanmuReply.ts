import request from '@/utils/Interceptor'

export async function postDanMuReply(videoId: string, danmuId: string, content: string ) {
  try {
    const response = await request(`/video/postreplydanmaku`, {
      method: 'post',
      data: {
        videoId: videoId,
        danmuId: danmuId,
        content: content,
      }
    }
    )
    const data = response.data
    return data;
  } catch (error) {
    console.error("Error sending code:", error);
    return { code: 500, message: "发送弹幕失败，请稍后重试" };
  }
}