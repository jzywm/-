<template>
  <div class="footer" ref="footerRef">
    <div class="progress-overlay" v-show="showProgress">
      <div class="progress-track" ref="progressTrack" @click="seekByClick" @mousemove="onMouseMove">
        <div class="progress-fill" :style="{ width: progressPercent + '%' }"></div>
        <div class="progress-thumb" :style="{ left: progressPercent + '%' }" @mousedown.prevent="startDrag"></div>
        <div class="progress-tooltip" v-if="dragging" :style="{ left: progressPercent + '%' }">{{ dragTimeText }}</div>
      </div>
    </div>
    <div class="footer-left">
      <!-- 播放/暂停按钮 -->
      <div class="control-btn play-pause">
        <div class="pause pause-pause" @click="pausevideo()" v-if="!detailVideoStore.pause.value">
          <span class="pause-iconfont iconfont icon-zanting1"></span>
        </div>
        <div class="pause pause-play" @click="playvideo()" v-else>
          <span class="pause-iconfont iconfont icon-zanting"></span>
        </div>
      </div> 
       
      <!-- 视频时长 -->
      <div class="time">
        <p>{{ detailVideoStore.time.value }} / {{ detailVideoStore.longer.value }}</p>
      </div> <!-- 弹幕控制 -->
      <div class="danmusetting" :class="{ show: showDanmuSetting }">
        <div class="danmu-setting-header">
          <p class="">弹幕设置</p>
          <p>恢复默认</p>
        </div>
        <div class="danmu-setting-item">
          <div class="danmuarea">
              <p>显示区域</p>
              <el-slider v-model="detailVideoStore.danmuArea.value" :step="25" show-stops />
          </div>
          <div class="danmuspeed">
              <p>滚动速度</p>
              <el-slider v-model="detailVideoStore.speed.value" :step="0.5" show-stops :min="0.5" :max="5" />
          </div>
        </div>
      </div>
      <div class="danmaku-control" @click="playdanmu()">
        <span class="iconfont icon-danmu"></span>
        <el-icon class="danmu-icon" v-if="detailVideoStore.danmuplay.value"><Check /></el-icon>
      </div>
      <!-- 弹幕输入框 -->
      <div class="danmaku-input-container">
        <!-- <div class="danmaku-post-biaoping">
          <span class="iconfont icon-biaoqing" ></span>
        </div> -->
        <div class="href" v-if="user.islodin.value == false">
          <div class="islongin">
            <h3>登录</h3>
            <p>后可发布弹幕</p>
          </div>
        </div>
        <input class="put-danmaku" type="text" placeholder=" 请输入弹幕 " :disabled=" !user.islodin.value " v-model="danmaku" @keyup.enter="postDanMu(danmaku)">
        <button class="put-danmaku-btn" @click="postDanMu(danmaku)">发送</button>
      </div>
    </div>
    <div class="footer-right">
      <!-- 右侧控制按钮 -->
      <div class="control-btn">
        <el-switch v-model="detailVideoStore.continueplay.value"></el-switch>
        <p>连播</p>
      </div>
      <div class="control-btn">
        <el-switch v-model="detailVideoStore.clear.value"></el-switch>
        <p>清屏</p>
      </div>
      <div class="control-btn speed-control">
        <el-dropdown @command="handleSpeedChange">
          <p>{{ currentSpeed }}x <span class="el-icon-arrow-down"></span></p>
          <template #dropdown>
            <el-dropdown-menu>
              <el-dropdown-item command="0.5">0.5x</el-dropdown-item>
              <el-dropdown-item command="0.75">0.75x</el-dropdown-item>
              <el-dropdown-item command="1">1x</el-dropdown-item>
              <el-dropdown-item command="1.25">1.25x</el-dropdown-item>
              <el-dropdown-item command="1.5">1.5x</el-dropdown-item>
              <el-dropdown-item command="2">2x</el-dropdown-item>
            </el-dropdown-menu>
          </template>
        </el-dropdown>
      </div>
      <div class="control-btn">
        <span class="iconfont icon-shaohouzaikan"></span>
      </div>
      <div class="control-btn">
        <span class="iconfont icon-quanpingqiehuanxiaoping"></span>
      </div>
      <div class="control-btn sound">
        <div class="nosound" v-if="detailVideoStore.soundnum.value === 0" @click="soundshow = !soundshow">
          <span class="iconfont icon-shengyinjingyin"></span>
        </div>
        <div class="havesound" v-else @click="soundshow = !soundshow">
          <span class="iconfont icon-shengyin"></span>
        </div>
        <el-slider v-if='soundshow' vertical="true" v-model="detailVideoStore.soundnum.value" class="sound-slider"></el-slider>
      </div>
      <div class="control-btn bigger" @click="toggleFullscreen">
        <span class="iconfont icon-24gl-fullScreenEnter2"></span>
      </div>
    </div>
  </div>
</template>

<script setup name="detailFooter" lang="ts">
import { storeToRefs } from 'pinia'
import { useDetailVideoStore } from '@/stores/detailVediio'
import { useUserStore } from '@/stores/user'
import { ref, watch, onMounted, onUnmounted, computed } from 'vue'
import formatDuration from '@/hooks/tolonger'
import { ElDropdown, ElDropdownMenu, ElDropdownItem } from 'element-plus'
import { saveWatchProgress, getWatchProgress } from '@/api/saveWatchProgress'

const fangfa = useDetailVideoStore()
const detailVideoStore = storeToRefs(useDetailVideoStore())
const user = storeToRefs(useUserStore())
const danmaku = ref('')
const soundshow = ref(false)
const currentSpeed = ref('1')
const footerRef = ref<HTMLElement | null>(null)
const showDanmuSetting = ref(false)
let danmuHideTimer: number | null = null

// 进度条相关状态
const showProgress = ref(false)
const progressPercent = ref(0)
const dragging = ref(false)
const progressTrack = ref<HTMLElement | null>(null)
let hideTimer: number | null = null
let progressInterval: number | null = null
// 视频容器元素引用（用于绑定点击切换播放）
let videoContainerEl: HTMLElement | null = null
// 拖拽时显示的时间（秒）
const dragTimeSeconds = ref(0)
// dragTimeText: 将秒数格式化为可读时间（例如 "0:12"）供 tooltip 显示
const dragTimeText = computed(() => {
  try {
    return formatDuration(dragTimeSeconds.value || 0) as string
  } catch (e) {
    return '0:00'
  }
})

// updateProgress: 从 video 控件读取当前播放时间并更新进度条百分比
function updateProgress() {
  const duration = fangfa.getDuration() || 0
  const current = fangfa.getCurrentTime() || 0
  progressPercent.value = duration > 0 ? Math.min(100, (current / duration) * 100) : 0
}

// startHideTimer: 启动 5 秒无动作后隐藏进度条的计时器
function startHideTimer() {
  if (hideTimer) clearTimeout(hideTimer)
  hideTimer = window.setTimeout(() => {
    if (!dragging.value) showProgress.value = false
  }, 5000)
}

// resetHideTimer: 鼠标/键盘交互时调用，显示进度条并重置隐藏计时器
function resetHideTimer() {
  showProgress.value = true
  startHideTimer()
}

// onMouseMove: 鼠标在进度区域移动时刷新显示计时器
function onMouseMove() {
  resetHideTimer()
}

// seekByClick: 用户点击进度条时跳转到对应位置（立即 seek）
function seekByClick(e: MouseEvent) {
  const el = progressTrack.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  const ratio = Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width))
  const duration = fangfa.getDuration() || 0
  const newTime = ratio * duration
  fangfa.setCurrentTime(newTime)
  updateProgress()
}

// startDrag: 开始拖拽进度条，绑定全局鼠标移动/抬起事件以跟踪拖拽
function startDrag(e: MouseEvent) {
  dragging.value = true
  showProgress.value = true
  window.addEventListener('mousemove', onDrag)
  window.addEventListener('mouseup', stopDrag)
}

// onDrag: 拖拽过程中更新进度显示和 tooltip 时间，但不立即 seek 视频（避免卡顿）
function onDrag(e: MouseEvent) {
  const el = progressTrack.value
  if (!el) return
  const rect = el.getBoundingClientRect()
  let ratio = (e.clientX - rect.left) / rect.width
  ratio = Math.max(0, Math.min(1, ratio))
  const duration = fangfa.getDuration() || 0
  const newTime = ratio * duration
  progressPercent.value = ratio * 100
  // 在拖拽过程中实时更新显示时间，但不要频繁设置视频 currentTime（可能导致卡顿）
  // 仅在拖拽结束时设置 currentTime；这里临时更新显示并回显给用户
  dragTimeSeconds.value = newTime
}

// stopDrag: 结束拖拽，真正对 video 执行 seek，并恢复隐藏计时器
function stopDrag() {
  dragging.value = false
  window.removeEventListener('mousemove', onDrag)
  window.removeEventListener('mouseup', stopDrag)
  // 拖拽结束时真正设置视频时间并开始隐藏计时器
  fangfa.setCurrentTime(dragTimeSeconds.value)
  updateProgress()
  startHideTimer()
}

// onKeydown: 全局键盘监听，用于快进/快退和播放/暂停控制
// 忽略当焦点在输入框或可编辑区域时的按键事件
function onKeydown(e: KeyboardEvent) {
  // 左右快进/后退 5s，Space 切换播放
  if ((e.target as HTMLElement)?.tagName === 'INPUT' || (e.target as HTMLElement)?.isContentEditable) return
  if (e.key === 'ArrowLeft' || e.key === 'a') {
    e.preventDefault()
    const t = Math.max(0, fangfa.getCurrentTime() - 5)
    fangfa.setCurrentTime(t)
    updateProgress()
    resetHideTimer()
  } else if (e.key === 'ArrowRight' || e.key === 'd') {
    e.preventDefault()
    const t = Math.min((fangfa.getDuration() || 0), fangfa.getCurrentTime() + 5)
    fangfa.setCurrentTime(t)
    updateProgress()
    resetHideTimer()
  } else if (e.code === 'Space') {
    e.preventDefault()
    if (detailVideoStore.pause.value) {
      playvideo()
    } else {
      pausevideo()
    }
    resetHideTimer()
  }
}

// footer 内鼠标移动处理：当鼠标在 .danmaku-control 或 .danmusetting 上时显示设置
function footerMouseMove(e: MouseEvent) {
  const target = e.target as HTMLElement
  if (!target || !footerRef.value) return
  const inControl = !!target.closest('.danmaku-control')
  const inSetting = !!target.closest('.danmusetting')
  if (inControl || inSetting) {
    if (danmuHideTimer) {
      clearTimeout(danmuHideTimer)
      danmuHideTimer = null
    }
    showDanmuSetting.value = true
  } else {
    if (danmuHideTimer) clearTimeout(danmuHideTimer)
    danmuHideTimer = window.setTimeout(() => {
      showDanmuSetting.value = false
      danmuHideTimer = null
    }, 300)
  }
}

function footerMouseOut(e: MouseEvent) {
  const related = e.relatedTarget as HTMLElement | null
  // 离开 footer 区域或移动到非 control/setting 区域时延迟隐藏
  if (!related || !(footerRef.value && footerRef.value.contains(related))) {
    if (danmuHideTimer) clearTimeout(danmuHideTimer)
    danmuHideTimer = window.setTimeout(() => {
      showDanmuSetting.value = false
      danmuHideTimer = null
    }, 300)
  } else {
    const inControl = !!related.closest('.danmaku-control')
    const inSetting = !!related.closest('.danmusetting')
    if (!inControl && !inSetting) {
      if (danmuHideTimer) clearTimeout(danmuHideTimer)
      danmuHideTimer = window.setTimeout(() => {
        showDanmuSetting.value = false
        danmuHideTimer = null
      }, 300)
    } else {
      if (danmuHideTimer) { clearTimeout(danmuHideTimer); danmuHideTimer = null }
      showDanmuSetting.value = true
    }
  }
}

// 观看进度相关状态
const timeinterval = ref<number | null>(null)
const saveProgressInterval = ref<number | null>(null)
const lastSavedTime = ref<number>(0) // 上次保存的进度
let isComponentUnmounted = false // 标记组件是否已卸载

/**
 * 更新时间显示 - 直接从video元素获取currentTime
 * 重要：video.currentTime 已正确处理倍速，总是表示内容的实际时长（秒数）
 * 倍速不会影响currentTime的值，只会影响真实播放的耗时
 */
function updateTimeDisplay() {
  const currentTime = fangfa.getCurrentTime()
  const current = formatDuration(currentTime as number) as string
  detailVideoStore.time.value = current
}

/**
 * 启动时间更新和进度保存
 */
function startTimeTracking() {
  // 每500ms更新一次时间显示
  if (timeinterval.value) clearInterval(timeinterval.value)
  timeinterval.value = setInterval(() => {
    updateTimeDisplay()
  }, 500) as number

  // 每5秒自动保存一次观看进度（只在播放时）
  if (saveProgressInterval.value) clearInterval(saveProgressInterval.value)
  saveProgressInterval.value = setInterval(() => {
    if (!detailVideoStore.pause.value && user.islodin.value) {
      autoSaveProgress()
    }
  }, 5000) as number 
}

/**
 * 停止时间追踪
 */
function stopTimeTracking() {
  // 分别清除每个interval，确保都能被正确清除
  if (timeinterval.value) {
    clearInterval(timeinterval.value)
    timeinterval.value = null
  }
  if (saveProgressInterval.value) {
    clearInterval(saveProgressInterval.value)
    saveProgressInterval.value = null
  }
}

/**
 * 自动保存观看进度
 * 核心逻辑：只保存video.currentTime（内容时长）和倍速
 */
async function autoSaveProgress() {
  try {
    // 防护1：检查组件是否已卸载
    if (isComponentUnmounted) {
      return
    }
    
    // 防护2：检查数据是否存在
    if (!detailVideoStore.detailVideo.value?.videoID?._id) {
      return
    }
    
    const currentTime = fangfa.getCurrentTime()
    const duration = fangfa.getDuration()
    const rate = parseFloat(currentSpeed.value)
    const videoID = detailVideoStore.detailVideo.value.videoID._id
    
    // 防止频繁保存同一位置的进度
    if (Math.abs(currentTime - lastSavedTime.value) < 1) {
      return
    }
    
    await saveWatchProgress(videoID, currentTime, duration, rate)
    lastSavedTime.value = currentTime
    
  } catch (error) {
    console.error('保存观看进度失败:', error)
  }
}

/**
 * 手动保存进度（暂停时调用）
 */
async function manualSaveProgress() {
  try {
    // 防护：检查组件是否已卸载
    if (isComponentUnmounted) {
      return
    }
    
    // 重要：获取 video 的实际当前播放位置，而不是 lastSavedTime
    const currentTime = fangfa.getCurrentTime()
    const duration = detailVideoStore.detailVideo.value.videoID?.longer
    const rate = parseFloat(currentSpeed.value)
    const videoID = detailVideoStore.detailVideo.value.videoID?._id
    
    if (videoID && currentTime > 0) {
      await saveWatchProgress(videoID, currentTime, duration, rate)
      lastSavedTime.value = currentTime
    }
  } catch (error) {
    console.error('手动保存进度失败:', error)
  }
}

async function restoreWatchProgress() {
  try {
    const videoID = detailVideoStore.detailVideo.value.videoID?._id
    if(videoID){
      const res = await getWatchProgress(videoID)
      const response = res?.data
      const { currentTime, playbackRate } = response?.data
      if (currentTime > 0) {
        // 恢复进度位置
        lastSavedTime.value = currentTime

        // 等待 video 元素的 loadedmetadata 事件再设置进度
        // 这确保 video 已经加载元数据，currentTime 设置才有效
        const videoControl = document.querySelector('#detailVideoSrc')?.querySelector('video')
        if (videoControl) {
          if (videoControl.readyState >= 1) {
            // video 已加载元数据，直接设置
            fangfa.setCurrentTime(currentTime)
          } else {
            // 等待 loadedmetadata 事件
            await new Promise((resolve) => {
              const handler = () => {
                fangfa.setCurrentTime(currentTime)
                videoControl.removeEventListener('loadedmetadata', handler)
                resolve(null)
              }
              videoControl.addEventListener('loadedmetadata', handler)
              // 超时后也执行（防止卡住）
              setTimeout(() => {
                videoControl.removeEventListener('loadedmetadata', handler)
                fangfa.setCurrentTime(currentTime)
                resolve(null)
              }, 2000)
            })
          }
        }

        // 恢复倍速设置
        if (playbackRate && playbackRate !== 1) {
          fangfa.setPlaybackRate(playbackRate)
          currentSpeed.value = playbackRate.toString()
        }
      }
    }
  } catch (error) {
    console.error('恢复观看进度失败:', error)
  }
}

watch(() => detailVideoStore.soundnum.value, (newVolume) => {
  if(newVolume){
    const videoControl = document.querySelector('#detailVideoSrc')?.querySelector('video')
    if(videoControl){
    videoControl.muted = false
    }
  }
  fangfa.setVolume(newVolume)
})



const handleSpeedChange = (speed: string) => {
  fangfa.setPlaybackRate(parseFloat(speed))
  currentSpeed.value = speed
  // 立即保存新的倍速设置
  autoSaveProgress()
}

const postDanMu = (content: string): void => {
  if (content.trim() == '') {
    return
  } else {
    fangfa.postComment(content)
    danmaku.value = ' '
  }
}

/**
 * 暂停视频 - 保存进度
 */
const pausevideo = () => {
  fangfa.pauseVideo()
  stopTimeTracking()
  // 暂停时立即保存进度
  manualSaveProgress()
}

/**
 * 播放视频 - 恢复进度（如果有的话）
 */
const playvideo = (): void => {

  startTimeTracking()

  fangfa.playVideo(lastSavedTime.value)
  
}
// 监视视频的播放/暂停状态，自动调用 playvideo/pausevideo 来确保进度追踪和保存逻辑被正确触发
watch(() => detailVideoStore.pause.value, (isPaused) => {
  if (isPaused) {
    pausevideo()
  } else {
    playvideo()
  }
})

const playdanmu = (): void => {
  detailVideoStore.danmuplay.value = !detailVideoStore.danmuplay.value
}

const toggleFullscreen = () => {
  const videoControl = (window as any).videoControl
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
}


/**
 * 生命周期：挂载时
 */
onMounted(async () => {
  // 先初始化进度条行为与事件（放在最前，避免后续 await 抛错导致未初始化）
  progressInterval = window.setInterval(() => {
    if (!dragging.value) updateProgress()
  }, 200) as unknown as number
  document.addEventListener('mousemove', resetHideTimer)
  document.addEventListener('keydown', onKeydown)
  // 初始隐藏：鼠标移动后显示
  resetHideTimer()

  // 绑定 footer 鼠标事件，用于显示弹幕设置
  if (footerRef.value) {
    footerRef.value.addEventListener('mousemove', footerMouseMove)
    footerRef.value.addEventListener('mouseleave', footerMouseOut)
  }

  // 等待DOM更新完成
  await new Promise(resolve => setTimeout(resolve, 300))
  // 初始化音量（0-100转换为0-1）
  fangfa.setVolume(detailVideoStore.soundnum.value)
  // 先恢复观看进度（包括倍速）
  if (user.islodin.value ) {
    await restoreWatchProgress()
  }
  
  const videoControl = document.querySelector('#detailVideoSrc')?.querySelector('video')
  if(videoControl){
    // 设置初始音量状态
    videoControl.muted = true
    setTimeout(async() => {
      if (videoControl.readyState >= 2) {
      // canplay 状态：video 已可以播放
      videoControl.muted = true
      await playvideo()
      if(detailVideoStore.soundnum){
      videoControl.muted = false
      videoControl.volume = detailVideoStore.soundnum.value / 10
    }
    } else {
      // 等待 canplay 事件
      await new Promise((resolve) => {
        const handler = () => {
          playvideo()
          videoControl.removeEventListener('canplay', handler)
          resolve(null)
        }
        videoControl.addEventListener('canplay', handler)
        // 超时保护
        setTimeout(() => {
          videoControl.removeEventListener('canplay', handler)
          playvideo()
          resolve(null)
        }, 3000)
      })
    }
    }, 300);
    // 等待 video 完全加载后再播放
    
    // 恢复音量
    if(detailVideoStore.soundnum.value){
      videoControl.muted = false
    }
  }
  // 注意：playvideo() 中已经调用了 startTimeTracking()，所以这里不需要再调用一次

  //进入视频页面后进入websocket房间，开始接收弹幕
    setTimeout(() => {
      fangfa.joinRoom(detailVideoStore.detailVideo.value.videoID._id)
    }, 300);
})

/**
 * 生命周期：卸载时
 */
onUnmounted(async () => {
  // 第一步：立即标记组件已卸载，防止后续异步操作
  isComponentUnmounted = true
  
  // 第二步：停止所有时间追踪
  stopTimeTracking()
  
  // 第三步：页面关闭前保存进度（只在已登录且有有效进度时）
  if (user.islodin.value && lastSavedTime.value > 0) {
    await manualSaveProgress()
  }
  if (progressInterval) clearInterval(progressInterval)
  document.removeEventListener('mousemove', resetHideTimer)
  document.removeEventListener('keydown', onKeydown)
  if (hideTimer) clearTimeout(hideTimer)
  if (footerRef.value) {
    footerRef.value.removeEventListener('mousemove', footerMouseMove)
    footerRef.value.removeEventListener('mouseleave', footerMouseOut)
  }
})



</script>

<style scoped>
.footer {
  position: absolute;
  bottom: 0;
  width: 100vw;
  height: 48px;
  background-color: rgba(0, 0, 0, 0.8);
  backdrop-filter: blur(8px);
  z-index: 1000;
  border-top: 1px solid rgba(255, 255, 255, 0.1);
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0px;
}

.footer-left {
  display: flex;
  align-items: center;
  gap: 16px;
  overflow: hidden;
}

.footer-right {
  display: flex;
  align-items: center;
  gap: 12px;
  overflow: hidden;
  white-space: nowrap;
}

.control-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #ffffff;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s ease;
  padding: 4px 4px;
  border-radius: 4px;
}

.control-btn:hover {
  color: #ff0050;
  background-color: rgba(255, 255, 255, 0.1);
}

.control-btn .iconfont {
  font-size: 22px;
}

.time {
  color: #ffffff;
  font-size: 16px;
  white-space: nowrap;
  min-width: 80px;
}

.danmaku-control {
  position: relative;
  color: #ffffff;
  cursor: pointer;
  transition: all 0.2s ease;
  padding: 2px 4px;
  border-radius: 4px;
}

.danmaku-control:hover {
  color: #ff0050;
  background-color: rgba(255, 255, 255, 0.1);
}

.danmaku-control .iconfont {
  font-size:30px;
}

.danmaku-control .danmu-icon{
  display: block;
  position: absolute;
  right: 4px;
  bottom: 4px;
  width: 10px;
  height: 10px;
  font-size: 10px;
  font-weight: 900;
  background-color: #eb2d53;
  border-radius: 50%;
}

/* 弹幕设置面板的淡入/淡出和交互优化 */
.danmusetting {
  position: absolute;
  left: 72px;
  bottom: 54px;
  width: 260px;
  background: linear-gradient(180deg, rgba(18,18,18,0.98), rgba(28,28,28,0.95));
  border: 1px solid rgba(255,255,255,0.06);
  color: #fff;
  padding: 8px;
  border-radius: 8px;
  box-shadow: 0 6px 20px rgba(0,0,0,0.55);
  backdrop-filter: blur(6px);
  opacity: 0;
  visibility: hidden;
  transform: translateY(6px);
  transition: opacity 0.18s ease, transform 0.18s ease;
  pointer-events: none;
  z-index: 1003;
  display: grid;
  gap: 8px;
}
.danmusetting.show {
  opacity: 1;
  visibility: visible;
  transform: translateY(0);
  pointer-events: auto;
}

.danmu-setting-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-weight: 600;
  color: #ffffff;
  margin-bottom: 4px;
  font-size: 13px;
}
.danmu-setting-item {
  display: flex;
  gap: 8px;
  justify-content: space-between;
}
.danmuarea,
.danmusize,
.danmuspeed {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
  color: #d0d0d0;
  font-size: 12px;
}
.danmusetting :deep(.el-slider__runway) {
  background: rgba(255,255,255,0.06);
}
.danmusetting :deep(.el-slider__bar) {
  background: linear-gradient(90deg,#ff0050,#ff6a85) !important;
}
.danmusetting :deep(.el-slider__button) {
  border-color: #ff0050 !important;
}

/* footer 微调 */
.footer {
  height: 56px;
  padding: 8px 14px;
}

.put-danmaku {
  height: 34px;
  width: 320px;
  max-width: 40vw;
}

.put-danmaku-btn {
  background: linear-gradient(90deg,#ff0050,#ff6a85);
  box-shadow: 0 6px 18px rgba(255,80,110,0.12);
}
.put-danmaku-btn:hover {
  transform: translateY(-2px);
}

.control-btn {
  background: rgba(255,255,255,0.02);
}
.control-btn:hover {
  transform: translateY(-2px) scale(1.02);
}

.danmaku-input-container {
  display: flex;
  position: relative;
  align-items: center;
  gap: 8px;
  flex: 1;
  max-width: 400px;
  min-width: 0;
  overflow: hidden;
}

.danmaku-post-biaoping {
  position: absolute;
  left: 13px;
  color: #ffffff;
  font-size: 16px;
  cursor: pointer;
  transition: all 0.2s ease;
  padding: 4px;
  border-radius: 4px;
}

.danmaku-post-biaoping:hover {
  color: #ff0050;
  background-color: rgba(255, 255, 255, 0.1);
}

.islongin {
  position: absolute;
  display: flex;
  top: 8px;
  left: 38px;
  flex-direction: row;
  justify-content: center;
  align-items: center;
  color: #999999;
  font-size: 12px;
  white-space: nowrap;
  margin-right: 8px;
}

.islongin h3 {
  margin: 0;
  font-size: 12px;
  font-weight: 500;
  color: #eb2d53;
}

.islongin p {
  margin: 0;
  font-size: 10px;
  color: #ebecec;
}

.put-danmaku {
  height: 32px;
  width: 500px;
  border: 1px solid rgba(255, 255, 255, 0.2);
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.1);
  color: #ffffff;
  padding: 0 12px;
  font-size: 14px;
  outline: none;
  overflow: hidden;
  transition: all 0.2s ease;
}

.put-danmaku:focus {
  border-color: #ff0050;
  background: rgba(255, 255, 255, 0.15);
}

.put-danmaku::placeholder {
  color: #999999;
}

.put-danmaku-btn {
  position: absolute;
  right: 5px;
  height: 32px;
  padding: 0 16px;
  border: none;
  border-radius: 16px;
  background: #484d4d;
  color: #ffffff;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s ease;
  white-space: nowrap;
}

.put-danmaku-btn:hover {
  background: #ff3366;
  transform: translateY(-1px);
}

.put-danmaku-btn:active {
  transform: translateY(0);
}

.right-controls {
  display: flex;
  align-items: center;
  gap: 8px;
  white-space: nowrap;
}

.right-controls .control-btn p {
  margin: 0;
  font-size: 14px;
}

.sound {
  display: flex;
  align-items: center;
  gap: 8px;
}

.sound-slider {
  position: absolute;
  top: -150%;
  transform: translate(-10px, 0);
  z-index: 9999999;
  margin: 0;
  height: 80px;
}

.sound-slider :deep(.el-slider__runway) {
  background-color: transparent;
}

.sound-slider :deep(.el-slider__bar) {
  background-color: #ff0050;
}

.sound-slider :deep(.el-slider__button) {
  border-color: #ff0050;
}

.control-btn .bigger {
  position: absolute;
  width: 16px;
}

.speed-control {
  cursor: pointer;
}

.speed-control p {
  margin: 0;
  font-size: 14px;
}

.control-btn .bigger .iconfont {
  width: 16px;
}

/* 进度条样式 */
.progress-overlay {
  position: absolute;
  bottom: 52px;
  left: 50%;
  transform: translateX(-50%);
  width: 100%;
  z-index: 1002;
  pointer-events: auto;
}
.progress-track {
  height: 6px;
  border-radius: 6px;
  position: relative;
  cursor: pointer;
}
.progress-fill {
  height: 100%;
  background: linear-gradient(90deg,#ff0050,#ff6a85);
  border-radius: 6px;
  width: 0%;
}
.progress-thumb {
  position: absolute;
  top: 50%;
  transform: translate(-50%,-50%);
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: #ffffff;
  box-shadow: 0 2px 6px rgba(0,0,0,0.4);
  left: 0%;
}

.progress-tooltip {
  position: absolute;
  top: -28px;
  transform: translateX(-50%);
  padding: 4px 8px;
  background: rgba(0,0,0,0.8);
  color: #fff;
  font-size: 12px;
  border-radius: 4px;
  white-space: nowrap;
  pointer-events: none;
  box-shadow: 0 2px 8px rgba(0,0,0,0.4);
}

.progress-overlay[style*="display: none"] {
  pointer-events: none;
}
</style>
