'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Progress } from '@/components/ui/progress'
import { useToast } from '@/hooks/use-toast'

// ========================
// WORD POOL
// ========================
const WORD_POOL_EASY = [
  'Cat', 'Dog', 'Sun', 'Run', 'Eat', 'Big', 'Red', 'Fly', 'Hot', 'Ice',
  'Sky', 'Box', 'Cup', 'Hat', 'Key', 'Map', 'Pen', 'Top', 'Win', 'Zoo',
]
const WORD_POOL_MEDIUM = [
  'Hello', 'World', 'Apple', 'Green', 'Light', 'Dream', 'Star', 'Moon',
  'Fire', 'Wind', 'Rain', 'Snow', 'Ocean', 'River', 'Lake', 'Hill',
  'Cloud', 'Bird', 'Fish', 'Tree', 'Rose', 'Gold', 'Silver', 'Ruby',
  'Jade', 'Amber', 'Coral', 'Pearl', 'Opal', 'Ivory',
]
const WORD_POOL_HARD = [
  'Crystal', 'Phoenix', 'Thunder', 'Whisper', 'Eclipse', 'Harmony', 'Destiny',
  'Mystery', 'Galaxy', 'Voyage', 'Labyrinth', 'Serenity', 'Crimson', 'Aurora',
  'Cascade', 'Ember', 'Zenith', 'Mirage', 'Ethereal', 'Luminous',
]

// ========================
// DIFFICULTY CONFIG
// ========================
type Difficulty = 'easy' | 'medium' | 'hard'
const DIFFICULTY_CONFIG: Record<Difficulty, {
  label: string; emoji: string; speed: number; minSpeed: number; speedInc: number; wordCount: number; wordPool: string[]; graceMoves: number; obstacles: number
}> = {
  easy:   { label: '简单', emoji: '🟢', speed: 280, minSpeed: 110, speedInc: 1, wordCount: 4, wordPool: WORD_POOL_EASY, graceMoves: 5, obstacles: 0 },
  medium: { label: '普通', emoji: '🟡', speed: 220, minSpeed: 80,  speedInc: 2, wordCount: 3, wordPool: WORD_POOL_MEDIUM, graceMoves: 3, obstacles: 0 },
  hard:   { label: '困难', emoji: '🔴', speed: 150, minSpeed: 55,  speedInc: 3, wordCount: 2, wordPool: WORD_POOL_HARD, graceMoves: 0, obstacles: 4 },
}

// ========================
// GAME CONSTANTS
// ========================
const CELL_SIZE = 24
const GRID_COLS = 22
const GRID_ROWS = 22
const CANVAS_WIDTH = GRID_COLS * CELL_SIZE
const CANVAS_HEIGHT = GRID_ROWS * CELL_SIZE

type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT'
type Position = { x: number; y: number }
type FloatingText = { text: string; x: number; y: number; age: number; color: string; size?: number }
type Particle = { x: number; y: number; vx: number; vy: number; life: number; maxLife: number; color: string; size: number }
type WordItem = { word: string; position: Position; id: number }

// Power-up types
type PowerupType = 'speed' | 'shield' | 'magnet' | 'diamond'
type PowerupItem = { type: PowerupType; position: Position; id: number }
type ActivePowerup = { type: PowerupType; expiresAt: number }

// Obstacle
type Obstacle = { position: Position }

// Background stars
type BgStar = { x: number; y: number; phase: number; speed: number; size: number }

// Trail dots
type TrailDot = { x: number; y: number; age: number; maxAge: number }

const WORD_COLORS = [
  '#f97316', '#eab308', '#22c55e', '#06b6d4', '#8b5cf6',
  '#ec4899', '#f43f5e', '#14b8a6', '#a855f7', '#6366f1',
]

const POWERUP_COLORS: Record<PowerupType, string> = {
  speed: '#eab308',
  shield: '#06b6d4',
  magnet: '#ec4899',
  diamond: '#a855f7',
}

const POWERUP_LABELS: Record<PowerupType, string> = {
  speed: '🏃 减速',
  shield: '🛡️ 护盾',
  magnet: '🧲 磁铁',
  diamond: '💎 双倍',
}

// ========================
// ACHIEVEMENT DEFINITIONS
// ========================
interface AchievementDef {
  id: string
  emoji: string
  name: string
  desc: string
  check: (gs: GameState, stats: PersistedStats) => boolean
}

const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first_word', emoji: '🐣', name: '初出茅庐', desc: '吃掉第一个单词', check: (gs) => gs.wordsEatenThisSession >= 1 },
  { id: 'combo_master', emoji: '🔥', name: '连击大师', desc: '连击达到 x5', check: (gs) => gs.combo >= 5 },
  { id: 'word_collector', emoji: '📚', name: '词汇达人', desc: '单局收集10个单词', check: (gs) => gs.wordsEatenThisSession >= 10 },
  { id: 'lightning_snake', emoji: '🏃', name: '闪电蛇', desc: '达到最高速度', check: (gs) => gs.speed <= DIFFICULTY_CONFIG[gs.difficulty].minSpeed },
  { id: 'diamond_rush', emoji: '💎', name: '大钻石', desc: '单局收集3个道具', check: (gs) => gs.powerupsCollectedThisSession >= 3 },
  { id: 'long_snake', emoji: '🎯', name: '长蛇之王', desc: '蛇身长度达到15', check: (gs) => gs.snake.length >= 15 },
  { id: 'legend', emoji: '🏆', name: '传奇玩家', desc: '得分500+', check: (gs) => gs.score >= 500 },
  { id: 'ultimate_collector', emoji: '🌟', name: '终极收集者', desc: '单局收集25个单词', check: (gs) => gs.wordsEatenThisSession >= 25 },
]

// ========================
// PERSISTED STATS
// ========================
interface PersistedStats {
  highScores: Record<Difficulty, number>
  totalGames: number
  totalWords: number
  achievements: string[]
  longestWordEver: string
}

function safeGetStats(): PersistedStats {
  const defaults: PersistedStats = {
    highScores: { easy: 0, medium: 0, hard: 0 },
    totalGames: 0,
    totalWords: 0,
    achievements: [],
    longestWordEver: '',
  }
  try {
    const raw = localStorage.getItem('word-snake-stats')
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<PersistedStats>
      return {
        highScores: { ...defaults.highScores, ...parsed.highScores },
        totalGames: parsed.totalGames ?? 0,
        totalWords: parsed.totalWords ?? 0,
        achievements: parsed.achievements ?? [],
        longestWordEver: parsed.longestWordEver ?? '',
      }
    }
  } catch { /* ignore */ }
  return defaults
}

function safeSetStats(stats: PersistedStats) {
  try {
    localStorage.setItem('word-snake-stats', JSON.stringify(stats))
  } catch { /* ignore */ }
}

// ========================
// SOUND SYSTEM
// ========================
class SoundEngine {
  private ctx: AudioContext | null = null
  private enabled = true

  private getCtx(): AudioContext | null {
    if (!this.ctx) {
      try { this.ctx = new AudioContext() } catch { return null }
    }
    return this.ctx
  }

  toggle() { this.enabled = !this.enabled; return this.enabled }
  isOn() { return this.enabled }

  playEat() {
    if (!this.enabled) return
    const ctx = this.getCtx(); if (!ctx) return
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain); gain.connect(ctx.destination)
    osc.type = 'sine'
    osc.frequency.setValueAtTime(523, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(1047, ctx.currentTime + 0.1)
    gain.gain.setValueAtTime(0.15, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2)
    osc.start(ctx.currentTime)
    osc.stop(ctx.currentTime + 0.2)
  }

  playCombo() {
    if (!this.enabled) return
    const ctx = this.getCtx(); if (!ctx) return
    const notes = [659, 784, 988]
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain); gain.connect(ctx.destination)
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.08)
      gain.gain.setValueAtTime(0.12, ctx.currentTime + i * 0.08)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.08 + 0.15)
      osc.start(ctx.currentTime + i * 0.08)
      osc.stop(ctx.currentTime + i * 0.08 + 0.15)
    })
  }

  playDie() {
    if (!this.enabled) return
    const ctx = this.getCtx(); if (!ctx) return
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain); gain.connect(ctx.destination)
    osc.type = 'sawtooth'
    osc.frequency.setValueAtTime(300, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(50, ctx.currentTime + 0.5)
    gain.gain.setValueAtTime(0.12, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5)
    osc.start(ctx.currentTime)
    osc.stop(ctx.currentTime + 0.5)
  }

  playCountdown() {
    if (!this.enabled) return
    const ctx = this.getCtx(); if (!ctx) return
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain); gain.connect(ctx.destination)
    osc.type = 'sine'
    osc.frequency.setValueAtTime(440, ctx.currentTime)
    gain.gain.setValueAtTime(0.1, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15)
    osc.start(ctx.currentTime)
    osc.stop(ctx.currentTime + 0.15)
  }

  playGo() {
    if (!this.enabled) return
    const ctx = this.getCtx(); if (!ctx) return
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain); gain.connect(ctx.destination)
    osc.type = 'sine'
    osc.frequency.setValueAtTime(880, ctx.currentTime)
    gain.gain.setValueAtTime(0.15, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.3)
    osc.start(ctx.currentTime)
    osc.stop(ctx.currentTime + 0.3)
  }

  playPowerup() {
    if (!this.enabled) return
    const ctx = this.getCtx(); if (!ctx) return
    const notes = [523, 659, 784, 1047]
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain); gain.connect(ctx.destination)
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.06)
      gain.gain.setValueAtTime(0.1, ctx.currentTime + i * 0.06)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.06 + 0.2)
      osc.start(ctx.currentTime + i * 0.06)
      osc.stop(ctx.currentTime + i * 0.06 + 0.2)
    })
  }
}

const soundEngine = new SoundEngine()

// ========================
// HELPER FUNCTIONS
// ========================
function getRandomWord(pool: string[]): string {
  return pool[Math.floor(Math.random() * pool.length)]
}

function getRandomPosition(
  snake: Position[],
  existingWords: WordItem[],
  powerups: PowerupItem[] = [],
  obstacles: Obstacle[] = []
): Position {
  let pos: Position
  let attempts = 0
  do {
    pos = {
      x: Math.floor(Math.random() * GRID_COLS),
      y: Math.floor(Math.random() * GRID_ROWS),
    }
    attempts++
  } while (
    attempts < 1000 &&
    (snake.some(s => s.x === pos.x && s.y === pos.y) ||
      existingWords.some(w => w.position.x === pos.x && w.position.y === pos.y) ||
      powerups.some(p => p.position.x === pos.x && p.position.y === pos.y) ||
      obstacles.some(o => o.position.x === pos.x && o.position.y === pos.y))
  )
  return pos
}

function generateBgStars(): BgStar[] {
  const stars: BgStar[] = []
  for (let i = 0; i < 35; i++) {
    stars.push({
      x: Math.random() * CANVAS_WIDTH,
      y: Math.random() * CANVAS_HEIGHT,
      phase: Math.random() * Math.PI * 2,
      speed: 0.01 + Math.random() * 0.02,
      size: 1 + Math.random() * 1,
    })
  }
  return stars
}

function generateObstacles(count: number, snake: Position[], words: WordItem[]): Obstacle[] {
  const obs: Obstacle[] = []
  for (let i = 0; i < count; i++) {
    let pos: Position
    let attempts = 0
    do {
      pos = {
        x: Math.floor(Math.random() * GRID_COLS),
        y: Math.floor(Math.random() * GRID_ROWS),
      }
      attempts++
    } while (
      attempts < 1000 &&
      (snake.some(s => s.x === pos.x && s.y === pos.y) ||
        words.some(w => w.position.x === pos.x && w.position.y === pos.y) ||
        obs.some(o => o.position.x === pos.x && o.position.y === pos.y) ||
        // Keep away from starting area
        (Math.abs(pos.x - 11) <= 3 && Math.abs(pos.y - 11) <= 3))
    )
    obs.push({ position: pos })
  }
  return obs
}

// ========================
// GAME STATE TYPE
// ========================
interface GameState {
  snake: Position[]
  words: WordItem[]
  collectedWords: string[]
  direction: Direction
  nextDirection: Direction
  score: number
  speed: number
  isPlaying: boolean
  isGameOver: boolean
  isPaused: boolean
  highScore: number
  wordIdCounter: number
  floatingTexts: FloatingText[]
  particles: Particle[]
  combo: number
  comboTimer: number
  longestWord: string
  difficulty: Difficulty
  moveCount: number
  wordsEatenThisSession: number
  graceMovesLeft: number
  // New fields
  powerups: PowerupItem[]
  activePowerups: ActivePowerup[]
  obstacles: Obstacle[]
  trail: TrailDot[]
  bgStars: BgStar[]
  powerupsCollectedThisSession: number
  baseSpeed: number
  frameCount: number
}

// ========================
// MAIN COMPONENT
// ========================
export default function SnakeWordGame() {
  const { toast } = useToast()

  const gameStateRef = useRef<GameState>({
    snake: [{ x: 11, y: 11 }],
    words: [],
    collectedWords: [],
    direction: 'RIGHT',
    nextDirection: 'RIGHT',
    score: 0,
    speed: 200,
    isPlaying: false,
    isGameOver: false,
    isPaused: false,
    highScore: 0,
    wordIdCounter: 0,
    floatingTexts: [],
    particles: [],
    combo: 0,
    comboTimer: 0,
    longestWord: '',
    difficulty: 'medium',
    moveCount: 0,
    wordsEatenThisSession: 0,
    graceMovesLeft: 0,
    powerups: [],
    activePowerups: [],
    obstacles: [],
    trail: [],
    bgStars: generateBgStars(),
    powerupsCollectedThisSession: 0,
    baseSpeed: 200,
    frameCount: 0,
  })

  const gameLoopRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animFrameRef = useRef<number>(0)
  const soundEnabledRef = useRef(true)
  const statsRef = useRef<PersistedStats>(safeGetStats())
  const achievementsShownRef = useRef<Set<string>>(new Set())

  const [renderState, setRenderState] = useState({
    snake: [{ x: 11, y: 11 }] as Position[],
    words: [] as WordItem[],
    collectedWords: [] as string[],
    score: 0,
    isPlaying: false,
    isGameOver: false,
    isPaused: false,
    highScore: 0,
    speed: 200,
    combo: 0,
    comboTimer: 30,
    longestWord: '',
    difficulty: 'medium' as Difficulty,
    moveCount: 0,
    wordsEatenThisSession: 0,
    soundEnabled: true,
    // New render state
    powerups: [] as PowerupItem[],
    activePowerups: [] as ActivePowerup[],
    obstacles: [] as Obstacle[],
    powerupsCollectedThisSession: 0,
    stats: safeGetStats() as PersistedStats,
  })

  const syncToRender = useCallback(() => {
    const gs = gameStateRef.current
    setRenderState({
      snake: [...gs.snake],
      words: gs.words.map(w => ({ ...w })),
      collectedWords: [...gs.collectedWords],
      score: gs.score,
      isPlaying: gs.isPlaying,
      isGameOver: gs.isGameOver,
      isPaused: gs.isPaused,
      highScore: gs.highScore,
      speed: gs.speed,
      combo: gs.combo,
      comboTimer: gs.comboTimer,
      longestWord: gs.longestWord,
      difficulty: gs.difficulty,
      moveCount: gs.moveCount,
      wordsEatenThisSession: gs.wordsEatenThisSession,
      soundEnabled: soundEnabledRef.current,
      powerups: gs.powerups.map(p => ({ ...p })),
      activePowerups: gs.activePowerups.map(a => ({ ...a })),
      obstacles: gs.obstacles.map(o => ({ ...o })),
      powerupsCollectedThisSession: gs.powerupsCollectedThisSession,
      stats: { ...statsRef.current },
    })
  }, [])

  // Check and unlock achievements
  const checkAchievements = useCallback(() => {
    const gs = gameStateRef.current
    const stats = statsRef.current
    ACHIEVEMENTS.forEach(ach => {
      if (!stats.achievements.includes(ach.id) && !achievementsShownRef.current.has(ach.id)) {
        if (ach.check(gs, stats)) {
          achievementsShownRef.current.add(ach.id)
          stats.achievements.push(ach.id)
          safeSetStats(stats)
          toast({
            title: `${ach.emoji} ${ach.name}`,
            description: ach.desc,
          })
        }
      }
    })
  }, [toast])

  // Spawn a word
  const spawnWord = useCallback((snake: Position[], existingWords: WordItem[]): WordItem => {
    const gs = gameStateRef.current
    const config = DIFFICULTY_CONFIG[gs.difficulty]
    const id = ++gs.wordIdCounter
    const position = getRandomPosition(snake, existingWords, gs.powerups, gs.obstacles)
    const word = getRandomWord(config.wordPool)
    return { word, position, id }
  }, [])

  // Spawn a powerup
  const spawnPowerup = useCallback((snake: Position[], existingWords: WordItem[]): PowerupItem | null => {
    if (Math.random() > 0.15) return null
    const gs = gameStateRef.current
    const types: PowerupType[] = ['speed', 'shield', 'magnet', 'diamond']
    const type = types[Math.floor(Math.random() * types.length)]
    const id = ++gs.wordIdCounter
    const position = getRandomPosition(snake, existingWords, gs.powerups, gs.obstacles)
    return { type, position, id }
  }, [])

  // Spawn particles
  const spawnParticles = useCallback((x: number, y: number, color: string, count: number) => {
    const gs = gameStateRef.current
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + Math.random() * 0.5
      const speed = 1 + Math.random() * 3
      gs.particles.push({
        x, y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: 40 + Math.random() * 20,
        maxLife: 60,
        color,
        size: 2 + Math.random() * 3,
      })
    }
  }, [])

  // Initialize / reset game
  const initGame = useCallback(() => {
    const gs = gameStateRef.current

    // Save stats before reset
    const stats = statsRef.current
    stats.highScores[gs.difficulty] = Math.max(stats.highScores[gs.difficulty], gs.score)
    if (gs.longestWord && gs.longestWord.length > stats.longestWordEver.length) {
      stats.longestWordEver = gs.longestWord
    }
    if (gs.isGameOver || gs.isPlaying) {
      stats.totalGames += 1
      stats.totalWords += gs.wordsEatenThisSession
    }
    safeSetStats(stats)

    gs.highScore = Math.max(gs.highScore, gs.score)
    const config = DIFFICULTY_CONFIG[gs.difficulty]

    const initialSnake = [
      { x: 11, y: 11 },
      { x: 10, y: 11 },
      { x: 9, y: 11 },
    ]
    const wordList: WordItem[] = []
    for (let i = 0; i < config.wordCount; i++) {
      wordList.push(spawnWord(initialSnake, wordList))
    }

    // Generate obstacles for hard mode
    const obs = generateObstacles(config.obstacles, initialSnake, wordList)

    gs.snake = initialSnake
    gs.words = wordList
    gs.collectedWords = []
    gs.direction = 'RIGHT'
    gs.nextDirection = 'RIGHT'
    gs.score = 0
    gs.speed = config.speed
    gs.baseSpeed = config.speed
    gs.isGameOver = false
    gs.isPaused = false
    gs.floatingTexts = []
    gs.particles = []
    gs.combo = 0
    gs.comboTimer = 0
    gs.longestWord = ''
    gs.moveCount = 0
    gs.wordsEatenThisSession = 0
    gs.graceMovesLeft = config.graceMoves
    gs.powerups = []
    gs.activePowerups = []
    gs.obstacles = obs
    gs.trail = []
    gs.bgStars = generateBgStars()
    gs.powerupsCollectedThisSession = 0
    gs.frameCount = 0

    // Reset achievement tracking for new game
    achievementsShownRef.current = new Set()
  }, [spawnWord])

  // ========================
  // DRAW GAME
  // ========================
  const drawGame = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const gs = gameStateRef.current
    gs.frameCount += 1
    const now = Date.now()

    // Clear
    ctx.fillStyle = '#0f172a'
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

    // Background stars
    gs.bgStars.forEach(star => {
      star.phase += star.speed
      const alpha = 0.15 + 0.15 * Math.sin(star.phase)
      ctx.fillStyle = `rgba(200, 210, 240, ${alpha})`
      ctx.beginPath()
      ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2)
      ctx.fill()
    })

    // Grid
    ctx.strokeStyle = 'rgba(51, 65, 85, 0.2)'
    ctx.lineWidth = 0.5
    for (let x = 0; x <= GRID_COLS; x++) {
      ctx.beginPath()
      ctx.moveTo(x * CELL_SIZE, 0)
      ctx.lineTo(x * CELL_SIZE, CANVAS_HEIGHT)
      ctx.stroke()
    }
    for (let y = 0; y <= GRID_ROWS; y++) {
      ctx.beginPath()
      ctx.moveTo(0, y * CELL_SIZE)
      ctx.lineTo(CANVAS_WIDTH, y * CELL_SIZE)
      ctx.stroke()
    }

    // Draw obstacles (hard mode)
    gs.obstacles.forEach(obs => {
      const px = obs.position.x * CELL_SIZE
      const py = obs.position.y * CELL_SIZE

      // Stone block
      ctx.fillStyle = '#475569'
      ctx.beginPath()
      ctx.roundRect(px + 1, py + 1, CELL_SIZE - 2, CELL_SIZE - 2, 3)
      ctx.fill()

      // Cross-hatch pattern
      ctx.strokeStyle = 'rgba(71, 85, 105, 0.8)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(px + 4, py + 4)
      ctx.lineTo(px + CELL_SIZE - 4, py + CELL_SIZE - 4)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(px + CELL_SIZE - 4, py + 4)
      ctx.lineTo(px + 4, py + CELL_SIZE - 4)
      ctx.stroke()

      // Border
      ctx.strokeStyle = '#64748b'
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.roundRect(px + 1, py + 1, CELL_SIZE - 2, CELL_SIZE - 2, 3)
      ctx.stroke()
    })

    // Draw power-ups
    gs.powerups.forEach(pu => {
      const px = pu.position.x * CELL_SIZE + CELL_SIZE / 2
      const py = pu.position.y * CELL_SIZE + CELL_SIZE / 2
      const color = POWERUP_COLORS[pu.type]

      // Glow
      ctx.shadowColor = color
      ctx.shadowBlur = 12
      ctx.fillStyle = color + '40'

      if (pu.type === 'speed') {
        // Lightning bolt shape (yellow)
        ctx.beginPath()
        ctx.moveTo(px + 2, py - 8)
        ctx.lineTo(px - 4, py + 1)
        ctx.lineTo(px - 1, py + 1)
        ctx.lineTo(px - 2, py + 8)
        ctx.lineTo(px + 4, py - 1)
        ctx.lineTo(px + 1, py - 1)
        ctx.closePath()
        ctx.fill()
        ctx.strokeStyle = color
        ctx.lineWidth = 1.5
        ctx.stroke()
      } else if (pu.type === 'shield') {
        // Hexagon (cyan)
        ctx.beginPath()
        for (let i = 0; i < 6; i++) {
          const angle = (Math.PI / 3) * i - Math.PI / 6
          const hx = px + 9 * Math.cos(angle)
          const hy = py + 9 * Math.sin(angle)
          if (i === 0) ctx.moveTo(hx, hy)
          else ctx.lineTo(hx, hy)
        }
        ctx.closePath()
        ctx.fill()
        ctx.strokeStyle = color
        ctx.lineWidth = 1.5
        ctx.stroke()
      } else if (pu.type === 'magnet') {
        // U shape (pink)
        ctx.lineWidth = 3
        ctx.strokeStyle = color
        ctx.beginPath()
        ctx.arc(px, py + 2, 6, 0, Math.PI)
        ctx.stroke()
        ctx.beginPath()
        ctx.moveTo(px - 6, py + 2)
        ctx.lineTo(px - 6, py - 5)
        ctx.stroke()
        ctx.beginPath()
        ctx.moveTo(px + 6, py + 2)
        ctx.lineTo(px + 6, py - 5)
        ctx.stroke()
      } else if (pu.type === 'diamond') {
        // Diamond shape (purple)
        ctx.beginPath()
        ctx.moveTo(px, py - 9)
        ctx.lineTo(px + 8, py)
        ctx.lineTo(px, py + 9)
        ctx.lineTo(px - 8, py)
        ctx.closePath()
        ctx.fill()
        ctx.strokeStyle = color
        ctx.lineWidth = 1.5
        ctx.stroke()
      }

      ctx.shadowBlur = 0
    })

    // Draw words with glow
    gs.words.forEach((wordItem, index) => {
      const { position, word } = wordItem
      const color = WORD_COLORS[index % WORD_COLORS.length]
      const px = position.x * CELL_SIZE
      const py = position.y * CELL_SIZE

      const wordWidth = Math.max(word.length * 9 + 10, CELL_SIZE + 6)
      const xOffset = (wordWidth - CELL_SIZE) / 2
      const rx = px - xOffset
      const ry = py
      const rw = wordWidth
      const rh = CELL_SIZE
      const r = 5

      // Glow
      ctx.shadowColor = color
      ctx.shadowBlur = 10
      ctx.fillStyle = color + '30'
      ctx.strokeStyle = color
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(rx + r, ry)
      ctx.lineTo(rx + rw - r, ry)
      ctx.arcTo(rx + rw, ry, rx + rw, ry + r, r)
      ctx.lineTo(rx + rw, ry + rh - r)
      ctx.arcTo(rx + rw, ry + rh, rx + rw - r, ry + rh, r)
      ctx.lineTo(rx + r, ry + rh)
      ctx.arcTo(rx, ry + rh, rx, ry + rh - r, r)
      ctx.lineTo(rx, ry + r)
      ctx.arcTo(rx, ry, rx + r, ry, r)
      ctx.closePath()
      ctx.fill()
      ctx.stroke()
      ctx.shadowBlur = 0

      ctx.fillStyle = '#ffffff'
      ctx.font = 'bold 11px "Geist Mono", monospace'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(word, px + CELL_SIZE / 2, py + CELL_SIZE / 2)
    })

    // Draw trail
    gs.trail = gs.trail.filter(t => t.age < t.maxAge)
    gs.trail.forEach(t => {
      t.age += 1
      const alpha = Math.max(0, 1 - t.age / t.maxAge) * 0.4
      const px = t.x * CELL_SIZE + CELL_SIZE / 2
      const py = t.y * CELL_SIZE + CELL_SIZE / 2
      ctx.fillStyle = `rgba(74, 222, 128, ${alpha})`
      ctx.shadowColor = `rgba(74, 222, 128, ${alpha * 0.5})`
      ctx.shadowBlur = 6
      ctx.beginPath()
      ctx.arc(px, py, CELL_SIZE / 3, 0, Math.PI * 2)
      ctx.fill()
      ctx.shadowBlur = 0
    })

    // Draw snake
    const snake = gs.snake
    snake.forEach((segment, index) => {
      const px = segment.x * CELL_SIZE
      const py = segment.y * CELL_SIZE

      if (index === 0) {
        // Head glow
        const headColor = gs.activePowerups.some(ap => ap.type === 'shield') ? '#06b6d4' : '#4ade80'
        ctx.shadowColor = headColor
        ctx.shadowBlur = 12

        const gradient = ctx.createRadialGradient(
          px + CELL_SIZE / 2, py + CELL_SIZE / 2, 2,
          px + CELL_SIZE / 2, py + CELL_SIZE / 2, CELL_SIZE / 2
        )
        gradient.addColorStop(0, gs.activePowerups.some(ap => ap.type === 'shield') ? '#67e8f9' : '#86efac')
        gradient.addColorStop(1, gs.activePowerups.some(ap => ap.type === 'shield') ? '#0891b2' : '#16a34a')
        ctx.fillStyle = gradient
        ctx.beginPath()
        ctx.roundRect(px + 1, py + 1, CELL_SIZE - 2, CELL_SIZE - 2, 6)
        ctx.fill()
        ctx.shadowBlur = 0

        // Eyes
        ctx.fillStyle = '#ffffff'
        const dir = gs.direction
        let eye1x = px + CELL_SIZE / 2
        let eye1y = py + CELL_SIZE / 2
        let eye2x = px + CELL_SIZE / 2
        let eye2y = py + CELL_SIZE / 2
        if (dir === 'UP')    { eye1x -= 4; eye2x += 4; eye1y -= 4; eye2y -= 4; }
        if (dir === 'DOWN')  { eye1x -= 4; eye2x += 4; eye1y += 4; eye2y += 4; }
        if (dir === 'LEFT')  { eye1x -= 4; eye2x -= 4; eye1y -= 4; eye2y += 4; }
        if (dir === 'RIGHT') { eye1x += 4; eye2x += 4; eye1y -= 4; eye2y += 4; }

        ctx.beginPath()
        ctx.arc(eye1x, eye1y, 3, 0, Math.PI * 2)
        ctx.fill()
        ctx.beginPath()
        ctx.arc(eye2x, eye2y, 3, 0, Math.PI * 2)
        ctx.fill()

        // Pupils
        ctx.fillStyle = '#0f172a'
        const pox = dir === 'RIGHT' ? 1 : dir === 'LEFT' ? -1 : 0
        const poy = dir === 'DOWN' ? 1 : dir === 'UP' ? -1 : 0
        ctx.beginPath()
        ctx.arc(eye1x + pox, eye1y + poy, 1.5, 0, Math.PI * 2)
        ctx.fill()
        ctx.beginPath()
        ctx.arc(eye2x + pox, eye2y + poy, 1.5, 0, Math.PI * 2)
        ctx.fill()
      } else {
        // Body with gradient
        const t = index / snake.length
        const cr = Math.round(74 - t * 30)
        const cg = Math.round(222 - t * 60)
        const cb = Math.round(128 - t * 30)
        ctx.fillStyle = `rgb(${cr}, ${cg}, ${cb})`
        ctx.beginPath()
        ctx.roundRect(px + 2, py + 2, CELL_SIZE - 4, CELL_SIZE - 4, 4)
        ctx.fill()

        // Scale pattern
        ctx.fillStyle = `rgba(255, 255, 255, ${0.15 - t * 0.1})`
        ctx.beginPath()
        ctx.arc(px + CELL_SIZE / 2, py + CELL_SIZE / 2, 3, 0, Math.PI * 2)
        ctx.fill()
      }
    })

    // Draw particles
    gs.particles = gs.particles.filter(p => p.life > 0)
    gs.particles.forEach(p => {
      p.x += p.vx
      p.y += p.vy
      p.vy += 0.05 // gravity
      p.life -= 1
      const alpha = Math.max(0, p.life / p.maxLife)
      ctx.fillStyle = p.color + Math.round(alpha * 255).toString(16).padStart(2, '0')
      ctx.beginPath()
      ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2)
      ctx.fill()
    })

    // Draw floating texts
    gs.floatingTexts = gs.floatingTexts.filter(ft => ft.age < 60)
    gs.floatingTexts.forEach(ft => {
      ft.age += 1
      ft.y -= 0.8
      const alpha = Math.max(0, 1 - ft.age / 60)
      const scale = ft.age < 10 ? 1 + (10 - ft.age) * 0.02 : 1
      ctx.save()
      ctx.translate(ft.x, ft.y)
      ctx.scale(scale, scale)
      ctx.fillStyle = ft.color + Math.round(alpha * 255).toString(16).padStart(2, '0')
      ctx.font = `bold ${ft.size || 14}px "Geist Sans", sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(ft.text, 0, 0)
      ctx.restore()
    })

    // HUD on canvas
    if (gs.isPlaying || gs.isGameOver) {
      // Score
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)'
      ctx.beginPath()
      ctx.roundRect(8, 8, 110, 28, 6)
      ctx.fill()
      ctx.fillStyle = '#eab308'
      ctx.font = 'bold 14px "Geist Sans", sans-serif'
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      ctx.fillText(`⭐ ${gs.score}`, 16, 22)

      // Combo
      if (gs.combo >= 2) {
        ctx.fillStyle = 'rgba(139, 92, 246, 0.5)'
        ctx.beginPath()
        ctx.roundRect(CANVAS_WIDTH - 100, 8, 92, 28, 6)
        ctx.fill()
        ctx.fillStyle = '#c4b5fd'
        ctx.font = 'bold 14px "Geist Sans", sans-serif'
        ctx.textAlign = 'right'
        ctx.fillText(`🔥 x${gs.combo}`, CANVAS_WIDTH - 16, 22)
      }

      // Snake length indicator
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)'
      ctx.beginPath()
      ctx.roundRect(8, 42, 80, 22, 4)
      ctx.fill()
      ctx.fillStyle = '#86efac'
      ctx.font = '11px "Geist Sans", sans-serif'
      ctx.textAlign = 'left'
      ctx.fillText(`🐍 ${gs.snake.length} 格`, 16, 53)

      // Active powerups on canvas HUD
      const activeNow = gs.activePowerups.filter(ap => ap.expiresAt > now)
      if (activeNow.length > 0) {
        let hudX = 8
        const hudY = 70
        activeNow.forEach(ap => {
          const remaining = Math.max(0, Math.ceil((ap.expiresAt - now) / 1000))
          const color = POWERUP_COLORS[ap.type]
          ctx.fillStyle = color + '40'
          ctx.beginPath()
          ctx.roundRect(hudX, hudY, 72, 20, 4)
          ctx.fill()
          ctx.strokeStyle = color
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.roundRect(hudX, hudY, 72, 20, 4)
          ctx.stroke()
          ctx.fillStyle = color
          ctx.font = 'bold 10px "Geist Sans", sans-serif'
          ctx.textAlign = 'left'
          ctx.textBaseline = 'middle'
          ctx.fillText(`${POWERUP_LABELS[ap.type]} ${remaining}s`, hudX + 4, hudY + 10)
          hudX += 76
        })
      }
    }
  }, [])

  // ========================
  // GAME STEP
  // ========================
  const gameStep = useCallback(() => {
    const gs = gameStateRef.current
    if (!gs.isPlaying || gs.isPaused || gs.isGameOver) return

    gs.direction = gs.nextDirection
    gs.moveCount += 1
    const now = Date.now()

    // Decrease combo timer
    if (gs.comboTimer > 0) {
      gs.comboTimer -= 1
      if (gs.comboTimer <= 0) gs.combo = 0
    }

    // Expire active powerups
    gs.activePowerups = gs.activePowerups.filter(ap => ap.expiresAt > now)

    // Calculate current speed (speed boost slows down = higher ms)
    const hasSpeedBoost = gs.activePowerups.some(ap => ap.type === 'speed')
    const effectiveSpeed = hasSpeedBoost ? Math.min(gs.baseSpeed + 120, gs.baseSpeed * 1.6) : gs.baseSpeed
    gs.speed = effectiveSpeed

    const head = { ...gs.snake[0] }
    switch (gs.direction) {
      case 'UP': head.y -= 1; break
      case 'DOWN': head.y += 1; break
      case 'LEFT': head.x -= 1; break
      case 'RIGHT': head.x += 1; break
    }

    // Wall collision (with grace period / shield)
    if (head.x < 0 || head.x >= GRID_COLS || head.y < 0 || head.y >= GRID_ROWS) {
      const hasShield = gs.activePowerups.some(ap => ap.type === 'shield')
      if (gs.graceMovesLeft > 0) {
        if (head.x < 0) head.x = GRID_COLS - 1
        if (head.x >= GRID_COLS) head.x = 0
        if (head.y < 0) head.y = GRID_ROWS - 1
        if (head.y >= GRID_ROWS) head.y = 0
        gs.graceMovesLeft -= 1
      } else if (hasShield) {
        // Shield absorbs one wall collision
        gs.activePowerups = gs.activePowerups.filter(ap => ap.type !== 'shield')
        if (head.x < 0) head.x = GRID_COLS - 1
        if (head.x >= GRID_COLS) head.x = 0
        if (head.y < 0) head.y = GRID_ROWS - 1
        if (head.y >= GRID_ROWS) head.y = 0
        gs.floatingTexts.push({
          text: '🛡️ 护盾抵消!',
          x: head.x * CELL_SIZE + CELL_SIZE / 2,
          y: head.y * CELL_SIZE,
          age: 0,
          color: '#06b6d4',
          size: 16,
        })
      } else {
        gs.isPlaying = false
        gs.isGameOver = true
        gs.highScore = Math.max(gs.highScore, gs.score)
        // Save stats on game over
        const stats = statsRef.current
        stats.highScores[gs.difficulty] = Math.max(stats.highScores[gs.difficulty], gs.score)
        stats.totalGames += 1
        stats.totalWords += gs.wordsEatenThisSession
        if (gs.longestWord && gs.longestWord.length > stats.longestWordEver.length) {
          stats.longestWordEver = gs.longestWord
        }
        safeSetStats(stats)
        soundEngine.playDie()
        syncToRender()
        return
      }
    }

    // Obstacle collision (hard mode)
    if (gs.obstacles.some(o => o.position.x === head.x && o.position.y === head.y)) {
      gs.isPlaying = false
      gs.isGameOver = true
      gs.highScore = Math.max(gs.highScore, gs.score)
      const stats = statsRef.current
      stats.highScores[gs.difficulty] = Math.max(stats.highScores[gs.difficulty], gs.score)
      stats.totalGames += 1
      stats.totalWords += gs.wordsEatenThisSession
      if (gs.longestWord && gs.longestWord.length > stats.longestWordEver.length) {
        stats.longestWordEver = gs.longestWord
      }
      safeSetStats(stats)
      soundEngine.playDie()
      syncToRender()
      return
    }

    // Self collision
    if (gs.snake.some(s => s.x === head.x && s.y === head.y)) {
      const hasShield = gs.activePowerups.some(ap => ap.type === 'shield')
      if (hasShield) {
        gs.activePowerups = gs.activePowerups.filter(ap => ap.type !== 'shield')
        gs.floatingTexts.push({
          text: '🛡️ 护盾抵消!',
          x: head.x * CELL_SIZE + CELL_SIZE / 2,
          y: head.y * CELL_SIZE,
          age: 0,
          color: '#06b6d4',
          size: 16,
        })
        // Don't die, but also can't overlap, so skip this move
        syncToRender()
        return
      }
      gs.isPlaying = false
      gs.isGameOver = true
      gs.highScore = Math.max(gs.highScore, gs.score)
      const stats = statsRef.current
      stats.highScores[gs.difficulty] = Math.max(stats.highScores[gs.difficulty], gs.score)
      stats.totalGames += 1
      stats.totalWords += gs.wordsEatenThisSession
      if (gs.longestWord && gs.longestWord.length > stats.longestWordEver.length) {
        stats.longestWordEver = gs.longestWord
      }
      safeSetStats(stats)
      soundEngine.playDie()
      syncToRender()
      return
    }

    // Add trail from tail before moving
    const tail = gs.snake[gs.snake.length - 1]
    gs.trail.push({ x: tail.x, y: tail.y, age: 0, maxAge: 3 })

    const newSnake = [head, ...gs.snake]
    const config = DIFFICULTY_CONFIG[gs.difficulty]

    // Check powerup collision
    const eatenPowerupIndex = gs.powerups.findIndex(
      pu => pu.position.x === head.x && pu.position.y === head.y
    )

    if (eatenPowerupIndex >= 0) {
      const pu = gs.powerups[eatenPowerupIndex]
      gs.powerups = gs.powerups.filter((_, i) => i !== eatenPowerupIndex)
      gs.powerupsCollectedThisSession += 1

      // Apply powerup
      let duration = 0
      if (pu.type === 'speed') duration = 5000
      if (pu.type === 'shield') duration = 999999 // Shield lasts until used
      if (pu.type === 'magnet') duration = 999999 // Magnet lasts until next word eaten
      if (pu.type === 'diamond') duration = 10000

      // Remove existing same-type powerup
      gs.activePowerups = gs.activePowerups.filter(ap => ap.type !== pu.type)
      gs.activePowerups.push({ type: pu.type, expiresAt: now + duration })

      // Visual feedback
      const color = POWERUP_COLORS[pu.type]
      gs.floatingTexts.push({
        text: POWERUP_LABELS[pu.type] + '!',
        x: head.x * CELL_SIZE + CELL_SIZE / 2,
        y: head.y * CELL_SIZE,
        age: 0,
        color,
        size: 16,
      })
      spawnParticles(
        head.x * CELL_SIZE + CELL_SIZE / 2,
        head.y * CELL_SIZE + CELL_SIZE / 2,
        color,
        12
      )

      soundEngine.playPowerup()
    }

    // Check word collision
    const eatenWordIndex = gs.words.findIndex(
      w => w.position.x === head.x && w.position.y === head.y
    )

    if (eatenWordIndex >= 0) {
      const eatenWord = gs.words[eatenWordIndex]
      gs.collectedWords = [...gs.collectedWords, eatenWord.word]
      gs.wordsEatenThisSession += 1

      // Combo system
      gs.combo += 1
      gs.comboTimer = 30 // ~5 seconds at normal speed
      const comboMultiplier = Math.min(gs.combo, 5)
      const basePoints = eatenWord.word.length * 10
      let points = basePoints * comboMultiplier

      // Magnet: triple points
      const hasMagnet = gs.activePowerups.some(ap => ap.type === 'magnet')
      if (hasMagnet) {
        points *= 3
        // Remove magnet after use
        gs.activePowerups = gs.activePowerups.filter(ap => ap.type !== 'magnet')
      }

      // Diamond: double points
      const hasDiamond = gs.activePowerups.some(ap => ap.type === 'diamond')
      if (hasDiamond) {
        points *= 2
      }

      gs.score += points

      // Track longest word
      if (eatenWord.word.length > gs.longestWord.length) {
        gs.longestWord = eatenWord.word
      }

      gs.baseSpeed = Math.max(gs.baseSpeed - config.speedInc, config.minSpeed)

      // Visual feedback
      const wordColor = WORD_COLORS[gs.words.indexOf(eatenWord) % WORD_COLORS.length]
      let floatText = `+${points} ${eatenWord.word}`
      if (comboMultiplier > 1) floatText += ` x${comboMultiplier}`
      if (hasMagnet) floatText += ' 🧲x3'
      if (hasDiamond) floatText += ' 💎x2'

      gs.floatingTexts.push({
        text: floatText,
        x: head.x * CELL_SIZE + CELL_SIZE / 2,
        y: head.y * CELL_SIZE,
        age: 0,
        color: hasMagnet ? '#ec4899' : hasDiamond ? '#a855f7' : comboMultiplier >= 3 ? '#fbbf24' : wordColor,
        size: hasMagnet || hasDiamond ? 16 : comboMultiplier >= 3 ? 18 : 14,
      })

      // Particles!
      spawnParticles(
        head.x * CELL_SIZE + CELL_SIZE / 2,
        head.y * CELL_SIZE + CELL_SIZE / 2,
        wordColor,
        8 + comboMultiplier * 4
      )

      // Sound
      if (gs.combo >= 3) {
        soundEngine.playCombo()
      } else {
        soundEngine.playEat()
      }

      // Remove and respawn word
      const remaining = gs.words.filter((_, i) => i !== eatenWordIndex)
      const newWord = spawnWord(newSnake, remaining)
      gs.words = [...remaining, newWord]
      gs.snake = newSnake

      // Maybe spawn a powerup
      const newPu = spawnPowerup(newSnake, gs.words)
      if (newPu) {
        gs.powerups = [...gs.powerups, newPu]
      }

      // Check achievements
      checkAchievements()
    } else {
      newSnake.pop()
      gs.snake = newSnake
    }

    syncToRender()
  }, [spawnWord, spawnPowerup, spawnParticles, syncToRender, checkAchievements])

  // Render loop
  useEffect(() => {
    let running = true
    const render = () => {
      if (!running) return
      drawGame()
      animFrameRef.current = requestAnimationFrame(render)
    }
    animFrameRef.current = requestAnimationFrame(render)
    return () => { running = false; cancelAnimationFrame(animFrameRef.current) }
  }, [drawGame])

  // Game loop
  useEffect(() => {
    const tick = () => {
      if (gameStateRef.current.isPlaying && !gameStateRef.current.isPaused && !gameStateRef.current.isGameOver) {
        gameStep()
        gameLoopRef.current = setTimeout(tick, gameStateRef.current.speed)
      } else {
        gameLoopRef.current = null
      }
    }
    const interval = setInterval(() => {
      const gs = gameStateRef.current
      if (gs.isPlaying && !gs.isPaused && !gs.isGameOver && !gameLoopRef.current) {
        gameLoopRef.current = setTimeout(tick, gs.speed)
      }
    }, 100)
    return () => {
      clearInterval(interval)
      if (gameLoopRef.current) { clearTimeout(gameLoopRef.current); gameLoopRef.current = null }
    }
  }, [gameStep])

  // ========================
  // COUNTDOWN & START
  // ========================
  const [countdown, setCountdown] = useState(0)
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const startGame = useCallback(() => {
    if (countdownRef.current) { clearInterval(countdownRef.current); countdownRef.current = null }
    initGame()
    syncToRender()
    setCountdown(3)
    soundEngine.playCountdown()
    let count = 3
    countdownRef.current = setInterval(() => {
      count -= 1
      if (count <= 0) {
        if (countdownRef.current) clearInterval(countdownRef.current)
        countdownRef.current = null
        setCountdown(0)
        gameStateRef.current.isPlaying = true
        syncToRender()
        soundEngine.playGo()
      } else {
        setCountdown(count)
        soundEngine.playCountdown()
      }
    }, 800)
  }, [initGame, syncToRender])

  // ========================
  // KEYBOARD CONTROLS
  // ========================
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd', ' '].includes(e.key)) {
        e.preventDefault()
      }
      const gs = gameStateRef.current
      if (e.key === ' ') {
        if (gs.isGameOver || !gs.isPlaying) { startGame(); return }
        else {
          gs.isPaused = !gs.isPaused
          if (!gs.isPaused && gameLoopRef.current) { clearTimeout(gameLoopRef.current); gameLoopRef.current = null }
          syncToRender()
        }
        return
      }
      const current = gs.direction
      switch (e.key) {
        case 'ArrowUp': case 'w': case 'W': if (current !== 'DOWN') gs.nextDirection = 'UP'; break
        case 'ArrowDown': case 's': case 'S': if (current !== 'UP') gs.nextDirection = 'DOWN'; break
        case 'ArrowLeft': case 'a': case 'A': if (current !== 'RIGHT') gs.nextDirection = 'LEFT'; break
        case 'ArrowRight': case 'd': case 'D': if (current !== 'LEFT') gs.nextDirection = 'RIGHT'; break
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [startGame, syncToRender])

  // ========================
  // TOUCH CONTROLS
  // ========================
  const touchStartRef = useRef<{ x: number; y: number } | null>(null)
  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    touchStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }
  }, [])
  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    if (!touchStartRef.current) return
    const dx = e.changedTouches[0].clientX - touchStartRef.current.x
    const dy = e.changedTouches[0].clientY - touchStartRef.current.y
    if (Math.abs(dx) < 20 && Math.abs(dy) < 20) return
    const gs = gameStateRef.current
    const current = gs.direction
    if (Math.abs(dx) > Math.abs(dy)) {
      if (dx > 0 && current !== 'LEFT') gs.nextDirection = 'RIGHT'
      else if (dx < 0 && current !== 'RIGHT') gs.nextDirection = 'LEFT'
    } else {
      if (dy > 0 && current !== 'UP') gs.nextDirection = 'DOWN'
      else if (dy < 0 && current !== 'DOWN') gs.nextDirection = 'UP'
    }
    touchStartRef.current = null
  }, [])

  const handleDirectionButton = (dir: Direction) => {
    const gs = gameStateRef.current
    const current = gs.direction
    if (dir === 'UP' && current !== 'DOWN') gs.nextDirection = 'UP'
    if (dir === 'DOWN' && current !== 'UP') gs.nextDirection = 'DOWN'
    if (dir === 'LEFT' && current !== 'RIGHT') gs.nextDirection = 'LEFT'
    if (dir === 'RIGHT' && current !== 'LEFT') gs.nextDirection = 'RIGHT'
  }

  const toggleSound = () => {
    const enabled = soundEngine.toggle()
    soundEnabledRef.current = enabled
  }

  const setDifficulty = (d: Difficulty) => {
    const gs = gameStateRef.current
    if (gs.isPlaying && !gs.isGameOver) return
    gs.difficulty = d
    syncToRender()
  }

  const {
    snake, collectedWords, score, isPlaying, isGameOver, isPaused,
    highScore, speed, combo, longestWord, difficulty, wordsEatenThisSession,
    powerups, activePowerups, obstacles, powerupsCollectedThisSession, stats
  } = renderState

  const displayHighScore = Math.max(highScore, stats.highScores[difficulty], score)
  const config = DIFFICULTY_CONFIG[difficulty]
  const now = Date.now()
  const activePowerupsNow = activePowerups.filter(ap => ap.expiresAt > now)

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white">
      {/* Header */}
      <header className="border-b border-slate-700/50 bg-slate-900/80 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between flex-wrap gap-2">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center text-lg">🐍</div>
            <h1 className="text-xl font-bold tracking-tight">
              Word <span className="text-emerald-400">Snake</span>
            </h1>
          </div>
          <div className="flex items-center gap-2 flex-wrap">
            {/* Difficulty selector */}
            <div className="flex items-center gap-1 bg-slate-800 rounded-lg p-1">
              {(['easy', 'medium', 'hard'] as Difficulty[]).map(d => (
                <button
                  key={d}
                  onClick={() => setDifficulty(d)}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-all ${
                    difficulty === d
                      ? 'bg-emerald-600 text-white shadow-sm'
                      : 'text-slate-400 hover:text-slate-200 hover:bg-slate-700'
                  }`}
                >
                  {DIFFICULTY_CONFIG[d].emoji} {DIFFICULTY_CONFIG[d].label}
                </button>
              ))}
            </div>
            {/* Sound toggle */}
            <button
              onClick={toggleSound}
              className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-sm transition-colors"
              aria-label="音效开关"
            >
              {renderState.soundEnabled ? '🔊' : '🔇'}
            </button>
            <Badge variant="outline" className="border-emerald-500/50 text-emerald-400">
              🏆 {displayHighScore}
            </Badge>
            <Badge variant="outline" className="border-amber-500/50 text-amber-400">
              ⭐ {score}
            </Badge>
          </div>
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-6 flex flex-col lg:flex-row gap-6">
        {/* Game area */}
        <div className="flex-1 flex flex-col items-center gap-4">
          <Card className="w-full max-w-[580px] bg-slate-800/50 border-slate-700/50 shadow-2xl">
            <CardContent className="p-3">
              <div className="relative">
                <canvas
                  ref={canvasRef}
                  width={CANVAS_WIDTH}
                  height={CANVAS_HEIGHT}
                  className="rounded-lg border-2 border-slate-600/50"
                  onTouchStart={handleTouchStart}
                  onTouchEnd={handleTouchEnd}
                />

                {/* Countdown */}
                {countdown > 0 && !isGameOver && (
                  <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm rounded-lg flex flex-col items-center justify-center gap-4">
                    <div className="text-8xl font-black text-emerald-400 animate-pulse">{countdown}</div>
                    <p className="text-slate-300 text-sm">准备开始...</p>
                  </div>
                )}

                {/* Start screen */}
                {!isPlaying && !isGameOver && countdown === 0 && (
                  <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm rounded-lg flex flex-col items-center justify-center gap-4">
                    <div className="text-6xl mb-2">🐍</div>
                    <h2 className="text-2xl font-bold text-emerald-400">Word Snake</h2>
                    <p className="text-slate-300 text-sm text-center max-w-[280px]">
                      控制蛇吃掉单词，收集它们！<br />
                      用方向键或 WASD 控制方向
                    </p>
                    {/* Difficulty on start screen */}
                    <div className="flex gap-2 mt-2">
                      {(['easy', 'medium', 'hard'] as Difficulty[]).map(d => (
                        <button
                          key={d}
                          onClick={() => setDifficulty(d)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${
                            difficulty === d
                              ? 'bg-emerald-600/30 border-emerald-500 text-emerald-300'
                              : 'border-slate-600 text-slate-400 hover:border-slate-500'
                          }`}
                        >
                          {DIFFICULTY_CONFIG[d].emoji} {DIFFICULTY_CONFIG[d].label}
                        </button>
                      ))}
                    </div>
                    <Button onClick={startGame} size="lg" className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-8 mt-2">
                      开始游戏
                    </Button>
                  </div>
                )}

                {/* Paused */}
                {isPlaying && isPaused && (
                  <div className="absolute inset-0 bg-slate-900/70 backdrop-blur-sm rounded-lg flex flex-col items-center justify-center gap-4">
                    <div className="text-5xl">⏸️</div>
                    <h2 className="text-2xl font-bold text-amber-400">暂停</h2>
                    <p className="text-slate-300 text-sm">按空格键继续</p>
                    <Button
                      onClick={() => {
                        gameStateRef.current.isPaused = false
                        if (gameLoopRef.current) clearTimeout(gameLoopRef.current)
                        gameLoopRef.current = null
                        syncToRender()
                      }}
                      variant="outline"
                      className="border-amber-500/50 text-amber-400 hover:bg-amber-500/10"
                    >
                      继续游戏
                    </Button>
                  </div>
                )}

                {/* Game Over */}
                {isGameOver && (
                  <div className="absolute inset-0 bg-slate-900/85 backdrop-blur-sm rounded-lg flex flex-col items-center justify-center gap-3">
                    <div className="text-5xl">💀</div>
                    <h2 className="text-2xl font-bold text-red-400">游戏结束</h2>
                    <div className="text-center">
                      <p className="text-slate-300 text-sm">最终分数</p>
                      <p className="text-4xl font-black text-emerald-400">{score}</p>
                      <div className="flex items-center justify-center gap-6 mt-3">
                        <div className="text-center">
                          <p className="text-2xl font-bold text-amber-400">{wordsEatenThisSession}</p>
                          <p className="text-xs text-slate-400">单词</p>
                        </div>
                        <div className="w-px h-8 bg-slate-600" />
                        <div className="text-center">
                          <p className="text-2xl font-bold text-emerald-400">{snake.length}</p>
                          <p className="text-xs text-slate-400">长度</p>
                        </div>
                        <div className="w-px h-8 bg-slate-600" />
                        <div className="text-center">
                          <p className="text-2xl font-bold text-purple-400">{renderState.combo > 0 ? `x${renderState.combo}` : '-'}</p>
                          <p className="text-xs text-slate-400">连击</p>
                        </div>
                      </div>
                      {longestWord && (
                        <p className="text-xs text-slate-500 mt-2">最长单词: <span className="text-purple-400 font-medium">{longestWord}</span></p>
                      )}
                      {powerupsCollectedThisSession > 0 && (
                        <p className="text-xs text-slate-500 mt-1">收集道具: <span className="text-cyan-400 font-medium">{powerupsCollectedThisSession}</span></p>
                      )}
                      {collectedWords.length > 0 && (
                        <p className="text-xs text-slate-500 mt-1 max-w-[220px] mx-auto truncate">
                          {collectedWords.join(' ')}
                        </p>
                      )}
                    </div>
                    <Button onClick={startGame} size="lg" className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-8 mt-1">
                      再来一次
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Mobile D-pad - Cross layout */}
          <div className="lg:hidden flex flex-col items-center">
            <div className="grid grid-cols-3 grid-rows-3 gap-1 w-[168px]">
              {/* Row 1: empty, up, empty */}
              <div />
              <button
                className="w-14 h-14 rounded-xl bg-gradient-to-b from-slate-600 to-slate-700 border border-slate-500/50 text-slate-200 text-xl font-bold flex items-center justify-center shadow-lg active:scale-95 active:from-slate-500 active:to-slate-600 transition-all select-none"
                onClick={() => handleDirectionButton('UP')}
                aria-label="上"
              >
                ↑
              </button>
              <div />
              {/* Row 2: left, pause, right */}
              <button
                className="w-14 h-14 rounded-xl bg-gradient-to-b from-slate-600 to-slate-700 border border-slate-500/50 text-slate-200 text-xl font-bold flex items-center justify-center shadow-lg active:scale-95 active:from-slate-500 active:to-slate-600 transition-all select-none"
                onClick={() => handleDirectionButton('LEFT')}
                aria-label="左"
              >
                ←
              </button>
              <button
                className="w-14 h-14 rounded-full bg-gradient-to-b from-slate-700 to-slate-800 border border-slate-600/50 text-slate-400 text-sm flex items-center justify-center shadow-md active:scale-95 transition-all select-none"
                onClick={() => {
                  const gs = gameStateRef.current
                  if (gs.isPlaying && !gs.isGameOver) {
                    gs.isPaused = !gs.isPaused
                    if (!gs.isPaused && gameLoopRef.current) { clearTimeout(gameLoopRef.current); gameLoopRef.current = null }
                    syncToRender()
                  }
                }}
                aria-label="暂停"
              >
                ⏸
              </button>
              <button
                className="w-14 h-14 rounded-xl bg-gradient-to-b from-slate-600 to-slate-700 border border-slate-500/50 text-slate-200 text-xl font-bold flex items-center justify-center shadow-lg active:scale-95 active:from-slate-500 active:to-slate-600 transition-all select-none"
                onClick={() => handleDirectionButton('RIGHT')}
                aria-label="右"
              >
                →
              </button>
              {/* Row 3: empty, down, empty */}
              <div />
              <button
                className="w-14 h-14 rounded-xl bg-gradient-to-b from-slate-600 to-slate-700 border border-slate-500/50 text-slate-200 text-xl font-bold flex items-center justify-center shadow-lg active:scale-95 active:from-slate-500 active:to-slate-600 transition-all select-none"
                onClick={() => handleDirectionButton('DOWN')}
                aria-label="下"
              >
                ↓
              </button>
              <div />
            </div>
          </div>

          {/* Desktop controls */}
          <div className="hidden lg:flex gap-3 items-center">
            {isPlaying && !isGameOver && (
              <Button
                onClick={() => {
                  gameStateRef.current.isPaused = !gameStateRef.current.isPaused
                  if (!gameStateRef.current.isPaused && gameLoopRef.current) { clearTimeout(gameLoopRef.current); gameLoopRef.current = null }
                  syncToRender()
                }}
                variant="outline"
                className="border-slate-600 text-slate-300 hover:bg-slate-700"
              >
                {isPaused ? '▶ 继续' : '⏸ 暂停'}
              </Button>
            )}
            <div className="flex items-center gap-4 text-xs text-slate-500">
              <span>🎮 方向键/WASD</span>
              <span>⏸ 空格暂停</span>
              <span>{config.emoji} {config.label}模式</span>
            </div>
          </div>
        </div>

        {/* Word Collection Box */}
        <div className="lg:w-80 w-full">
          <Card className="bg-slate-800/50 border-slate-700/50 shadow-xl sticky top-6">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg flex items-center gap-2">
                <span className="text-2xl">📦</span>
                <span>单词收集盒</span>
                <Badge className="ml-auto bg-emerald-600 text-white">{collectedWords.length}</Badge>
              </CardTitle>
            </CardHeader>
            <Separator className="bg-slate-700/50" />

            {/* Active powerups indicator */}
            {activePowerupsNow.length > 0 && isPlaying && (
              <div className="mx-6 mt-3 space-y-1.5">
                {activePowerupsNow.map((ap, i) => {
                  const remaining = Math.max(0, Math.ceil((ap.expiresAt - now) / 1000))
                  const color = POWERUP_COLORS[ap.type]
                  const isInfinite = ap.type === 'shield' || ap.type === 'magnet'
                  return (
                    <div
                      key={`${ap.type}-${i}`}
                      className="flex items-center justify-between rounded-lg px-3 py-1.5 text-sm"
                      style={{ backgroundColor: color + '15', borderLeft: `3px solid ${color}` }}
                    >
                      <span className="font-medium" style={{ color }}>{POWERUP_LABELS[ap.type]}</span>
                      <span className="text-xs" style={{ color: color + 'aa' }}>
                        {isInfinite ? (ap.type === 'shield' ? '待使用' : '下次生效') : `${remaining}s`}
                      </span>
                    </div>
                  )
                })}
              </div>
            )}

            {/* Combo indicator */}
            {combo >= 2 && isPlaying && (
              <div className="mx-6 mt-3">
                <div className="bg-purple-900/30 border border-purple-500/30 rounded-lg p-2 text-center">
                  <span className="text-purple-300 text-sm font-bold">🔥 连击 x{combo}</span>
                  <div className="mt-1">
                    <Progress value={(renderState.comboTimer / 30) * 100} className="h-1.5 bg-purple-900/50 [&>div]:bg-purple-400" />
                  </div>
                </div>
              </div>
            )}

            <CardContent className="pt-4">
              {collectedWords.length === 0 ? (
                <div className="text-center py-8 text-slate-500">
                  <div className="text-4xl mb-2">🫙</div>
                  <p className="text-sm">还没有收集到单词</p>
                  <p className="text-xs mt-1">吃掉蛇路上的单词吧！</p>
                </div>
              ) : (
                <ScrollArea className="h-[300px] lg:h-[400px]">
                  <div className="flex flex-wrap gap-2">
                    {collectedWords.map((word, index) => (
                      <div
                        key={`${word}-${index}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all duration-200 hover:scale-105 cursor-default"
                        style={{
                          backgroundColor: WORD_COLORS[index % WORD_COLORS.length] + '20',
                          borderColor: WORD_COLORS[index % WORD_COLORS.length] + '50',
                          borderWidth: '1px',
                          color: WORD_COLORS[index % WORD_COLORS.length],
                        }}
                      >
                        <span className="text-xs opacity-60">#{index + 1}</span>
                        {word}
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              )}

              {collectedWords.length > 0 && (
                <>
                  <Separator className="bg-slate-700/50 my-4" />
                  {/* Sentence builder */}
                  <div className="mb-4">
                    <p className="text-xs text-slate-500 mb-2 font-medium">📝 句子拼图</p>
                    <div className="bg-slate-900/50 rounded-lg p-3 border border-slate-700/30 min-h-[40px]">
                      <p className="text-sm text-slate-300 leading-relaxed">
                        {collectedWords.map((word, i) => (
                          <span key={i} style={{ color: WORD_COLORS[i % WORD_COLORS.length] }}>
                            {word}{i < collectedWords.length - 1 ? ' ' : ''}
                          </span>
                        ))}
                      </p>
                    </div>
                  </div>
                  <Separator className="bg-slate-700/50 my-4" />
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-400">收集单词数</span>
                      <span className="text-emerald-400 font-bold">{collectedWords.length}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-400">蛇身长度</span>
                      <span className="text-emerald-400 font-bold">{snake.length}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-400">当前速度</span>
                      <span className="text-amber-400 font-bold">{(1000 / speed).toFixed(1)} 格/秒</span>
                    </div>
                    {longestWord && (
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-slate-400">最长单词</span>
                        <span className="text-purple-400 font-bold">{longestWord}</span>
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* Stats section */}
              <Separator className="bg-slate-700/50 my-4" />
              <div className="space-y-2">
                <p className="text-xs text-slate-500 font-medium mb-2">📊 历史统计</p>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-400">总游戏数</span>
                  <span className="text-emerald-400 font-bold">{stats.totalGames}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-400">总收集单词</span>
                  <span className="text-emerald-400 font-bold">{stats.totalWords}</span>
                </div>
                {stats.longestWordEver && (
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-400">历史最长单词</span>
                    <span className="text-purple-400 font-bold">{stats.longestWordEver}</span>
                  </div>
                )}
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-400">🏅 成就</span>
                  <span className="text-amber-400 font-bold">{stats.achievements.length}/{ACHIEVEMENTS.length}</span>
                </div>
                {/* High scores per difficulty */}
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-400">最高分(简单)</span>
                  <span className="text-emerald-400 font-bold">{stats.highScores.easy}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-400">最高分(普通)</span>
                  <span className="text-amber-400 font-bold">{stats.highScores.medium}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-slate-400">最高分(困难)</span>
                  <span className="text-red-400 font-bold">{stats.highScores.hard}</span>
                </div>
              </div>

              {/* Achievements section */}
              <Separator className="bg-slate-700/50 my-4" />
              <div>
                <p className="text-xs text-slate-500 font-medium mb-2">🏅 成就列表</p>
                <div className="space-y-1.5">
                  {ACHIEVEMENTS.map(ach => {
                    const unlocked = stats.achievements.includes(ach.id)
                    return (
                      <div
                        key={ach.id}
                        className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-sm transition-all ${
                          unlocked
                            ? 'bg-amber-900/20 border border-amber-500/30'
                            : 'bg-slate-900/30 border border-slate-700/30 opacity-50'
                        }`}
                      >
                        <span className="text-base">{unlocked ? ach.emoji : '🔒'}</span>
                        <div className="flex-1 min-w-0">
                          <p className={`font-medium text-xs ${unlocked ? 'text-amber-300' : 'text-slate-500'}`}>{ach.name}</p>
                          <p className="text-xs text-slate-500 truncate">{ach.desc}</p>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-700/50 bg-slate-900/80 backdrop-blur-sm mt-auto">
        <div className="max-w-7xl mx-auto px-4 py-3 text-center text-sm text-slate-500">
          Word Snake — 用蛇吃单词，收集它们！ | 方向键/WASD 控制 | 空格暂停 | 连击加分 🔥 | 道具增强 ⚡
        </div>
      </footer>
    </div>
  )
}
