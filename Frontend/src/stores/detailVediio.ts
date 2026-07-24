import { defineStore } from 'pinia'
import { getDetailVideo } from '@/api/getDetailVideo'
import { getCommentList } from '@/api/getCommentList'
import { postAiXin } from '@/api/postAixin'
import { postDanMu } from '@/api/postComment'
import { postDanMuLike } from '@/api/postDanmulike'
import { postCollection } from '@/api/postCollect'
import { postDanMuReply } from '@/api/postDanmuReply'
import { getreplycomment } from '@/api/getReplyComment'
import { getdanmubatch } from '@/api/getdanmubatch'
import { useUserStore } from './user'
import  formatDuration  from '@/hooks/tolonger'

import { joinRoom as socketJoinRoom, leaveRoom as socketLeaveRoom } from '@/utils/socket'



interface DetailVideo {
  _id: string,
  videoID: {
    __v: number,
    _id: string,
    coverurl: string,
    createAT: string,
    description: string,
    hostID: string,
    hostName: string,
    avatar:string,
    longer: number,
    title: string,
    updateAT: string,
    videourl: string,
  },
  likeCount: number,
  commentCount: number,
  collectionCount: number,
  shareCount: number,
  playCount: number,
  danmuCount: number,
  tab: number,
  createAT: string,
  updateAT: string,
  __v: number,
}
interface ReplyItem {
  id: number;
  content: string;
  userid: number;
  username: string;
  useravatarurl: string; // 注意：回复里是 useravatarurl
  likenum: number;
  images: string[]; // 假设图片是字符串数组
  posttime: string;
  ip: string;
  isLike: boolean;
  isDislike: boolean;
  nolike: boolean;
  replyNum: number;
  isAuthor: boolean;
}
interface CommentItem {
  _id: number;
  videoID: string;
  likeCount: string;
  userid: string;
  content: string;
  seq: number;
  time: string;
  userAvatar: string;
  username: string;
  likenumber: number;
  createAT: string;
  updateAT: string;
  replyNum: number;
  isfullreplyshow: boolean; // 是否显示全部回复
  __v: number;
  isLiked: boolean;
  isDisliked: boolean;
  images: string[];
  replylist: ReplyItem[]; // 核心：嵌套了回复数组
}

interface VideoControl {
  playVideo(): void;
  pauseVideo(): number;
  setVolume(volume: number): void;
  setPlaybackRate(rate: number): void;
  setCurrentTime(time: number): void;
  getCurrentTime(): number;
  getDuration(): number;
  videoRef?: { value: HTMLVideoElement | null };
}

declare global {
  interface Window {
    videoControl?: VideoControl;
  }
}


export const useDetailVideoStore = defineStore('detailVideo', {
  state: () => ({
    lasttime: 0,
    danmuArea: 50,
    fontsize: 24,
    speed: 2,
    isLoading: false,
    danmuplay: true,
    danmuplayheight: 50,
    pause: false,
    time: "0:0",
    commentCount: 0,
    activeid: 3,
    isShowCommentList: false,
    isLogin: false,
    continueplay: true,
    clear: true,
    soundnum: 10,
    isLike: false,
    isdisLike: false,
    isCollect: false,
    isdisCollect:false,
    commentcontent: '',
    longer: '',
    isConnected : false,
    // 当前加入的房间 id（用于判断是否已在房间内）
    currentRoom: null as string | null,
    isInRoom: false,
    danmulist: [] as CommentItem[],
    replydanmuid: '' as string,
    // 用于接收来自 websocket 的实时弹幕数据（通用结构）
    danmakuList: [] as any[],
    replydanmu: {
      replydanmuid: '11111' as string,
      replydanmuhostname: '22222' as string,
      replydanmucontent: '33333' as string,
    },
    timeline : <{ time: number }[]>([]),
    commentlist: [
      // {
      //   id: 1,
      //   content: '评论是一',
      //   userid: 1232,
      //   username: '假装有网名',
      //   hostavatarurl: '123',
      //   likenum: 1234,
      //   posttime: '2月1日',
      //   ip: '广东',
      //   isLike: false,
      //   nolike: false,
      //   replyNum: 1234,
      //   isAuthor: false,
      //   images: [],
      //   replylist: [
      //     {
      //       isAuthor: true,
      //       id: 2,
      //       content: '评论二',
      //       userid: 1232,
      //       username: '假装有网名',
      //       useravatarurl: '123',
      //       likenum: 1234,
      //       images: [

      //       ],
      //       posttime: '2月1日',
      //       ip: '广东',
      //       isLike: false,
      //       nolike: false,
      //       replyNum: 1234,
      //     }
      //   ],
      // },
      // {
      //   id: 1,
      //   videourl: '',
      //   coverurl: '',
      //   content: '评论是一',
      //   userid: 1232,
      //   username: '假装有网名',
      //   hostavatarurl: '123',
      //   likenum: 1234,
      //   posttime: '2月1日',
      //   ip: '广东',
      //   isLike: false,
      //   nolike: false,
      //   replyNum: 1234,
      //   isAuthor: false,
      //   images: [],
      //   replylist: [
      //     {
      //       isAuthor: true,
      //       id: 2,
      //       content: '评论二',
      //       userid: 1232,
      //       username: '假装有网名',
      //       useravatarurl: '123',
      //       likenum: 1234,
      //       images: [

      //       ],
      //       posttime: '2月1日',
      //       ip: '广东',
      //       isLike: false,
      //       nolike: false,
      //       replyNum: 1234,
      //     }
      //   ],
      // }
    ] as CommentItem[] 
    ,
    // 当前展开回复的评论 id（字符串）
    commentreplyshowid: '' as string,
    // 全部评论数量
    commentallnumber: 0,
    detailVideo: {
      // _id: '69e60a634b31a916cd0bd8b7',
      // videoID: {
      //   __v: 0,
      //   _id: '69e60a634b31a916cd0bd8b6',
      //   coverurl: 'https://jiaruihangdouyin.oss-cn-beijing.aliyuncs.com//douyin/works/cover/2026/04/20/9dfa89b5-3ff8-4700-9068-7169309b84c9',
      //   createAT: '2026-04-20T11:13:39.112Z',
      //   description: '1111111111',
      //   hostID: '69ce63675e633c8cf40a92fd',
      //   hostName: 'jiaqwe1231',
      //   longer: 295.310998,
      //   title: '111111111',
      //   updateAT: '2026-04-20T11:13:39.112Z',
      //   videourl: 'https://jiaruihangdouyin.oss-cn-beijing.aliyuncs.com//douyin/works/video/2026/04/20/31673c1b-bf2b-436e-bee9-5a3525ed2a81',
      // },
      // likeCount: 0,
      // commentCount: 0,
      // collectionCount: 0,
      // shareCount: 0,
      // playCount: 0,
      // danmuCount: 0,
      // tab: 2,
      // createAT: '2026-04-20T11:13:39.116Z',
      // updateAT: '2026-04-20T11:13:39.116Z',
      // __v: 0,
    } as DetailVideo
  }),
  actions: {
    handleTabclick( id: number ) {
      this.activeid = id
    },
    async getdetailvideo( videoId: string ) {
      try{
        this.isLoading = true
        const res = await getDetailVideo( videoId )
        console.log(666666,res?.data[0])
        this.detailVideo = res?.data[0]
        this.isLike = res?.type.islike
        this.isdisLike = res?.type.isdislike
        this.isCollect = res?.type.iscollect
        this.isdisCollect = res?.type.isdiscollect
        this.timeline = res?.danmutimeline || []
        console.log(this.detailVideo)
        if (res) {
          const time = formatDuration(this.detailVideo.videoID?.longer as number) as string
          this.longer = time
          }
        }catch (error) {
      // 3. 处理请求失败的情况
      console.error('获取视频详情失败:', error)
    } finally {
      this.isLoading = false
    }
    },
    async getcommentList( videoId: string ) {
      const res = await getCommentList(videoId)
      // 保证每条评论有 isfullreplyshow 字段并更新总数
      this.commentlist = (res.data as CommentItem[]).map(item => ({ ...item, isfullreplyshow: false })) as CommentItem[]
      this.commentallnumber = this.commentlist.length
      console.log(11111111111111111111111,res)
    },
    async getreplycomment( videoId: string, danmuId: string ) {
      const res = await getreplycomment(videoId, danmuId)
      const comment = this.commentlist.find(c => String(c._id) === String(danmuId))
      if (comment) {
        comment.replylist = res.data as ReplyItem[]
        comment.isfullreplyshow = res.isfullreplyshow
        this.commentreplyshowid = String(danmuId)
      }
    },
    async getdanmubatch( videoId: string, startTime: number, endTime: number ) {
      const res = await getdanmubatch(videoId, startTime, endTime)
      console.log(res)
      return res
    },
    async likeVideo( videoId: string ) {
      const user = useUserStore()
      if (user.islodin) {
        const res = await postAiXin(videoId)
        console.log(res)
        this.detailVideo.likeCount = res?.likecount
        this.isLike = res?.type.islike
        this.isdisLike = res?.type.isdislike
        console.log(res?.likecount)
      } else {
        // 如果用户没有登录，提示用户登录
        alert('请先登录')
        return
      }
    },
    async collectVideo( videoId: string ) {
      const user = useUserStore()
      if (user.islodin) {
        const res = await postCollection(videoId)
        console.log(11111111111111111111111,res)
        this.detailVideo.collectionCount = res?.collectcount
        this.isCollect = res?.type.iscollect
        this.isdisCollect = res?.type.isdiscollect
      } else {
        // 如果用户没有登录，提示用户登录
        alert('请先登录')
        return
      }
    },
    async postComment(content: string) {
      const user = useUserStore()
      if (!user.islodin) {
        // 如果用户没有登录，提示用户登录
        alert('请先登录')
        return
      }
      const currentTime = await this.getCurrentTime()
      const res = await postDanMu ( this.detailVideo.videoID._id , content, currentTime )
      console.log(123132131321321321311,res)
      // 保证新数据结构一致
      this.commentlist = (res.data.commentlist as CommentItem[])
      this.commentallnumber = this.commentCount +1
      this.commentCount = res.data.commentCount
      this.commentcontent = ''
      this.detailVideo.commentCount = res.danmakuCount
    },
    async postreplydanmaku(danmaku: string) {
      const res = await postDanMuReply(this.detailVideo.videoID._id, this.replydanmu.replydanmuid, danmaku )
      this.replydanmu.replydanmucontent = ''
    },
    async toggledanmulike(videoId: string, danmuId: string) {
      const user = useUserStore()
      if (!user.islodin) {
        // 如果用户没有登录，提示用户登录
        alert('请先登录')
        return
      }
      const res = await postDanMuLike(videoId, danmuId)
      console.log(res)
      // 更新对应评论的点赞状态和数量
      // 将数据更新到弹幕的数组当中
      
      const comment = this.commentlist.find(c => String(c._id) === String(danmuId))
      if (comment) {
        comment.likeCount = res?.likecount
        comment.isLiked = res?.type.islike
        comment.isDisliked = res?.type.isdislike
      }
    },

    // ========== 视频控制方法 ==========
    pauseVideo() {
      const videoControl = document.querySelector('#detailVideoSrc')?.querySelector('video')
      if (videoControl) {
        const currentTime:string = formatDuration(videoControl.currentTime as number) as string
        this.time = currentTime
        videoControl.pause()
        this.pause = true
        console.log(this.pause)
        return videoControl.currentTime
      }
    },
    
    playVideo(time:number) {
      const videoControl = document.querySelector('#detailVideoSrc')?.querySelector('video')
      if (videoControl) {
        // 在播放前尽量设置到目标时间，避免刷新后仍停留在起始位
        try {
          if (typeof time === 'number' && !isNaN(time) && time > 0) {
            // 仅在差异明显时设置，减少不必要的seek
            if (Math.abs((videoControl.currentTime || 0) - time) > 0.1) {
              videoControl.currentTime = time
            }
          }
        } catch (e) {
          console.warn('set currentTime failed', e)
        }

        // 更新显示时间为当前视频时间
        this.time = formatDuration(videoControl.currentTime as number) as string
        const playResult = videoControl.play()
        // 兼容 play 返回 Promise 的浏览器行为
        if (playResult && typeof playResult.then === 'function') {
          playResult.then(() => { this.pause = false }).catch((err: any) => {
            console.warn('video play rejected', err)
            this.pause = true
          })
        } else {
          this.pause = false
        }
      }
    },

    // togglePlayPause() {
    //   if (this.pause) {
    //     const time = this.playVideo()
    //   } else {
    //     this.pauseVideo()
    //   }
    // },
    setVolume(volume: number) {
      const videoControl = document.querySelector('#detailVideoSrc')?.querySelector('video')
      if (videoControl) {
        // volume 参数范围是 0-100，需要转换为 0-1
        videoControl.volume = Math.max(0, Math.min(1, volume / 100))
        this.soundnum = volume
      }
    },
    
    setPlaybackRate(rate: number) {
      const videoControl = document.querySelector('#detailVideoSrc')?.querySelector('video')
      if (videoControl) {
        videoControl.playbackRate = rate
      }
    },
    
    setCurrentTime(time: number) {
      const videoControl = document.querySelector('#detailVideoSrc')?.querySelector('video')
      if (videoControl) {
        console.log(11111111,time)
        videoControl.currentTime = time
      }
    },
    
    getCurrentTime(): number {
      const videoControl = document.querySelector('#detailVideoSrc')?.querySelector('video')
      if (videoControl) {
        return videoControl.currentTime
      }
      return 0
    },
    
    getDuration(): number {
      const videoControl = document.querySelector('#detailVideoSrc')?.querySelector('video')
      if (videoControl) {
        return videoControl.duration
      }
      return 0
    },
    
    toggleFullscreen() {
      const videoControl = window.videoControl
      if (videoControl && videoControl.videoRef) {
        const video = videoControl.videoRef.value
        if (video) {
          if (!document.fullscreenElement) {
            video.requestFullscreen().catch(err => {
              console.error(`Error attempting to enable fullscreen: ${err.message}`)
            })
          } else {
            document.exitFullscreen()
          }
        }
      }
    },
    
    updateCurrentTime(time: string) {
      this.time = time
      // 保存播放进度
      if (this.detailVideo._id) {
        localStorage.setItem(`pausetime,${this.detailVideo._id}`, time)
      }
    },
    
    toggleDanmu() {
      this.danmuplay = !this.danmuplay
    },
    
    toggleContinuePlay() {
      this.continueplay = !this.continueplay
    },
    
    toggleClear() {
      this.clear = !this.clear
    },


    // 弹幕的获取的相关操作

    // 更新连接状态
    setConnected(status: boolean) {
      this.isConnected = status;
    },
    // 尝试加入房间（调用 websocket helper）
    async joinRoom(roomId: string) {
      console.log('[store] joinRoom called', roomId)
      try {
        const res = await socketJoinRoom(roomId)
        console.log('[store] joinRoom result', res)
        // 兼容后端返回 { ok: true } 或 { success: true }
        const ok = res && (res.success || res.ok || res === true || (res && res.data && (res.data.success || res.data.ok)));
        if (ok) {
          this.currentRoom = roomId
          this.isInRoom = true
          console.log('[store] set currentRoom ->', roomId)
          try { localStorage.setItem('currentRoom', String(roomId)) } catch (e) {}
        } else {
          console.warn('[store] joinRoom not successful', res)
        }
        return res
      } catch (e) {
        console.error('[store] joinRoom error', e)
        return { success: false, error: e }
      }
    },
    // 离开房间
    async leaveRoom(roomId: string) {
      try {
        const res = await socketLeaveRoom(roomId)
        if (res && res.success) {
          if (this.currentRoom === roomId) this.currentRoom = null
          this.isInRoom = false
          try { localStorage.removeItem('currentRoom') } catch (e) {}
        }
        return res
      } catch (e) {
        return { success: false, error: e }
      }
    },
    // 核心：添加弹幕到列表（来自 websocket）
    addDanmaku(item: any) {
      this.danmakuList.push(item);
      // 只保留最新 100 条，防止内存溢出
      if (this.danmakuList.length > 100) {
        this.danmakuList.shift();
      }
    },

    // 接收私信或其他消息（暂时打印）
    addMessage(item: any) {
      console.log('receive_private_msg', item);
    }

  },
  getters: {
    
  }
})
