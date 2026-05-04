'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import { Progress } from '@/components/ui/progress'
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs'
import { useToast } from '@/hooks/use-toast'

// ========================
// WORD CATEGORIES
// ========================
const WORD_CATEGORIES: Record<string, { words: string[]; category: string; color: string }[]> = {
  easy: [
    { words: ['Cat', 'Dog', 'Bird', 'Fish'], category: '🐾 动物', color: '#f97316' },
    { words: ['Sun', 'Sky', 'Rain', 'Snow'], category: '🌤 自然', color: '#06b6d4' },
    { words: ['Red', 'Big', 'Hot', 'Ice'], category: '🎨 形容', color: '#ec4899' },
    { words: ['Run', 'Eat', 'Fly', 'Win'], category: '🏃 动作', color: '#22c55e' },
    { words: ['Box', 'Cup', 'Hat', 'Key', 'Map', 'Pen', 'Top', 'Zoo'], category: '📦 物品', color: '#eab308' },
  ],
  medium: [
    { words: ['Apple', 'Rose', 'Tree', 'Cloud'], category: '🌿 自然', color: '#22c55e' },
    { words: ['Gold', 'Silver', 'Ruby', 'Jade', 'Amber', 'Coral', 'Pearl', 'Opal', 'Ivory'], category: '💎 宝石', color: '#a855f7' },
    { words: ['Hello', 'World', 'Dream', 'Star', 'Moon', 'Fire', 'Wind', 'Ocean', 'River', 'Lake', 'Hill', 'Bird', 'Fish', 'Light', 'Green', 'Rain', 'Snow'], category: '🌍 世界', color: '#06b6d4' },
  ],
  hard: [
    { words: ['Crystal', 'Phoenix', 'Thunder', 'Whisper', 'Eclipse', 'Harmony', 'Destiny', 'Mystery', 'Galaxy', 'Voyage', 'Cascade', 'Ember', 'Zenith', 'Mirage', 'Aurora', 'Labyrinth', 'Serenity', 'Crimson', 'Ethereal', 'Luminous'], category: '✨ 奇幻', color: '#8b5cf6' },
  ],
}

// Flat word pools (for DIFFICULTY_CONFIG compatibility)
const WORD_POOL_EASY = WORD_CATEGORIES.easy.flatMap(c => c.words)
const WORD_POOL_MEDIUM = WORD_CATEGORIES.medium.flatMap(c => c.words)
const WORD_POOL_HARD = WORD_CATEGORIES.hard.flatMap(c => c.words)

// ========================
// WORD RARITY SYSTEM
// ========================
type WordRarity = 'common' | 'rare' | 'epic' | 'legendary'

const WORD_RARITY_CONFIG: Record<WordRarity, { color: string; glow: number; pointMultiplier: number; label: string; chance: number }> = {
  common:    { color: '#ffffff', glow: 10, pointMultiplier: 1,   label: '普通', chance: 0.60 },
  rare:      { color: '#3b82f6', glow: 14, pointMultiplier: 1.5, label: '稀有', chance: 0.25 },
  epic:      { color: '#a855f7', glow: 18, pointMultiplier: 2,   label: '史诗', chance: 0.12 },
  legendary: { color: '#fbbf24', glow: 22, pointMultiplier: 3,   label: '传说', chance: 0.03 },
}

function getRandomRarity(): WordRarity {
  const roll = Math.random()
  if (roll < WORD_RARITY_CONFIG.legendary.chance) return 'legendary'
  if (roll < WORD_RARITY_CONFIG.legendary.chance + WORD_RARITY_CONFIG.epic.chance) return 'epic'
  if (roll < WORD_RARITY_CONFIG.legendary.chance + WORD_RARITY_CONFIG.epic.chance + WORD_RARITY_CONFIG.rare.chance) return 'rare'
  return 'common'
}

// ========================
// WORD DEFINITIONS
// ========================
const WORD_DEFINITIONS: Record<string, string> = {
  Cat: '猫', Dog: '狗', Bird: '鸟', Fish: '鱼',
  Sun: '太阳', Sky: '天空', Rain: '雨', Snow: '雪',
  Red: '红色', Big: '大', Hot: '热', Ice: '冰',
  Run: '跑', Eat: '吃', Fly: '飞', Win: '赢',
  Box: '盒子', Cup: '杯子', Hat: '帽子', Key: '钥匙', Map: '地图', Pen: '笔', Top: '顶部', Zoo: '动物园',
  Apple: '苹果', Rose: '玫瑰', Tree: '树', Cloud: '云',
  Gold: '金', Silver: '银', Ruby: '红宝石', Jade: '玉', Amber: '琥珀', Coral: '珊瑚', Pearl: '珍珠', Opal: '蛋白石', Ivory: '象牙',
  Hello: '你好', World: '世界', Dream: '梦', Star: '星星', Moon: '月亮', Fire: '火', Wind: '风', Ocean: '海洋', River: '河流', Lake: '湖', Hill: '小山', Light: '光', Green: '绿色',
  Crystal: '水晶', Phoenix: '凤凰', Thunder: '雷电', Whisper: '低语', Eclipse: '日蚀', Harmony: '和谐', Destiny: '命运', Mystery: '神秘', Galaxy: '银河', Voyage: '航行', Cascade: '瀑布', Ember: '余烬', Zenith: '顶峰', Mirage: '海市蜃楼', Aurora: '极光', Labyrinth: '迷宫', Serenity: '宁静', Crimson: '绯红', Ethereal: '空灵', Luminous: '发光',
}

// ========================
// SNAKE SKINS
// ========================
const SNAKE_SKINS: Record<string, { name: string; headInner: string; headOuter: string; bodyR: [number, number]; bodyG: [number, number]; bodyB: [number, number]; glow: string; special?: string; unlockAch?: string }> = {
  classic: { name: '经典', headInner: '#86efac', headOuter: '#16a34a', bodyR: [74, 44], bodyG: [222, 162], bodyB: [128, 98], glow: '#4ade80' },
  ocean: { name: '海洋', headInner: '#93c5fd', headOuter: '#1d4ed8', bodyR: [59, 29], bodyG: [130, 78], bodyB: [246, 229], glow: '#60a5fa', unlockAch: 'word_collector' },
  royal: { name: '皇室', headInner: '#c4b5fd', headOuter: '#6d28d9', bodyR: [139, 109], bodyG: [92, 40], bodyB: [246, 217], glow: '#a78bfa', unlockAch: 'legend' },
  fire: { name: '烈焰', headInner: '#fca5a5', headOuter: '#dc2626', bodyR: [252, 185], bodyG: [165, 50], bodyB: [165, 50], glow: '#ef4444', unlockAch: 'combo_master' },
  rainbow: { name: '彩虹', headInner: '#fde68a', headOuter: '#f59e0b', bodyR: [248, 139], bodyG: [187, 92], bodyB: [208, 246], glow: '#f472b6', special: 'rainbow', unlockAch: 'legendary_hunter' },
  neon: { name: '霓虹', headInner: '#67e8f9', headOuter: '#06b6d4', bodyR: [34, 6], bodyG: [211, 182], bodyB: [238, 229], glow: '#22d3ee', special: 'neon', unlockAch: 'time_attack_master' },
}
type SnakeSkin = 'classic' | 'ocean' | 'royal' | 'fire' | 'rainbow' | 'neon'

// ========================
// DIFFICULTY CONFIG
// ========================
type Difficulty = 'easy' | 'medium' | 'hard' | 'timeAttack' | 'daily'
const DIFFICULTY_CONFIG: Record<Difficulty, {
  label: string; emoji: string; speed: number; minSpeed: number; speedInc: number; wordCount: number; wordPool: string[]; graceMoves: number; obstacles: number; timeLimit: number
}> = {
  easy:   { label: '简单', emoji: '🟢', speed: 280, minSpeed: 110, speedInc: 1, wordCount: 4, wordPool: WORD_POOL_EASY, graceMoves: 5, obstacles: 0, timeLimit: 0 },
  medium: { label: '普通', emoji: '🟡', speed: 220, minSpeed: 80,  speedInc: 2, wordCount: 3, wordPool: WORD_POOL_MEDIUM, graceMoves: 3, obstacles: 0, timeLimit: 0 },
  hard:   { label: '困难', emoji: '🔴', speed: 150, minSpeed: 55,  speedInc: 3, wordCount: 2, wordPool: WORD_POOL_HARD, graceMoves: 0, obstacles: 4, timeLimit: 0 },
  timeAttack: { label: '极速', emoji: '⚡', speed: 200, minSpeed: 60, speedInc: 2, wordCount: 4, wordPool: WORD_POOL_MEDIUM, graceMoves: 999, obstacles: 0, timeLimit: 60 },
  daily: { label: '每日', emoji: '📅', speed: 200, minSpeed: 70, speedInc: 2, wordCount: 3, wordPool: [...WORD_POOL_MEDIUM, ...WORD_POOL_HARD], graceMoves: 2, obstacles: 2, timeLimit: 0 },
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
type WordItem = { word: string; position: Position; id: number; spawnAge: number; category: string; categoryColor: string; rarity: WordRarity }
type CollectedWord = { word: string; category: string; categoryColor: string; rarity: WordRarity }

// Power-up types
type PowerupType = 'speed' | 'shield' | 'magnet' | 'diamond' | 'freeze'
type PowerupItem = { type: PowerupType; position: Position; id: number }
type ActivePowerup = { type: PowerupType; expiresAt: number }

// Obstacle
type Obstacle = { position: Position }

// Background stars
type BgStar = { x: number; y: number; phase: number; speed: number; size: number }

// Trail dots
type TrailDot = { x: number; y: number; age: number; maxAge: number }

// Ambient particles
type AmbientParticle = { x: number; y: number; vx: number; vy: number; life: number; maxLife: number; size: number; color: string; alpha: number }

const WORD_COLORS = [
  '#f97316', '#eab308', '#22c55e', '#06b6d4', '#8b5cf6',
  '#ec4899', '#f43f5e', '#14b8a6', '#a855f7', '#6366f1',
]

const POWERUP_COLORS: Record<PowerupType, string> = {
  speed: '#eab308',
  shield: '#06b6d4',
  magnet: '#ec4899',
  diamond: '#a855f7',
  freeze: '#38bdf8',
}

const POWERUP_LABELS: Record<PowerupType, string> = {
  speed: '🏃 减速',
  shield: '🛡️ 护盾',
  magnet: '🧲 磁铁',
  diamond: '💎 双倍',
  freeze: '❄️ 冻结',
}

const RARITY_DOT_COLORS: Record<WordRarity, string> = {
  common: '#ffffff',
  rare: '#3b82f6',
  epic: '#a855f7',
  legendary: '#fbbf24',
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
  { id: 'legendary_hunter', emoji: '🌈', name: '传说猎人', desc: '吃掉一个传说品质单词', check: (gs) => gs.wordsByRarity.legendary >= 1 },
  { id: 'time_attack_master', emoji: '⏱', name: '极速王者', desc: '极速模式得分300+', check: (gs) => gs.difficulty === 'timeAttack' && gs.score >= 300 },
  { id: 'undead', emoji: '💀', name: '不死之身', desc: '用护盾抵挡一次碰撞', check: (gs) => gs.shieldSaveCount >= 1 },
  { id: 'word_centurion', emoji: '🎯', name: '百单词', desc: '累计收集100个单词', check: (gs, stats) => stats.totalWords + gs.wordsEatenThisSession >= 100 },
  { id: 'daily_challenger', emoji: '📅', name: '每日达人', desc: '每日挑战得分200+', check: (gs) => gs.difficulty === 'daily' && gs.score >= 200 },
  { id: 'powerup_collector', emoji: '❄️', name: '道具收集家', desc: '单局收集5个道具', check: (gs) => gs.powerupsCollectedThisSession >= 5 },
  { id: 'marathon', emoji: '🏃‍♂️', name: '马拉松', desc: '蛇身长度达到25', check: (gs) => gs.snake.length >= 25 },
]

// ========================
// PERSISTED STATS
// ========================
interface GameHistoryEntry {
  difficulty: Difficulty
  score: number
  words: number
  snakeLength: number
  level: number
  date: string
}

interface PersistedStats {
  highScores: Record<Difficulty, number>
  totalGames: number
  totalWords: number
  achievements: string[]
  longestWordEver: string
  selectedSkin: SnakeSkin
  gameHistory: GameHistoryEntry[]
  bestCombo: number
}

const DEFAULT_HIGH_SCORES: Record<Difficulty, number> = { easy: 0, medium: 0, hard: 0, timeAttack: 0, daily: 0 }

function safeGetStats(): PersistedStats {
  const defaults: PersistedStats = {
    highScores: { ...DEFAULT_HIGH_SCORES },
    totalGames: 0,
    totalWords: 0,
    achievements: [],
    longestWordEver: '',
    selectedSkin: 'classic',
    gameHistory: [],
    bestCombo: 0,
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
        selectedSkin: (parsed.selectedSkin as SnakeSkin) ?? 'classic',
        gameHistory: parsed.gameHistory ?? [],
        bestCombo: parsed.bestCombo ?? 0,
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

  playLevelUp() {
    if (!this.enabled) return
    const ctx = this.getCtx(); if (!ctx) return
    const notes = [523, 659, 784, 1047]
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain); gain.connect(ctx.destination)
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.1)
      gain.gain.setValueAtTime(0.12, ctx.currentTime + i * 0.1)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.1 + 0.3)
      osc.start(ctx.currentTime + i * 0.1)
      osc.stop(ctx.currentTime + i * 0.1 + 0.3)
    })
  }
}

const soundEngine = new SoundEngine()

// ========================
// HELPER FUNCTIONS
// ========================
function getRandomWordFromCategory(difficulty: string): { word: string; category: string; categoryColor: string; rarity: WordRarity } {
  const catKey = difficulty === 'timeAttack' ? 'medium' : difficulty === 'daily' ? (Math.random() > 0.5 ? 'medium' : 'hard') : difficulty
  const categories = WORD_CATEGORIES[catKey] || WORD_CATEGORIES.medium
  const cat = categories[Math.floor(Math.random() * categories.length)]
  const word = cat.words[Math.floor(Math.random() * cat.words.length)]
  const rarity = getRandomRarity()
  return { word, category: cat.category, categoryColor: cat.color, rarity }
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

function generateAmbientParticles(difficulty: Difficulty): AmbientParticle[] {
  const particles: AmbientParticle[] = []
  let count = 15
  let color = '#a3e635' // yellow-green fireflies
  if (difficulty === 'medium') { count = 20; color = '#e2e8f0' } // white dust
  if (difficulty === 'hard') { count = 25; color = '#ef4444' } // red embers
  if (difficulty === 'timeAttack') { count = 0 } // lightning flashes handled differently

  for (let i = 0; i < count; i++) {
    const maxLife = 100 + Math.random() * 200
    particles.push({
      x: Math.random() * CANVAS_WIDTH,
      y: Math.random() * CANVAS_HEIGHT,
      vx: (Math.random() - 0.5) * 0.3,
      vy: difficulty === 'hard' ? -(0.2 + Math.random() * 0.5) : (Math.random() - 0.5) * 0.2,
      life: Math.random() * maxLife,
      maxLife,
      size: 1 + Math.random() * 2,
      color,
      alpha: 0.3 + Math.random() * 0.4,
    })
  }
  return particles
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
  collectedWords: CollectedWord[]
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
  powerups: PowerupItem[]
  activePowerups: ActivePowerup[]
  obstacles: Obstacle[]
  trail: TrailDot[]
  bgStars: BgStar[]
  powerupsCollectedThisSession: number
  baseSpeed: number
  frameCount: number
  level: number
  wordsForNextLevel: number
  deathShake: number
  timeLeft: number
  selectedSkin: SnakeSkin
  isTimeUp: boolean
  // Rarity tracking
  wordsByRarity: { common: number; rare: number; epic: number; legendary: number }
  // Shield save count
  shieldSaveCount: number
  // Ambient particles
  ambientParticles: AmbientParticle[]
  // Lightning flash timer
  lightningFlash: number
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
    level: 1,
    wordsForNextLevel: 5,
    deathShake: 0,
    timeLeft: 0,
    selectedSkin: 'classic',
    isTimeUp: false,
    wordsByRarity: { common: 0, rare: 0, epic: 0, legendary: 0 },
    shieldSaveCount: 0,
    ambientParticles: [],
    lightningFlash: 0,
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
    collectedWords: [] as CollectedWord[],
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
    powerups: [] as PowerupItem[],
    activePowerups: [] as ActivePowerup[],
    obstacles: [] as Obstacle[],
    powerupsCollectedThisSession: 0,
    stats: safeGetStats() as PersistedStats,
    level: 1,
    wordsForNextLevel: 5,
    timeLeft: 0,
    selectedSkin: 'classic' as SnakeSkin,
    isTimeUp: false,
    wordsByRarity: { common: 0, rare: 0, epic: 0, legendary: 0 },
    shieldSaveCount: 0,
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
      level: gs.level,
      wordsForNextLevel: gs.wordsForNextLevel,
      timeLeft: gs.timeLeft,
      selectedSkin: gs.selectedSkin,
      isTimeUp: gs.isTimeUp,
      wordsByRarity: { ...gs.wordsByRarity },
      shieldSaveCount: gs.shieldSaveCount,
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
    const id = ++gs.wordIdCounter
    const position = getRandomPosition(snake, existingWords, gs.powerups, gs.obstacles)
    const { word, category, categoryColor, rarity } = getRandomWordFromCategory(gs.difficulty)
    return { word, position, id, spawnAge: 0, category, categoryColor, rarity }
  }, [])

  // Spawn a powerup
  const spawnPowerup = useCallback((snake: Position[], existingWords: WordItem[]): PowerupItem | null => {
    if (Math.random() > 0.15) return null
    const gs = gameStateRef.current
    const types: PowerupType[] = ['speed', 'shield', 'magnet', 'diamond', 'freeze']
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

  // Helper: handle death
  const handleDeath = useCallback((gs: GameState) => {
    gs.isPlaying = false
    gs.isGameOver = true
    gs.deathShake = 15
    gs.highScore = Math.max(gs.highScore, gs.score)
    const stats = statsRef.current
    stats.highScores[gs.difficulty] = Math.max(stats.highScores[gs.difficulty], gs.score)
    stats.totalGames += 1
    stats.totalWords += gs.wordsEatenThisSession
    if (gs.combo > stats.bestCombo) stats.bestCombo = gs.combo
    if (gs.longestWord && gs.longestWord.length > stats.longestWordEver.length) {
      stats.longestWordEver = gs.longestWord
    }
    // Save game history (keep last 10)
    stats.gameHistory = [
      { difficulty: gs.difficulty, score: gs.score, words: gs.wordsEatenThisSession, snakeLength: gs.snake.length, level: gs.level, date: new Date().toISOString() },
      ...stats.gameHistory,
    ].slice(0, 10)
    safeSetStats(stats)
    soundEngine.playDie()
    syncToRender()
  }, [syncToRender])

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
    gs.selectedSkin = statsRef.current.selectedSkin || 'classic'

    const initialSnake = [
      { x: 11, y: 11 },
      { x: 10, y: 11 },
      { x: 9, y: 11 },
    ]
    const wordList: WordItem[] = []
    for (let i = 0; i < config.wordCount; i++) {
      wordList.push(spawnWord(initialSnake, wordList))
    }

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
    gs.level = 1
    gs.wordsForNextLevel = 5
    gs.deathShake = 0
    gs.timeLeft = config.timeLimit
    gs.isTimeUp = false
    gs.wordsByRarity = { common: 0, rare: 0, epic: 0, legendary: 0 }
    gs.shieldSaveCount = 0
    gs.ambientParticles = generateAmbientParticles(gs.difficulty)
    gs.lightningFlash = 0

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

    // Death shake
    let didShakeSave = false
    if (gs.deathShake > 0) {
      gs.deathShake -= 1
      const shakeX = (Math.random() - 0.5) * (gs.deathShake + 1) * 1.5
      const shakeY = (Math.random() - 0.5) * (gs.deathShake + 1) * 1.5
      ctx.save()
      ctx.translate(shakeX, shakeY)
      didShakeSave = true
    }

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

    // Canvas border glow when combo >= 3
    if (gs.combo >= 3 && gs.isPlaying) {
      const glowAlpha = 0.3 + 0.1 * Math.sin(gs.frameCount * 0.08)
      const gradient = ctx.createLinearGradient(0, 0, CANVAS_WIDTH, 0)
      gradient.addColorStop(0, `rgba(168, 85, 247, ${glowAlpha})`)
      gradient.addColorStop(0.5, `rgba(236, 72, 153, ${glowAlpha * 0.5})`)
      gradient.addColorStop(1, `rgba(168, 85, 247, ${glowAlpha})`)
      ctx.strokeStyle = gradient
      ctx.lineWidth = 4
      ctx.strokeRect(2, 2, CANVAS_WIDTH - 4, CANVAS_HEIGHT - 4)
      ctx.lineWidth = 1
    }

    // Ambient particles (drawn after grid, before snake)
    gs.ambientParticles.forEach(ap => {
      ap.x += ap.vx
      ap.y += ap.vy
      ap.life -= 1

      // Respawn when dead
      if (ap.life <= 0) {
        ap.x = Math.random() * CANVAS_WIDTH
        ap.y = gs.difficulty === 'hard' ? CANVAS_HEIGHT + 10 : Math.random() * CANVAS_HEIGHT
        ap.life = ap.maxLife
        ap.vx = (Math.random() - 0.5) * 0.3
        ap.vy = gs.difficulty === 'hard' ? -(0.2 + Math.random() * 0.5) : (Math.random() - 0.5) * 0.2
      }

      // Wrap around
      if (ap.x < 0) ap.x = CANVAS_WIDTH
      if (ap.x > CANVAS_WIDTH) ap.x = 0
      if (ap.y < -10) ap.y = CANVAS_HEIGHT + 10
      if (ap.y > CANVAS_HEIGHT + 10) ap.y = -10

      const lifeRatio = ap.life / ap.maxLife
      const fadeAlpha = ap.alpha * Math.sin(lifeRatio * Math.PI) // fade in and out
      // Hard mode flickering
      const flicker = gs.difficulty === 'hard' ? (0.7 + 0.3 * Math.random()) : 1
      ctx.fillStyle = ap.color + Math.round(Math.max(0, fadeAlpha * flicker) * 255).toString(16).padStart(2, '0')
      ctx.beginPath()
      ctx.arc(ap.x, ap.y, ap.size, 0, Math.PI * 2)
      ctx.fill()
    })

    // Lightning flash for Time Attack mode
    if (gs.difficulty === 'timeAttack' && gs.isPlaying) {
      if (gs.lightningFlash > 0) {
        gs.lightningFlash -= 1
        ctx.fillStyle = `rgba(255, 255, 255, ${0.3 * (gs.lightningFlash / 2)})`
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
      } else if (Math.random() < 0.003) { // ~every 5 seconds at 60fps
        gs.lightningFlash = 2
      }
    }

    // Draw obstacles (hard mode)
    gs.obstacles.forEach(obs => {
      const px = obs.position.x * CELL_SIZE
      const py = obs.position.y * CELL_SIZE

      ctx.fillStyle = '#475569'
      ctx.beginPath()
      ctx.roundRect(px + 1, py + 1, CELL_SIZE - 2, CELL_SIZE - 2, 3)
      ctx.fill()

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

      ctx.shadowColor = color
      ctx.shadowBlur = 12
      ctx.fillStyle = color + '40'

      if (pu.type === 'speed') {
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
      } else if (pu.type === 'freeze') {
        // Snowflake shape
        ctx.strokeStyle = color
        ctx.lineWidth = 2
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI / 3) * i
          ctx.beginPath()
          ctx.moveTo(px, py)
          ctx.lineTo(px + Math.cos(a) * 8, py + Math.sin(a) * 8)
          ctx.stroke()
          // Small branches
          const bx = px + Math.cos(a) * 5
          const by = py + Math.sin(a) * 5
          ctx.beginPath()
          ctx.moveTo(bx, by)
          ctx.lineTo(bx + Math.cos(a + 0.5) * 3, by + Math.sin(a + 0.5) * 3)
          ctx.stroke()
          ctx.beginPath()
          ctx.moveTo(bx, by)
          ctx.lineTo(bx + Math.cos(a - 0.5) * 3, by + Math.sin(a - 0.5) * 3)
          ctx.stroke()
        }
      }

      ctx.shadowBlur = 0
    })

    // Draw words with rarity-based visual effects
    gs.words.forEach((wordItem, index) => {
      const { position, word, spawnAge, categoryColor, rarity } = wordItem
      wordItem.spawnAge += 1
      const baseColor = categoryColor || WORD_COLORS[index % WORD_COLORS.length]
      const rarityConf = WORD_RARITY_CONFIG[rarity]
      const px = position.x * CELL_SIZE
      const py = position.y * CELL_SIZE

      // Spawn animation: scale from 0 to 1 over 10 frames
      const spawnScale = Math.min(spawnAge / 10, 1)
      // Pulse animation - epic has stronger pulse
      const pulseAmount = rarity === 'epic' ? 0.05 : rarity === 'legendary' ? 0.03 : 0.03
      const pulseScale = (1 - pulseAmount) + pulseAmount * Math.sin(gs.frameCount * 0.05 + index * 1.5)
      const totalScale = spawnScale * pulseScale

      const wordWidth = Math.max(word.length * 9 + 10, CELL_SIZE + 6)
      const xOffset = (wordWidth - CELL_SIZE) / 2
      const rx = px - xOffset
      const ry = py
      const rw = wordWidth
      const rh = CELL_SIZE
      const r = 5

      ctx.save()
      ctx.translate(px + CELL_SIZE / 2, py + CELL_SIZE / 2)
      ctx.scale(totalScale, totalScale)
      ctx.translate(-(px + CELL_SIZE / 2), -(py + CELL_SIZE / 2))

      // Rarity-based glow and border
      if (rarity === 'common') {
        // Normal rendering
        ctx.shadowColor = baseColor
        ctx.shadowBlur = 10
        ctx.fillStyle = baseColor + '30'
        ctx.strokeStyle = baseColor
      } else if (rarity === 'rare') {
        ctx.shadowColor = rarityConf.color
        ctx.shadowBlur = rarityConf.glow
        ctx.fillStyle = baseColor + '30'
        ctx.strokeStyle = rarityConf.color
      } else if (rarity === 'epic') {
        ctx.shadowColor = rarityConf.color
        ctx.shadowBlur = rarityConf.glow
        ctx.fillStyle = baseColor + '30'
        ctx.strokeStyle = rarityConf.color
      } else if (rarity === 'legendary') {
        ctx.shadowColor = rarityConf.color
        ctx.shadowBlur = rarityConf.glow
        ctx.fillStyle = baseColor + '30'
        ctx.strokeStyle = rarityConf.color
      }

      ctx.lineWidth = rarity === 'common' ? 1.5 : 2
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

      // Legendary: orbiting sparkle particles
      if (rarity === 'legendary') {
        const centerX = px + CELL_SIZE / 2
        const centerY = py + CELL_SIZE / 2
        const sparkleCount = 4
        for (let s = 0; s < sparkleCount; s++) {
          const angle = (gs.frameCount * 0.03) + (Math.PI * 2 * s) / sparkleCount
          const orbitR = 18 + 3 * Math.sin(gs.frameCount * 0.06 + s)
          const sx = centerX + Math.cos(angle) * orbitR
          const sy = centerY + Math.sin(angle) * orbitR
          ctx.fillStyle = `rgba(251, 191, 36, ${0.5 + 0.3 * Math.sin(gs.frameCount * 0.1 + s)})`
          ctx.beginPath()
          ctx.arc(sx, sy, 1.5, 0, Math.PI * 2)
          ctx.fill()
        }
      }

      // Word text - legendary has rainbow shimmer
      if (rarity === 'legendary') {
        const hue = (gs.frameCount * 3) % 360
        ctx.fillStyle = `hsl(${hue}, 100%, 85%)`
      } else {
        ctx.fillStyle = '#ffffff'
      }
      ctx.font = 'bold 11px "Geist Mono", monospace'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(word, px + CELL_SIZE / 2, py + CELL_SIZE / 2)

      // Rarity label below word (small)
      if (rarity !== 'common') {
        ctx.fillStyle = rarityConf.color + 'aa'
        ctx.font = '7px "Geist Sans", sans-serif'
        ctx.fillText(rarityConf.label, px + CELL_SIZE / 2, py + CELL_SIZE - 2)
      }

      ctx.restore()
    })

    // Draw trail
    const skin = SNAKE_SKINS[gs.selectedSkin] || SNAKE_SKINS.classic
    gs.trail = gs.trail.filter(t => t.age < t.maxAge)
    gs.trail.forEach(t => {
      t.age += 1
      const alpha = Math.max(0, 1 - t.age / t.maxAge) * 0.4
      const px = t.x * CELL_SIZE + CELL_SIZE / 2
      const py = t.y * CELL_SIZE + CELL_SIZE / 2
      const trailColor = skin.glow
      const tr = parseInt(trailColor.slice(1, 3), 16)
      const tg = parseInt(trailColor.slice(3, 5), 16)
      const tb = parseInt(trailColor.slice(5, 7), 16)
      ctx.fillStyle = `rgba(${tr}, ${tg}, ${tb}, ${alpha})`
      ctx.shadowColor = `rgba(${tr}, ${tg}, ${tb}, ${alpha * 0.5})`
      ctx.shadowBlur = 6
      ctx.beginPath()
      ctx.arc(px, py, CELL_SIZE / 3, 0, Math.PI * 2)
      ctx.fill()
      ctx.shadowBlur = 0
    })

    // Draw snake with skin
    const snake = gs.snake
    snake.forEach((segment, index) => {
      const px = segment.x * CELL_SIZE
      const py = segment.y * CELL_SIZE

      if (index === 0) {
        // Head glow
        const hasShield = gs.activePowerups.some(ap => ap.type === 'shield')
        const headColor = hasShield ? '#06b6d4' : skin.glow
        ctx.shadowColor = headColor
        ctx.shadowBlur = 12

        const gradient = ctx.createRadialGradient(
          px + CELL_SIZE / 2, py + CELL_SIZE / 2, 2,
          px + CELL_SIZE / 2, py + CELL_SIZE / 2, CELL_SIZE / 2
        )
        gradient.addColorStop(0, hasShield ? '#67e8f9' : skin.headInner)
        gradient.addColorStop(1, hasShield ? '#0891b2' : skin.headOuter)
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

        // Snake tongue animation (flicks every ~30 frames)
        const tonguePhase = gs.frameCount % 30
        if (tonguePhase < 10) {
          const tongueExtend = tonguePhase < 5 ? (tonguePhase / 5) : (1 - (tonguePhase - 5) / 5)
          const tongueLen = 7 * tongueExtend
          const forkLen = 3 * tongueExtend
          const forkAngle = Math.PI / 6 // ~30 degrees

          // Calculate tongue base position (front of head)
          let tongueBaseX = px + CELL_SIZE / 2
          let tongueBaseY = py + CELL_SIZE / 2
          let tongueDirX = 0
          let tongueDirY = 0
          if (dir === 'UP')    { tongueBaseY = py; tongueDirY = -1; }
          if (dir === 'DOWN')  { tongueBaseY = py + CELL_SIZE; tongueDirY = 1; }
          if (dir === 'LEFT')  { tongueBaseX = px; tongueDirX = -1; }
          if (dir === 'RIGHT') { tongueBaseX = px + CELL_SIZE; tongueDirX = 1; }

          const tipX = tongueBaseX + tongueDirX * tongueLen
          const tipY = tongueBaseY + tongueDirY * tongueLen

          ctx.strokeStyle = '#ef4444'
          ctx.lineWidth = 1.5
          ctx.lineCap = 'round'

          // Main tongue line
          ctx.beginPath()
          ctx.moveTo(tongueBaseX, tongueBaseY)
          ctx.lineTo(tipX, tipY)
          ctx.stroke()

          // Fork (two small lines at angle)
          if (tongueExtend > 0.5) {
            const perpX = -tongueDirY
            const perpY = tongueDirX
            ctx.beginPath()
            ctx.moveTo(tipX, tipY)
            ctx.lineTo(tipX + tongueDirX * forkLen * Math.cos(forkAngle) + perpX * forkLen * Math.sin(forkAngle),
                       tipY + tongueDirY * forkLen * Math.cos(forkAngle) + perpY * forkLen * Math.sin(forkAngle))
            ctx.stroke()
            ctx.beginPath()
            ctx.moveTo(tipX, tipY)
            ctx.lineTo(tipX + tongueDirX * forkLen * Math.cos(-forkAngle) + perpX * forkLen * Math.sin(-forkAngle),
                       tipY + tongueDirY * forkLen * Math.cos(-forkAngle) + perpY * forkLen * Math.sin(-forkAngle))
            ctx.stroke()
          }
        }
      } else {
        // Body with skin gradient
        const t = index / snake.length
        if (skin.special === 'rainbow') {
          // Rainbow skin: cycle hue based on index
          const hue = (index * 25 + gs.frameCount * 2) % 360
          ctx.fillStyle = `hsl(${hue}, 80%, 60%)`
        } else {
          const cr = Math.round(skin.bodyR[0] - t * (skin.bodyR[0] - skin.bodyR[1]))
          const cg = Math.round(skin.bodyG[0] - t * (skin.bodyG[0] - skin.bodyG[1]))
          const cb = Math.round(skin.bodyB[0] - t * (skin.bodyB[0] - skin.bodyB[1]))
          ctx.fillStyle = `rgb(${cr}, ${cg}, ${cb})`
        }
        if (skin.special === 'neon') {
          ctx.shadowColor = skin.glow
          ctx.shadowBlur = 12
        }
        ctx.beginPath()
        ctx.roundRect(px + 2, py + 2, CELL_SIZE - 4, CELL_SIZE - 4, 4)
        ctx.fill()

        // Scale pattern
        if (skin.special === 'rainbow') {
          ctx.fillStyle = `rgba(255, 255, 255, 0.2)`
        } else {
          ctx.fillStyle = `rgba(255, 255, 255, ${0.15 - t * 0.1})`
        }
        ctx.beginPath()
        ctx.arc(px + CELL_SIZE / 2, py + CELL_SIZE / 2, 3, 0, Math.PI * 2)
        ctx.fill()
        if (skin.special === 'neon') ctx.shadowBlur = 0
      }
    })

    // Draw particles
    gs.particles = gs.particles.filter(p => p.life > 0)
    gs.particles.forEach(p => {
      p.x += p.vx
      p.y += p.vy
      p.vy += 0.05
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

      // Level indicator
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)'
      ctx.beginPath()
      ctx.roundRect(124, 8, 70, 28, 6)
      ctx.fill()
      ctx.fillStyle = '#fbbf24'
      ctx.font = 'bold 12px "Geist Sans", sans-serif'
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      ctx.fillText(`🏆 Lv.${gs.level}`, 132, 22)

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

      // Speed indicator bar
      const config = DIFFICULTY_CONFIG[gs.difficulty]
      const speedRatio = Math.max(0, Math.min(1, (config.speed - gs.speed) / (config.speed - config.minSpeed)))
      const barX = 8
      const barY = 68
      const barW = 80
      const barH = 8
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)'
      ctx.beginPath()
      ctx.roundRect(barX, barY, barW, barH, 3)
      ctx.fill()
      if (speedRatio > 0) {
        const speedGrad = ctx.createLinearGradient(barX, 0, barX + barW, 0)
        speedGrad.addColorStop(0, '#22c55e')
        speedGrad.addColorStop(0.5, '#eab308')
        speedGrad.addColorStop(1, '#ef4444')
        ctx.fillStyle = speedGrad
        ctx.beginPath()
        ctx.roundRect(barX, barY, barW * speedRatio, barH, 3)
        ctx.fill()
      }
      ctx.fillStyle = 'rgba(255,255,255,0.6)'
      ctx.font = '7px "Geist Sans", sans-serif'
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      ctx.fillText('速度', barX + barW + 4, barY + barH / 2)

      // Time Attack timer on canvas
      if (gs.difficulty === 'timeAttack' && gs.timeLeft > 0) {
        const timeStr = Math.ceil(gs.timeLeft).toString()
        const timerColor = gs.timeLeft <= 10 ? '#ef4444' : gs.timeLeft <= 20 ? '#f59e0b' : '#22c55e'
        ctx.fillStyle = 'rgba(0, 0, 0, 0.6)'
        ctx.beginPath()
        ctx.roundRect(CANVAS_WIDTH / 2 - 40, 8, 80, 28, 6)
        ctx.fill()
        ctx.fillStyle = timerColor
        ctx.font = 'bold 16px "Geist Sans", sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        const timerScale = gs.timeLeft <= 10 ? 1 + 0.05 * Math.sin(gs.frameCount * 0.15) : 1
        ctx.save()
        ctx.translate(CANVAS_WIDTH / 2, 22)
        ctx.scale(timerScale, timerScale)
        ctx.fillText(`⏱ ${timeStr}s`, 0, 0)
        ctx.restore()
      }

      // Active powerups on canvas HUD
      const activeNow = gs.activePowerups.filter(ap => ap.expiresAt > now)
      if (activeNow.length > 0) {
        let hudX = 8
        const hudY = 82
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

    // Combo vignette effect (dark corners when combo >= 3)
    if (gs.combo >= 3 && gs.isPlaying) {
      const vigAlpha = gs.combo >= 5 ? 0.25 : 0.15
      const vigGrad = ctx.createRadialGradient(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, CANVAS_WIDTH * 0.3, CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, CANVAS_WIDTH * 0.7)
      vigGrad.addColorStop(0, 'rgba(0,0,0,0)')
      vigGrad.addColorStop(1, `rgba(139, 92, 246, ${vigAlpha})`)
      ctx.fillStyle = vigGrad
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
    }

    // Minimap (bottom-right corner)
    if (gs.isPlaying && !gs.isGameOver) {
      const mmSize = 110
      const mmX = CANVAS_WIDTH - mmSize - 8
      const mmY = CANVAS_HEIGHT - mmSize - 8
      const mmCellW = mmSize / GRID_COLS
      const mmCellH = mmSize / GRID_ROWS

      // Background
      ctx.fillStyle = 'rgba(15, 23, 42, 0.7)'
      ctx.beginPath()
      ctx.roundRect(mmX - 2, mmY - 2, mmSize + 4, mmSize + 4, 6)
      ctx.fill()
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.4)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.roundRect(mmX - 2, mmY - 2, mmSize + 4, mmSize + 4, 6)
      ctx.stroke()

      // Obstacles
      gs.obstacles.forEach(o => {
        ctx.fillStyle = '#64748b'
        ctx.fillRect(mmX + o.position.x * mmCellW, mmY + o.position.y * mmCellH, mmCellW, mmCellH)
      })

      // Words
      gs.words.forEach(w => {
        ctx.fillStyle = w.rarity !== 'common' ? WORD_RARITY_CONFIG[w.rarity].color : (w.categoryColor || '#f97316')
        ctx.fillRect(mmX + w.position.x * mmCellW, mmY + w.position.y * mmCellH, mmCellW + 1, mmCellH + 1)
      })

      // Powerups
      gs.powerups.forEach(p => {
        ctx.fillStyle = POWERUP_COLORS[p.type]
        ctx.fillRect(mmX + p.position.x * mmCellW - 0.5, mmY + p.position.y * mmCellH - 0.5, mmCellW + 1, mmCellH + 1)
      })

      // Snake
      gs.snake.forEach((s, i) => {
        ctx.fillStyle = i === 0 ? '#ffffff' : skin.glow + '80'
        const dotSize = i === 0 ? 2.5 : 1.5
        ctx.fillRect(mmX + s.x * mmCellW + (mmCellW - dotSize) / 2, mmY + s.y * mmCellH + (mmCellH - dotSize) / 2, dotSize, dotSize)
      })
    }

    // Daily challenge label on canvas
    if (gs.difficulty === 'daily' && (gs.isPlaying || gs.isGameOver)) {
      const dailyDate = new Date().toISOString().slice(0, 10)
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)'
      ctx.beginPath()
      ctx.roundRect(CANVAS_WIDTH / 2 - 60, CANVAS_HEIGHT - 24, 120, 18, 4)
      ctx.fill()
      ctx.fillStyle = '#38bdf8'
      ctx.font = '9px "Geist Sans", sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(`📅 Daily: ${dailyDate}`, CANVAS_WIDTH / 2, CANVAS_HEIGHT - 15)
    }

    // Restore from death shake
    if (didShakeSave) {
      ctx.restore()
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

    // Time Attack: decrement timer
    if (gs.difficulty === 'timeAttack' && gs.timeLeft > 0) {
      const prevTimeLeft = gs.timeLeft
      gs.timeLeft -= gs.speed / 1000
      const prevElapsed = 60 - prevTimeLeft
      const newElapsed = 60 - gs.timeLeft
      if (Math.floor(newElapsed / 10) > Math.floor(prevElapsed / 10)) {
        const config = DIFFICULTY_CONFIG.timeAttack
        gs.baseSpeed = Math.max(gs.baseSpeed - 10, config.minSpeed)
      }
      if (gs.timeLeft <= 0) {
        gs.timeLeft = 0
        gs.isTimeUp = true
        handleDeath(gs)
        return
      }
    }

    // Decrease combo timer
    if (gs.comboTimer > 0) {
      gs.comboTimer -= 1
      if (gs.comboTimer <= 0) gs.combo = 0
    }

    // Expire active powerups
    gs.activePowerups = gs.activePowerups.filter(ap => ap.expiresAt > now)

    // Calculate current speed
    const hasSpeedBoost = gs.activePowerups.some(ap => ap.type === 'speed')
    const hasFreeze = gs.activePowerups.some(ap => ap.type === 'freeze')
    let effectiveSpeed = hasSpeedBoost ? Math.min(gs.baseSpeed + 120, gs.baseSpeed * 1.6) : gs.baseSpeed
    if (hasFreeze) effectiveSpeed = Math.min(effectiveSpeed * 1.5, gs.baseSpeed * 1.6) // freeze slows by 50%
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
        gs.activePowerups = gs.activePowerups.filter(ap => ap.type !== 'shield')
        gs.shieldSaveCount += 1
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
        handleDeath(gs)
        return
      }
    }

    // Obstacle collision (hard mode)
    if (gs.obstacles.some(o => o.position.x === head.x && o.position.y === head.y)) {
      handleDeath(gs)
      return
    }

    // Self collision
    if (gs.snake.some(s => s.x === head.x && s.y === head.y)) {
      const hasShield = gs.activePowerups.some(ap => ap.type === 'shield')
      if (hasShield) {
        gs.activePowerups = gs.activePowerups.filter(ap => ap.type !== 'shield')
        gs.shieldSaveCount += 1
        gs.floatingTexts.push({
          text: '🛡️ 护盾抵消!',
          x: head.x * CELL_SIZE + CELL_SIZE / 2,
          y: head.y * CELL_SIZE,
          age: 0,
          color: '#06b6d4',
          size: 16,
        })
        syncToRender()
        return
      }
      handleDeath(gs)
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

      let duration = 0
      if (pu.type === 'speed') duration = 5000
      if (pu.type === 'shield') duration = 999999
      if (pu.type === 'magnet') duration = 999999
      if (pu.type === 'diamond') duration = 10000
      if (pu.type === 'freeze') duration = 5000

      gs.activePowerups = gs.activePowerups.filter(ap => ap.type !== pu.type)
      gs.activePowerups.push({ type: pu.type, expiresAt: now + duration })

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
      gs.collectedWords = [...gs.collectedWords, { word: eatenWord.word, category: eatenWord.category, categoryColor: eatenWord.categoryColor, rarity: eatenWord.rarity }]
      gs.wordsEatenThisSession += 1
      gs.wordsByRarity[eatenWord.rarity] += 1

      // Combo system
      gs.combo += 1
      gs.comboTimer = 30
      const comboMultiplier = Math.min(gs.combo, 5)

      // Base points with rarity multiplier
      const rarityMultiplier = WORD_RARITY_CONFIG[eatenWord.rarity].pointMultiplier
      const basePoints = Math.round(eatenWord.word.length * 10 * rarityMultiplier)
      let points = basePoints * comboMultiplier

      // Magnet: triple points
      const hasMagnet = gs.activePowerups.some(ap => ap.type === 'magnet')
      if (hasMagnet) {
        points *= 3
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

      // Level-up system
      gs.wordsForNextLevel -= 1
      if (gs.wordsForNextLevel <= 0) {
        gs.level += 1
        gs.wordsForNextLevel = 5
        gs.score += 50
        gs.floatingTexts.push({
          text: '🎉 LEVEL UP! Lv.' + gs.level,
          x: CANVAS_WIDTH / 2,
          y: CANVAS_HEIGHT / 2,
          age: 0,
          color: '#fbbf24',
          size: 24,
        })
        spawnParticles(CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2, '#fbbf24', 20)
        soundEngine.playLevelUp()
      }

      // Speed increase (scaled by level)
      const speedIncScaled = config.speedInc * (1 + (gs.level - 1) * 0.1)
      gs.baseSpeed = Math.max(gs.baseSpeed - speedIncScaled, config.minSpeed)

      // Visual feedback with rarity info
      const wordColor = eatenWord.categoryColor || WORD_COLORS[gs.words.indexOf(eatenWord) % WORD_COLORS.length]
      let floatText = `+${points} ${eatenWord.word}`
      if (comboMultiplier > 1) floatText += ` x${comboMultiplier}`
      if (hasMagnet) floatText += ' 🧲x3'
      if (hasDiamond) floatText += ' 💎x2'
      if (eatenWord.rarity !== 'common') {
        const rConf = WORD_RARITY_CONFIG[eatenWord.rarity]
        floatText += ` ⭐${rConf.label} x${rConf.pointMultiplier}`
      }

      const rarityColor = eatenWord.rarity !== 'common' ? WORD_RARITY_CONFIG[eatenWord.rarity].color : wordColor
      gs.floatingTexts.push({
        text: floatText,
        x: head.x * CELL_SIZE + CELL_SIZE / 2,
        y: head.y * CELL_SIZE,
        age: 0,
        color: eatenWord.rarity === 'legendary' ? '#fbbf24' : rarityColor,
        size: eatenWord.rarity === 'legendary' ? 18 : hasMagnet || hasDiamond ? 16 : comboMultiplier >= 3 ? 18 : 14,
      })

      spawnParticles(
        head.x * CELL_SIZE + CELL_SIZE / 2,
        head.y * CELL_SIZE + CELL_SIZE / 2,
        eatenWord.rarity !== 'common' ? WORD_RARITY_CONFIG[eatenWord.rarity].color : wordColor,
        8 + comboMultiplier * 4 + (eatenWord.rarity === 'legendary' ? 10 : eatenWord.rarity === 'epic' ? 6 : 0)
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
  }, [spawnWord, spawnPowerup, spawnParticles, syncToRender, checkAchievements, handleDeath])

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

  const selectSkin = (skin: SnakeSkin) => {
    const gs = gameStateRef.current
    gs.selectedSkin = skin
    const stats = statsRef.current
    stats.selectedSkin = skin
    safeSetStats(stats)
    syncToRender()
  }

  // Skin unlock check
  const isSkinUnlocked = (skin: SnakeSkin): boolean => {
    if (skin === 'classic') return true
    const stats = statsRef.current
    const skinData = SNAKE_SKINS[skin]
    if (skinData.unlockAch) return stats.achievements.includes(skinData.unlockAch)
    return false
  }

  const {
    snake, collectedWords, score, isPlaying, isGameOver, isPaused,
    highScore, speed, combo, longestWord, difficulty, wordsEatenThisSession,
    powerups, activePowerups, obstacles, powerupsCollectedThisSession, stats,
    level, wordsForNextLevel, timeLeft, selectedSkin, isTimeUp,
    wordsByRarity, shieldSaveCount
  } = renderState

  const displayHighScore = Math.max(highScore, stats.highScores[difficulty], score)
  const config = DIFFICULTY_CONFIG[difficulty]
  const now = Date.now()
  const activePowerupsNow = activePowerups.filter(ap => ap.expiresAt > now)

  // Star rating for game over
  const starCount = score >= 500 ? 3 : score >= 300 ? 2 : score >= 100 ? 1 : 0
  const isNewRecord = score > 0 && score >= stats.highScores[difficulty] && score > (stats.highScores[difficulty] - score <= 0 ? 0 : stats.highScores[difficulty] - 1)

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
              {(['easy', 'medium', 'hard', 'timeAttack', 'daily'] as Difficulty[]).map(d => (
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
            {/* Skin selector */}
            <div className="flex items-center gap-1">
              {(['classic', 'ocean', 'royal', 'fire', 'rainbow', 'neon'] as SnakeSkin[]).map(skin => {
                const unlocked = isSkinUnlocked(skin)
                const skinData = SNAKE_SKINS[skin]
                if (!unlocked) {
                  return (
                    <button
                      key={skin}
                      className="w-7 h-7 rounded-full border-2 border-slate-600 bg-slate-700 flex items-center justify-center text-[8px] cursor-not-allowed opacity-50"
                      aria-label={`皮肤: ${skinData.name} (未解锁)`}
                      title={`${skinData.name} 🔒`}
                      onClick={() => {}}
                    >
                      🔒
                    </button>
                  )
                }
                return (
                  <button
                    key={skin}
                    onClick={() => selectSkin(skin)}
                    className={`w-7 h-7 rounded-full border-2 transition-all ${
                      selectedSkin === skin ? 'border-white scale-110' : 'border-slate-600 hover:border-slate-400'
                    }`}
                    style={{ backgroundColor: skinData.glow }}
                    aria-label={`皮肤: ${skinData.name}`}
                    title={skinData.name}
                  />
                )
              })}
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
                  className="rounded-lg border-2 border-slate-600/50 max-w-full h-auto"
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
                    {/* Animated snake silhouette background */}
                    <div className="absolute inset-0 overflow-hidden rounded-lg opacity-10 pointer-events-none">
                      <svg viewBox="0 0 528 528" className="w-full h-full">
                        <path
                          d="M 80,264 C 120,180 180,140 240,200 C 300,260 340,180 400,220 C 440,248 460,300 440,340"
                          fill="none"
                          stroke="#4ade80"
                          strokeWidth="20"
                          strokeLinecap="round"
                        >
                          <animate attributeName="d"
                            values="M 80,264 C 120,180 180,140 240,200 C 300,260 340,180 400,220 C 440,248 460,300 440,340;
                                    M 80,264 C 120,340 180,380 240,320 C 300,260 340,360 400,300 C 440,272 460,220 440,200;
                                    M 80,264 C 120,180 180,140 240,200 C 300,260 340,180 400,220 C 440,248 460,300 440,340"
                            dur="4s"
                            repeatCount="indefinite"
                          />
                        </path>
                      </svg>
                    </div>
                    <div className="text-6xl mb-2 relative">🐍</div>
                    <h2 className="text-2xl font-bold text-emerald-400 relative">Word Snake</h2>
                    <p className="text-slate-300 text-sm text-center max-w-[280px] relative">
                      控制蛇吃掉单词，收集它们！<br />
                      用方向键或 WASD 控制方向
                    </p>
                    {/* Difficulty on start screen with glow */}
                    <div className="flex gap-2 mt-2 flex-wrap justify-center relative">
                      {(['easy', 'medium', 'hard', 'timeAttack', 'daily'] as Difficulty[]).map(d => (
                        <button
                          key={d}
                          onClick={() => setDifficulty(d)}
                          className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-all border ${
                            difficulty === d
                              ? 'bg-emerald-600/30 border-emerald-500 text-emerald-300 shadow-[0_0_12px_rgba(16,185,129,0.3)]'
                              : 'border-slate-600 text-slate-400 hover:border-slate-500 hover:shadow-[0_0_8px_rgba(148,163,184,0.15)]'
                          }`}
                        >
                          {DIFFICULTY_CONFIG[d].emoji} {DIFFICULTY_CONFIG[d].label}
                        </button>
                      ))}
                    </div>
                    {/* High score display */}
                    {stats.highScores[difficulty] > 0 && (
                      <p className="text-xs text-amber-400/80 relative">
                        🏆 最高分: {stats.highScores[difficulty]}
                      </p>
                    )}
                    {difficulty === 'daily' && (
                      <p className="text-xs text-sky-400/80 relative">
                        📅 每日挑战 - {new Date().toISOString().slice(0, 10)}
                      </p>
                    )}
                    <Button onClick={startGame} size="lg" className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-8 mt-2 relative shadow-[0_0_20px_rgba(16,185,129,0.3)] hover:shadow-[0_0_28px_rgba(16,185,129,0.5)]">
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
                    <div className="text-5xl">{isTimeUp ? '⏱️' : '💀'}</div>
                    <h2 className="text-2xl font-bold text-red-400">{isTimeUp ? '时间到!' : '游戏结束'}</h2>
                    {/* Star rating */}
                    <div className="text-3xl tracking-wider">
                      {[1, 2, 3].map(i => (
                        <span key={i} className={i <= starCount ? 'text-amber-400' : 'text-slate-600'}>★</span>
                      ))}
                    </div>
                    {/* New record badge */}
                    {isNewRecord && score > 0 && (
                      <div className="bg-amber-500/20 border border-amber-500/50 rounded-full px-4 py-1 text-amber-400 text-sm font-bold animate-pulse">
                        🎉 新纪录!
                      </div>
                    )}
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
                      <div className="flex items-center justify-center gap-6 mt-2">
                        <div className="text-center">
                          <p className="text-lg font-bold text-yellow-400">Lv.{level}</p>
                          <p className="text-xs text-slate-400">等级</p>
                        </div>
                      </div>
                      {/* Rarity breakdown */}
                      {(wordsByRarity.rare > 0 || wordsByRarity.epic > 0 || wordsByRarity.legendary > 0) && (
                        <div className="flex items-center justify-center gap-4 mt-2">
                          {wordsByRarity.rare > 0 && (
                            <span className="text-xs text-blue-400">💙 稀有 x{wordsByRarity.rare}</span>
                          )}
                          {wordsByRarity.epic > 0 && (
                            <span className="text-xs text-purple-400">💜 史诗 x{wordsByRarity.epic}</span>
                          )}
                          {wordsByRarity.legendary > 0 && (
                            <span className="text-xs text-amber-400">🌟 传说 x{wordsByRarity.legendary}</span>
                          )}
                        </div>
                      )}
                      {longestWord && (
                        <p className="text-xs text-slate-500 mt-2">最长单词: <span className="text-purple-400 font-medium">{longestWord}</span></p>
                      )}
                      {powerupsCollectedThisSession > 0 && (
                        <p className="text-xs text-slate-500 mt-1">收集道具: <span className="text-cyan-400 font-medium">{powerupsCollectedThisSession}</span></p>
                      )}
                      {shieldSaveCount > 0 && (
                        <p className="text-xs text-slate-500 mt-1">护盾抵消: <span className="text-cyan-400 font-medium">{shieldSaveCount}次</span></p>
                      )}
                      {collectedWords.length > 0 && (
                        <p className="text-xs text-slate-500 mt-1 max-w-[220px] mx-auto truncate">
                          {collectedWords.map(cw => cw.word).join(' ')}
                        </p>
                      )}
                    </div>
                    <div className="flex gap-2 mt-1">
                      <Button onClick={startGame} size="lg" className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-6 shadow-[0_0_16px_rgba(16,185,129,0.25)]">
                        再来一次
                      </Button>
                      <Button
                        onClick={() => {
                          const shareText = `🐍 Word Snake | ${DIFFICULTY_CONFIG[difficulty].emoji} ${DIFFICULTY_CONFIG[difficulty].label}\n⭐ Score: ${score} | 🏆 Lv.${level}\n📚 Words: ${wordsEatenThisSession} | 🔥 Best Combo: x${combo}\n💎 Rare: ${wordsByRarity.rare} | 💜 Epic: ${wordsByRarity.epic} | 🌟 Legendary: ${wordsByRarity.legendary}\nCan you beat my score? 🎮`
                          navigator.clipboard.writeText(shareText).then(() => {
                            toast({ title: '📋 已复制到剪贴板!', description: '分享你的成绩给朋友吧' })
                          }).catch(() => {})
                        }}
                        variant="outline"
                        size="lg"
                        className="border-emerald-500/50 text-emerald-400 hover:bg-emerald-500/10 px-4"
                      >
                        📋 分享
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Mobile D-pad - Cross layout */}
          <div className="lg:hidden flex flex-col items-center">
            <div className="grid grid-cols-3 grid-rows-3 gap-1 w-[168px]">
              <div />
              <button
                className="w-14 h-14 rounded-xl bg-gradient-to-b from-slate-600 to-slate-700 border border-slate-500/50 text-slate-200 text-xl font-bold flex items-center justify-center shadow-lg active:scale-95 active:from-slate-500 active:to-slate-600 transition-all select-none"
                onClick={() => handleDirectionButton('UP')}
                aria-label="上"
              >
                ↑
              </button>
              <div />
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

        {/* Tab-based Sidebar */}
        <div className="lg:w-80 w-full">
          <Card className="bg-slate-800/50 border-slate-700/50 shadow-xl sticky top-6">
            <Tabs defaultValue="collect" className="w-full">
              <CardHeader className="pb-2">
                <TabsList className="w-full grid grid-cols-4">
                  <TabsTrigger value="collect" className="text-xs">📦 收集</TabsTrigger>
                  <TabsTrigger value="stats" className="text-xs">📊 统计</TabsTrigger>
                  <TabsTrigger value="achievements" className="text-xs">🏅 成就</TabsTrigger>
                  <TabsTrigger value="history" className="text-xs">📜 记录</TabsTrigger>
                </TabsList>
              </CardHeader>

              {/* 📦 收集 Tab */}
              <TabsContent value="collect" className="mt-0">
                <CardContent className="pt-2">
                  {/* Level progress */}
                  <div className="mb-3">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-yellow-400 font-bold">🏆 Lv.{level}</span>
                      <span className="text-slate-400">{5 - wordsForNextLevel}/5 → Lv.{level + 1}</span>
                    </div>
                    <Progress value={((5 - wordsForNextLevel) / 5) * 100} className="h-2 bg-slate-700 [&>div]:bg-yellow-400" />
                  </div>

                  {/* Active powerups indicator */}
                  {activePowerupsNow.length > 0 && isPlaying && (
                    <div className="mb-3 space-y-1.5">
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
                    <div className="mb-3">
                      <div className="bg-purple-900/30 border border-purple-500/30 rounded-lg p-2 text-center">
                        <span className="text-purple-300 text-sm font-bold">🔥 连击 x{combo}</span>
                        <div className="mt-1">
                          <Progress value={(renderState.comboTimer / 30) * 100} className="h-1.5 bg-purple-900/50 [&>div]:bg-purple-400" />
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Time Attack timer */}
                  {difficulty === 'timeAttack' && isPlaying && (
                    <div className="mb-3">
                      <div className={`rounded-lg p-2 text-center border ${
                        timeLeft <= 10 ? 'bg-red-900/30 border-red-500/30' : timeLeft <= 20 ? 'bg-amber-900/30 border-amber-500/30' : 'bg-emerald-900/30 border-emerald-500/30'
                      }`}>
                        <span className={`text-lg font-bold ${timeLeft <= 10 ? 'text-red-400' : timeLeft <= 20 ? 'text-amber-400' : 'text-emerald-400'}`}>
                          ⏱ {Math.ceil(timeLeft)}s
                        </span>
                      </div>
                    </div>
                  )}

                  {/* Collected words */}
                  {collectedWords.length === 0 ? (
                    <div className="text-center py-6 text-slate-500">
                      <div className="text-4xl mb-2">🫙</div>
                      <p className="text-sm">还没有收集到单词</p>
                      <p className="text-xs mt-1">吃掉蛇路上的单词吧！</p>
                    </div>
                  ) : (
                    <ScrollArea className="h-[200px] lg:h-[260px]">
                      <div className="flex flex-wrap gap-2">
                        {collectedWords.map((cw, index) => {
                          const hasDef = WORD_DEFINITIONS[cw.word] !== undefined
                          return (
                            <div
                              key={`${cw.word}-${index}`}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all duration-200 hover:scale-105 cursor-default group relative"
                              style={{
                                backgroundColor: cw.categoryColor + '20',
                                borderColor: cw.categoryColor + '50',
                                borderWidth: '1px',
                                color: cw.categoryColor,
                              }}
                              title={hasDef ? `${cw.word} = ${WORD_DEFINITIONS[cw.word]}` : undefined}
                            >
                              {/* Rarity dot */}
                              <span
                                className="w-2 h-2 rounded-full inline-block flex-shrink-0"
                                style={{ backgroundColor: RARITY_DOT_COLORS[cw.rarity] }}
                                title={WORD_RARITY_CONFIG[cw.rarity].label}
                              />
                              <span className="text-xs opacity-60">#{index + 1}</span>
                              {cw.word}
                              {hasDef && <span className="text-xs opacity-50">📖</span>}
                              {/* Tooltip for definition */}
                              {hasDef && (
                                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 px-2 py-1 bg-slate-900 border border-slate-600 rounded text-xs text-slate-200 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10">
                                  {cw.word} = {WORD_DEFINITIONS[cw.word]}
                                </div>
                              )}
                            </div>
                          )
                        })}
                      </div>
                    </ScrollArea>
                  )}

                  {collectedWords.length > 0 && (
                    <>
                      <Separator className="bg-slate-700/50 my-3" />
                      {/* Sentence builder */}
                      <div className="mb-3">
                        <p className="text-xs text-slate-500 mb-2 font-medium">📝 句子拼图</p>
                        <div className="bg-slate-900/50 rounded-lg p-3 border border-slate-700/30 min-h-[40px]">
                          <p className="text-sm text-slate-300 leading-relaxed">
                            {collectedWords.map((cw, i) => (
                              <span key={i} style={{ color: cw.categoryColor }}>
                                {cw.word}{i < collectedWords.length - 1 ? ' ' : ''}
                              </span>
                            ))}
                          </p>
                        </div>
                      </div>
                      <Separator className="bg-slate-700/50 my-3" />
                      <div className="space-y-1.5">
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
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-slate-400">等级</span>
                          <span className="text-yellow-400 font-bold">Lv.{level}</span>
                        </div>
                      </div>
                    </>
                  )}
                </CardContent>
              </TabsContent>

              {/* 📊 统计 Tab */}
              <TabsContent value="stats" className="mt-0">
                <CardContent className="pt-2">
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
                    <Separator className="bg-slate-700/50 my-3" />
                    <p className="text-xs text-slate-500 font-medium mb-2">🏆 最高分</p>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-400">🟢 简单</span>
                      <span className="text-emerald-400 font-bold">{stats.highScores.easy}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-400">🟡 普通</span>
                      <span className="text-amber-400 font-bold">{stats.highScores.medium}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-400">🔴 困难</span>
                      <span className="text-red-400 font-bold">{stats.highScores.hard}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-400">⚡ 极速</span>
                      <span className="text-cyan-400 font-bold">{stats.highScores.timeAttack}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="text-slate-400">📅 每日</span>
                      <span className="text-sky-400 font-bold">{stats.highScores.daily}</span>
                    </div>
                    {stats.bestCombo > 0 && (
                      <div className="flex items-center justify-between text-sm">
                        <span className="text-slate-400">🔥 最高连击</span>
                        <span className="text-purple-400 font-bold">x{stats.bestCombo}</span>
                      </div>
                    )}
                    <Separator className="bg-slate-700/50 my-3" />
                    {/* Rarity stats */}
                    <p className="text-xs text-slate-500 font-medium mb-2">🌈 稀有度统计 (本局)</p>
                    <div className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: '#ffffff' }} /> 普通</span>
                      <span className="text-slate-300 font-bold">{wordsByRarity.common}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: '#3b82f6' }} /> 稀有</span>
                      <span className="text-blue-400 font-bold">{wordsByRarity.rare}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: '#a855f7' }} /> 史诗</span>
                      <span className="text-purple-400 font-bold">{wordsByRarity.epic}</span>
                    </div>
                    <div className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full inline-block" style={{ backgroundColor: '#fbbf24' }} /> 传说</span>
                      <span className="text-amber-400 font-bold">{wordsByRarity.legendary}</span>
                    </div>
                    <Separator className="bg-slate-700/50 my-3" />
                    <p className="text-xs text-slate-500 font-medium mb-2">🎮 皮肤解锁</p>
                    {(['classic', 'ocean', 'royal'] as SnakeSkin[]).map(skin => {
                      const unlocked = isSkinUnlocked(skin)
                      const skinData = SNAKE_SKINS[skin]
                      return (
                        <div key={skin} className="flex items-center justify-between text-sm">
                          <span className="flex items-center gap-2">
                            <span className="w-3 h-3 rounded-full inline-block" style={{ backgroundColor: skinData.glow }} />
                            <span className="text-slate-400">{skinData.name}</span>
                          </span>
                          <span className={unlocked ? 'text-emerald-400 font-bold' : 'text-slate-600'}>
                            {unlocked ? '✅ 已解锁' : '🔒'}
                          </span>
                        </div>
                      )
                    })}
                  </div>
                </CardContent>
              </TabsContent>

              {/* 🏅 成就 Tab */}
              <TabsContent value="achievements" className="mt-0">
                <CardContent className="pt-2">
                  <div className="flex items-center justify-between mb-3">
                    <p className="text-xs text-slate-500 font-medium">🏅 成就列表</p>
                    <Badge variant="outline" className="border-amber-500/50 text-amber-400 text-xs">
                      {stats.achievements.length}/{ACHIEVEMENTS.length}
                    </Badge>
                  </div>
                  <ScrollArea className="max-h-[400px]">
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
                            {unlocked && <span className="text-xs text-emerald-400">✓</span>}
                          </div>
                        )
                      })}
                    </div>
                  </ScrollArea>
                </CardContent>
              </TabsContent>

              {/* 📜 记录 Tab */}
              <TabsContent value="history" className="mt-0">
                <CardContent className="pt-2 pb-4">
                  <p className="text-xs text-slate-500 font-medium mb-2">📜 游戏记录 (最近10局)</p>
                  {stats.gameHistory.length === 0 ? (
                    <p className="text-xs text-slate-600 text-center py-4">暂无记录</p>
                  ) : (
                    <ScrollArea className="max-h-72">
                      <div className="space-y-1.5">
                        {stats.gameHistory.map((entry, i) => {
                          const isTop = entry.score === Math.max(...stats.gameHistory.map(e => e.score))
                          const dConf = DIFFICULTY_CONFIG[entry.difficulty]
                          const dateStr = new Date(entry.date).toLocaleDateString('zh-CN', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
                          return (
                            <div key={i} className={`flex items-center justify-between p-2 rounded-lg text-xs ${isTop ? 'bg-amber-500/10 border border-amber-500/30' : 'bg-slate-700/30'}`}>
                              <div className="flex items-center gap-2">
                                <span>{dConf.emoji}</span>
                                <span className="text-slate-300">{dConf.label}</span>
                                {isTop && <span className="text-amber-400 text-[9px]">👑</span>}
                              </div>
                              <div className="flex items-center gap-3">
                                <span className="text-amber-400 font-bold">⭐{entry.score}</span>
                                <span className="text-slate-400">{entry.words}词</span>
                                <span className="text-slate-500 text-[10px]">{dateStr}</span>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </ScrollArea>
                  )}
                  {stats.bestCombo > 0 && (
                    <p className="text-xs text-slate-500 mt-3">🔥 历史最高连击: <span className="text-purple-400 font-bold">x{stats.bestCombo}</span></p>
                  )}
                </CardContent>
              </TabsContent>
            </Tabs>
          </Card>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-700/50 bg-slate-900/80 backdrop-blur-sm mt-auto">
        <div className="max-w-7xl mx-auto px-4 py-3 text-center text-sm text-slate-500">
          Word Snake — 用蛇吃单词，收集它们！ | 方向键/WASD 控制 | 空格暂停 | 连击加分 🔥 | 道具增强 ⚡ | 升级系统 🏆 | 稀有度 🌈 | 每日挑战 📅 | 小地图 🗺️
        </div>
      </footer>
    </div>
  )
}
