<template>
    <div class="video" id="detailVideoSrc">
        <div class="content">
            <canvas id="canvas" class="main-canvas" ref="canvasRef"></canvas>
            <video 
                v-if="detailVideoStore.detailVideo.value?.videoID?.videourl" 
                class="video-play" 
                id="main-video" 
                ref="videoRef" 
                autoplay
            >
                <source :src="detailVideoStore.detailVideo.value?.videoID?.videourl" type="video/mp4">
            </video>
            <!-- 暂停时的中间指示器 -->
            <div class="pause-overlay" v-if="detailVideoStore.pause.value" @click="playVideo">
                <span class="iconfont icon-zanting large-pause"></span>
            </div>
        </div>
    </div>
</template>

<script lang="ts" setup name="detailVideoSrc">
import { ref, onMounted, onUnmounted, watch, reactive, computed } from 'vue'
import { storeToRefs } from 'pinia'
import { useDetailVideoStore } from '@/stores/detailVediio'
import { initSocket } from '@/utils/socket'

/* -------------------- Store -------------------- */
const store = useDetailVideoStore()
const detailVideoStore = storeToRefs(store)

/* -------------------- Refs -------------------- */
const videoRef = ref<HTMLVideoElement | null>(null)
const canvasRef = ref<HTMLCanvasElement | null>(null)
const ctx = ref<CanvasRenderingContext2D | null>(null)

const animationId = ref<number | null>(null)

let width = 0
let dpr = 1

/* -------------------- 防重复请求 -------------------- */
const requestedBatches = new Set<number>()

/* -------------------- 弹幕时间轴 -------------------- */
const timeline = ref<any[]>([])
const danmuTimeline = ref<Map<number, any[]>>(new Map())
const emittedTimeKeys = new Set<number>()

/* -------------------- 弹幕渲染队列 -------------------- */
interface Danmu {
  text: string
  color: string
  fontSize: number
  x: number
  y: number
  speed: number
  width: number
  danmuid: string
  time: number
  fromWS?: boolean
}

const danmuList = reactive<Danmu[]>([])

/* -------------------- ✅ 弹幕可活动区域高度 -------------------- */
const danmuAreaHeight = computed(() => {
  const video = videoRef.value
  if (!video) return 0

  const rect = video.getBoundingClientRect()
  return rect.height * (detailVideoStore.danmuArea.value / 100)
})

/* -------------------- 轨道系统（✅ 固定弹幕高度） -------------------- */
const trackHeight = computed(() => 28)

const trackCount = computed(() =>
  Math.max(1, Math.floor(danmuAreaHeight.value / trackHeight.value))
)

const trackLastX = reactive<number[]>([])

const getTrack = () => {
  for (let i = 0; i < trackCount.value; i++) {
    if (!trackLastX[i] || trackLastX[i] < width - 180) {
      trackLastX[i] = width
      return i
    }
  }
  return Math.floor(Math.random() * trackCount.value)
}

/* -------------------- Canvas 响应式 -------------------- */
const videoHeight = computed(() => {
  const video = videoRef.value
  return video ? video.getBoundingClientRect().height : 0
})

const rebuildCanvas = () => {
  const video = videoRef.value
  const canvas = canvasRef.value
  if (!video || !canvas) return

  const rect = video.getBoundingClientRect()
  width = rect.width
  dpr = window.devicePixelRatio || 1

  canvas.width = width * dpr
  canvas.height = rect.height * dpr

  // 动态设置 CSS 尺寸，与 video 元素实际渲染尺寸一致
  canvas.style.width = rect.width + 'px'
  canvas.style.height = rect.height + 'px'

  ctx.value = canvas.getContext('2d')
  ctx.value?.scale(dpr, dpr)

  trackLastX.length = 0
}

/* -------------------- 弹幕数据统一适配器 -------------------- */
const normalizeDanmu = (item: any) => ({
  _id: item._id ?? item.id,
  content: item.content ?? item.text ?? item.msg ?? item.message ?? '',
  time: item.time ?? item.sendTime ?? item.t ?? 0,
  color: item.color ?? '#ffffff'
})

/* -------------------- 弹幕注入 -------------------- */
const addDanmu = (rawItem: any, fromWS = false) => {
  const item = normalizeDanmu(rawItem)

  if (!item._id || !item.content || item.time == null) {
    console.warn('非法弹幕数据:', rawItem)
    return
  }

  if (danmuList.some(d => d.danmuid === item._id)) return

  const trackIndex = getTrack()
  const fontSize = 20
  const y = trackIndex * trackHeight.value

  const tempCtx = document.createElement('canvas').getContext('2d')!
  tempCtx.font = `bold ${fontSize}px "Microsoft YaHei", Arial`
  const textWidth = tempCtx.measureText(item.content).width * 2

  danmuList.push({
    text: item.content,
    color: item.color,
    fontSize,
    x: width,
    y,
    speed: 1.8 + textWidth * 0.008,
    width: textWidth,
    danmuid: item._id,
    time: item.time,
    fromWS
  })
}

/* -------------------- 时间轴驱动 -------------------- */
const updateDanmuSource = () => {
  const video = videoRef.value
  if (!video) return

  const t = Math.floor(video.currentTime)
  if (emittedTimeKeys.has(t)) return

  const items = danmuTimeline.value.get(t)
  if (!items) return

  emittedTimeKeys.add(t)
  items.forEach(item => addDanmu(item, false))
}

/* -------------------- Canvas 渲染主循环 -------------------- */
const draw = () => {
  if (!ctx.value || !videoRef.value) return

  ctx.value.clearRect(0, 0, width, danmuAreaHeight.value)

  if (!videoRef.value.paused) {
    updateDanmuSource()
  }

  ctx.value.save()
  ctx.value.beginPath()
  ctx.value.rect(0, 0, width, danmuAreaHeight.value)
  ctx.value.clip()

  const fontSize = 20
  const padX = fontSize * 0.6
  const padY = fontSize * 0.3

  ctx.value.font = `bold ${fontSize}px "Microsoft YaHei", Arial`
  ctx.value.textBaseline = 'top'

  for (let i = danmuList.length - 1; i >= 0; i--) {
    const d = danmuList[i]
    if (!d) continue

    d.x -= d.speed

    const textWidth = ctx.value.measureText(d.text).width
    const bgH = fontSize + padY * 2

    ctx.value.fillStyle = 'rgba(0,0,0,0.25)'
    ctx.value.fillRect(d.x, d.y, textWidth + padX * 2, bgH)

    ctx.value.fillStyle = d.color
    ctx.value.fillText(d.text, d.x + padX, d.y + padY)

    if (d.x + textWidth < 0) {
      danmuList.splice(i, 1)
      trackLastX[d.y / trackHeight.value] = undefined
    }
  }

  ctx.value.restore()
  animationId.value = requestAnimationFrame(draw)
}

/* -------------------- 启停 -------------------- */
const stopDanmu = () => {
  if (animationId.value) {
    cancelAnimationFrame(animationId.value)
    animationId.value = null
  }
  danmuList.length = 0
  ctx.value?.clearRect(0, 0, width, danmuAreaHeight.value)
}

const startDanmu = () => {
  stopDanmu()
  rebuildCanvas()
  draw()
}

/* -------------------- 时间轴构建 -------------------- */
const buildDanmuTimeline = () => {
  const map = new Map<number, any[]>()
  timeline.value.forEach(item => {
    const t = Math.floor(normalizeDanmu(item).time)
    if (!map.has(t)) map.set(t, [])
    map.get(t)!.push(item)
  })
  danmuTimeline.value = map
  emittedTimeKeys.clear()
}

/* -------------------- 懒加载 -------------------- */
const loadBatch = async (start: number, end: number) => {
  const key = Math.floor(start / 10)
  if (requestedBatches.has(key)) return
  requestedBatches.add(key)

  try {
    const res = await store.getdanmubatch(
      String(detailVideoStore.detailVideo.value?.videoID?._id),
      start,
      end
    )
    if (res?.data) {
      timeline.value.push(...res.data)
      buildDanmuTimeline()
    }
  } catch (e) {
    console.error(e)
  }
}

const onTimeUpdate = (t: number) => {
  const key = Math.floor((t + 10) / 10)
  loadBatch(key * 10, key * 10 + 10)
}

const onSeeked = (t: number) => {
  danmuList.length = 0
  emittedTimeKeys.clear()
  loadBatch(Math.floor(t / 10) * 10, Math.floor(t / 10) * 10 + 10)
}

/* -------------------- 生命周期 -------------------- */
onMounted(() => {
  initSocket()
  rebuildCanvas()

  timeline.value = detailVideoStore.timeline.value || []
  buildDanmuTimeline()

  const video = videoRef.value
  if (video) {
    video.addEventListener('timeupdate', () => onTimeUpdate(video.currentTime))
    video.addEventListener('seeked', () => onSeeked(video.currentTime))
  }

  window.addEventListener('resize', rebuildCanvas)

  if (detailVideoStore.danmuplay.value && !detailVideoStore.pause.value) {
    startDanmu()
  }
})

onUnmounted(() => {
  stopDanmu()
  window.removeEventListener('resize', rebuildCanvas)
})

watch(
  [detailVideoStore.danmuplay, detailVideoStore.pause],
  ([play, paused]) => {
    play && !paused ? startDanmu() : stopDanmu()
  }
)

watch(
  () => detailVideoStore.danmuArea.value,
  () => {
    rebuildCanvas()
    danmuList.length = 0
  }
)

/* -------------------- WS / Room -------------------- */
watch(() => detailVideoStore.danmakuList.value?.length, () => {
  const item = detailVideoStore.danmakuList.value?.at(-1)
  if (item) addDanmu(item, true)
})

watch(
  () => detailVideoStore.detailVideo.value?.videoID?._id,
  async (id, oldId) => {
    if (oldId && oldId !== id) {
      await store.leaveRoom(String(oldId))
    }
    if (id) {
      await store.joinRoom(String(id))
    }
  }
)
</script>

<style scoped>
.video-play{
    width:auto;
    height:calc(100vh - 48px)
}

.content {
    width: 100%;
    position: relative;

}

.main-canvas {
    position: absolute;
    top: 0;
    left: 0;
    pointer-events: none;
    z-index: 1;
}

#main-video {
    position: absolute;
    width: 100vw;
    height: calc(100vh - 48px);
    top: 0;
    left: 0;
    z-index: 0;
}
.pause-overlay {
    /* 使用 fixed 保证覆盖层固定在视口中央 */
    position: fixed;
    inset: 0; /* top:0; right:0; bottom:0; left:0 */
    z-index: 1005;
    display: flex;
    align-items: center;
    justify-content: center;
    pointer-events: auto;
}
.large-pause {
    font-size: 64px;
    color: rgba(255,255,255,0.9);
    text-shadow: 0 4px 16px rgba(0,0,0,0.6);
    transition: transform 0.12s ease, opacity 0.12s ease;
}
.pause-overlay:active .large-pause {
    transform: scale(0.96);
}
.debug-join {
    position: fixed;
    left: 12px;
    top: 12px;
    z-index: 99999 !important;
    background: rgba(220,20,60,0.95);
    color: #fff;
    border: none;
    padding: 10px 14px;
    border-radius: 6px;
    cursor: pointer;
    font-weight: 700;
    box-shadow: 0 6px 18px rgba(0,0,0,0.4);
}
.debug-group{ position: fixed; left: 12px; top: 56px; z-index:99999; display:flex; gap:8px }
.debug-btn{ background: rgba(0,0,0,0.6); color:#fff; border: none; padding:6px 8px; border-radius:4px; cursor:pointer }
video::-webkit-media-controls {
    display: none !important;
}
video::-webkit-media-controls-start-playback-button {
    display: none !important;
}
video::-webkit-media-controls-fullscreen-button {
    display: none !important;
}
</style>