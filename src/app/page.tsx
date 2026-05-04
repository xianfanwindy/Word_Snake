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

function getRandomRarity(rng?: () => number): WordRarity {
  const roll = rng ? rng() : Math.random()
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
  label: string; emoji: string; speed: number; minSpeed: number; speedInc: number; wordCount: number; wordPool: string[]; graceMoves: number; obstacles: number; movingObstacles: number; timeLimit: number
}> = {
  easy:   { label: '简单', emoji: '🟢', speed: 280, minSpeed: 110, speedInc: 1, wordCount: 4, wordPool: WORD_POOL_EASY, graceMoves: 5, obstacles: 0, movingObstacles: 0, timeLimit: 0 },
  medium: { label: '普通', emoji: '🟡', speed: 220, minSpeed: 80,  speedInc: 2, wordCount: 3, wordPool: WORD_POOL_MEDIUM, graceMoves: 3, obstacles: 0, movingObstacles: 0, timeLimit: 0 },
  hard:   { label: '困难', emoji: '🔴', speed: 150, minSpeed: 55,  speedInc: 3, wordCount: 2, wordPool: WORD_POOL_HARD, graceMoves: 0, obstacles: 4, movingObstacles: 2, timeLimit: 0 },
  timeAttack: { label: '极速', emoji: '⚡', speed: 200, minSpeed: 60, speedInc: 2, wordCount: 4, wordPool: WORD_POOL_MEDIUM, graceMoves: 999, obstacles: 0, movingObstacles: 0, timeLimit: 60 },
  daily: { label: '每日', emoji: '📅', speed: 200, minSpeed: 70, speedInc: 2, wordCount: 3, wordPool: [...WORD_POOL_MEDIUM, ...WORD_POOL_HARD], graceMoves: 2, obstacles: 2, movingObstacles: 1, timeLimit: 0 },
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
type WordItem = { word: string; position: Position; id: number; spawnAge: number; category: string; categoryColor: string; rarity: WordRarity; isWordOfTheDay: boolean }
type CollectedWord = { word: string; category: string; categoryColor: string; rarity: WordRarity; isWordOfTheDay: boolean }

// Power-up types
type PowerupType = 'speed' | 'shield' | 'magnet' | 'diamond' | 'freeze' | 'ghost' | 'shrink'
type PowerupItem = { type: PowerupType; position: Position; id: number }
type ActivePowerup = { type: PowerupType; expiresAt: number }

// Obstacle
type Obstacle = { position: Position; moving?: boolean; dx?: number; dy?: number; originX?: number; originY?: number; movePhase?: number }

// Background stars
type BgStar = { x: number; y: number; phase: number; speed: number; size: number; layer: number }

// Trail dots
type TrailDot = { x: number; y: number; age: number; maxAge: number }

// Ambient particles
type AmbientParticle = { x: number; y: number; vx: number; vy: number; life: number; maxLife: number; size: number; color: string; alpha: number }

// Confetti piece for game over celebration
type ConfettiPiece = { x: number; y: number; vx: number; vy: number; rotation: number; rotationSpeed: number; width: number; height: number; color: string; life: number }

// Word direction arrow
type WordArrow = { x: number; y: number; targetX: number; targetY: number; color: string; age: number; maxAge: number }

// Death scatter segments
type DeathSegment = { x: number; y: number; vx: number; vy: number; rotation: number; alpha: number }

// Weather particles
type WeatherParticle = { x: number; y: number; vx: number; vy: number; size: number; alpha: number; type: 'rain' | 'snow' }

// ========================
// GAME SETTINGS
// ========================
interface GameSettings {
  gridLines: boolean
  trailEffect: boolean
  particleDensity: 'low' | 'medium' | 'high'
  volume: 'low' | 'medium' | 'high'
}

const DEFAULT_SETTINGS: GameSettings = {
  gridLines: true,
  trailEffect: true,
  particleDensity: 'medium',
  volume: 'medium',
}

const PARTICLE_DENSITY_MULT: Record<string, number> = { low: 0.5, medium: 1, high: 1.5 }
const VOLUME_MULT: Record<string, number> = { low: 0.5, medium: 1, high: 1.5 }

// Difficulty background tints
const DIFFICULTY_TINT: Record<Difficulty, string> = {
  easy: 'rgba(34, 197, 94, 0.05)',
  medium: 'rgba(245, 158, 11, 0.05)',
  hard: 'rgba(239, 68, 68, 0.05)',
  timeAttack: 'rgba(6, 182, 212, 0.05)',
  daily: 'rgba(59, 130, 246, 0.05)',
}

function safeGetSettings(): GameSettings {
  try {
    const raw = localStorage.getItem('word-snake-settings')
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<GameSettings>
      return { ...DEFAULT_SETTINGS, ...parsed }
    }
  } catch { /* ignore */ }
  return { ...DEFAULT_SETTINGS }
}

function safeSetSettings(settings: GameSettings) {
  try {
    localStorage.setItem('word-snake-settings', JSON.stringify(settings))
  } catch { /* ignore */ }
}

// ========================
// SEEDED RNG (mulberry32)
// ========================
function mulberry32(a: number): () => number {
  return function() {
    let t = a += 0x6D2B79F5
    t = Math.imul(t ^ t >>> 15, t | 1)
    t ^= t + Math.imul(t ^ t >>> 7, t | 61)
    return ((t ^ t >>> 14) >>> 0) / 4294967296
  }
}

function getDailySeed(): number {
  const dateStr = new Date().toISOString().slice(0, 10).split('-').join('')
  return parseInt(dateStr, 10)
}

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
  ghost: '#e2e8f0',
  shrink: '#f97316',
}

const POWERUP_LABELS: Record<PowerupType, string> = {
  speed: '🏃 减速',
  shield: '🛡️ 护盾',
  magnet: '🧲 磁铁',
  diamond: '💎 双倍',
  freeze: '❄️ 冻结',
  ghost: '👻 穿墙',
  shrink: '✂️ 缩短',
}

const RARITY_DOT_COLORS: Record<WordRarity, string> = {
  common: '#ffffff',
  rare: '#3b82f6',
  epic: '#a855f7',
  legendary: '#fbbf24',
}

// Power-up rarity/weighting system
type PowerupRarity = 'common' | 'uncommon' | 'rare' | 'legendary'
const POWERUP_RARITY: Record<PowerupType, { tier: PowerupRarity; color: string; weight: number }> = {
  speed:   { tier: 'common',    color: '#22c55e', weight: 40 },
  magnet:  { tier: 'common',    color: '#22c55e', weight: 40 },
  shield:  { tier: 'uncommon',  color: '#3b82f6', weight: 30 },
  diamond: { tier: 'uncommon',  color: '#3b82f6', weight: 30 },
  freeze:  { tier: 'rare',      color: '#a855f7', weight: 20 },
  shrink:  { tier: 'rare',      color: '#a855f7', weight: 20 },
  ghost:   { tier: 'legendary', color: '#fbbf24', weight: 10 },
}

const POWERUP_DURATIONS: Record<PowerupType, number> = {
  speed: 5000,
  shield: 999999,
  magnet: 999999,
  diamond: 10000,
  freeze: 5000,
  ghost: 8000,
  shrink: 0,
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
  progress?: (gs: GameState, stats: PersistedStats) => number
}

const ACHIEVEMENTS: AchievementDef[] = [
  { id: 'first_word', emoji: '🐣', name: '初出茅庐', desc: '吃掉第一个单词', check: (gs) => gs.wordsEatenThisSession >= 1, progress: (gs) => Math.min(1, gs.wordsEatenThisSession / 1) },
  { id: 'combo_master', emoji: '🔥', name: '连击大师', desc: '连击达到 x5', check: (gs) => gs.combo >= 5, progress: (gs) => Math.min(1, gs.combo / 5) },
  { id: 'word_collector', emoji: '📚', name: '词汇达人', desc: '单局收集10个单词', check: (gs) => gs.wordsEatenThisSession >= 10, progress: (gs) => Math.min(1, gs.wordsEatenThisSession / 10) },
  { id: 'lightning_snake', emoji: '🏃', name: '闪电蛇', desc: '达到最高速度', check: (gs) => gs.speed <= DIFFICULTY_CONFIG[gs.difficulty].minSpeed, progress: (gs) => { const config = DIFFICULTY_CONFIG[gs.difficulty]; return Math.min(1, (config.speed - gs.speed) / (config.speed - config.minSpeed)) } },
  { id: 'diamond_rush', emoji: '💎', name: '大钻石', desc: '单局收集3个道具', check: (gs) => gs.powerupsCollectedThisSession >= 3, progress: (gs) => Math.min(1, gs.powerupsCollectedThisSession / 3) },
  { id: 'long_snake', emoji: '🎯', name: '长蛇之王', desc: '蛇身长度达到15', check: (gs) => gs.snake.length >= 15, progress: (gs) => Math.min(1, gs.snake.length / 15) },
  { id: 'legend', emoji: '🏆', name: '传奇玩家', desc: '得分500+', check: (gs) => gs.score >= 500, progress: (gs) => Math.min(1, gs.score / 500) },
  { id: 'ultimate_collector', emoji: '🌟', name: '终极收集者', desc: '单局收集25个单词', check: (gs) => gs.wordsEatenThisSession >= 25, progress: (gs) => Math.min(1, gs.wordsEatenThisSession / 25) },
  { id: 'legendary_hunter', emoji: '🌈', name: '传说猎人', desc: '吃掉一个传说品质单词', check: (gs) => gs.wordsByRarity.legendary >= 1, progress: (gs) => Math.min(1, gs.wordsByRarity.legendary / 1) },
  { id: 'time_attack_master', emoji: '⏱', name: '极速王者', desc: '极速模式得分300+', check: (gs) => gs.difficulty === 'timeAttack' && gs.score >= 300, progress: (gs) => gs.difficulty === 'timeAttack' ? Math.min(1, gs.score / 300) : 0 },
  { id: 'undead', emoji: '💀', name: '不死之身', desc: '用护盾抵挡一次碰撞', check: (gs) => gs.shieldSaveCount >= 1, progress: (gs) => Math.min(1, gs.shieldSaveCount / 1) },
  { id: 'word_centurion', emoji: '🎯', name: '百单词', desc: '累计收集100个单词', check: (gs, stats) => stats.totalWords + gs.wordsEatenThisSession >= 100, progress: (gs, stats) => Math.min(1, (stats.totalWords + gs.wordsEatenThisSession) / 100) },
  { id: 'daily_challenger', emoji: '📅', name: '每日达人', desc: '每日挑战得分200+', check: (gs) => gs.difficulty === 'daily' && gs.score >= 200, progress: (gs) => gs.difficulty === 'daily' ? Math.min(1, gs.score / 200) : 0 },
  { id: 'powerup_collector', emoji: '❄️', name: '道具收集家', desc: '单局收集5个道具', check: (gs) => gs.powerupsCollectedThisSession >= 5, progress: (gs) => Math.min(1, gs.powerupsCollectedThisSession / 5) },
  { id: 'marathon', emoji: '🏃‍♂️', name: '马拉松', desc: '蛇身长度达到25', check: (gs) => gs.snake.length >= 25, progress: (gs) => Math.min(1, gs.snake.length / 25) },
  { id: 'ghost_walker', emoji: '👻', name: '幽灵行者', desc: '使用穿墙道具通过墙壁', check: (gs) => gs.ghostWallPassCount >= 1, progress: (gs) => Math.min(1, gs.ghostWallPassCount / 1) },
  { id: 'slim_snake', emoji: '✂️', name: '精简蛇身', desc: '使用缩短道具', check: (gs) => gs.shrinkUsedCount >= 1, progress: (gs) => Math.min(1, gs.shrinkUsedCount / 1) },
  { id: 'combo_king', emoji: '👑', name: '连击之王', desc: '连击达到 x8', check: (gs) => gs.combo >= 8, progress: (gs) => Math.min(1, gs.combo / 8) },
  { id: 'rare_collector', emoji: '💎', name: '稀有收藏家', desc: '单局吃掉5个稀有以上单词', check: (gs) => gs.wordsByRarity.rare + gs.wordsByRarity.epic + gs.wordsByRarity.legendary >= 5, progress: (gs) => Math.min(1, (gs.wordsByRarity.rare + gs.wordsByRarity.epic + gs.wordsByRarity.legendary) / 5) },
  { id: 'dodge_master', emoji: '🤸', name: '闪避大师', desc: '在困难模式下存活60步以上', check: (gs) => gs.difficulty === 'hard' && gs.moveCount >= 60, progress: (gs) => gs.difficulty === 'hard' ? Math.min(1, gs.moveCount / 60) : 0 },
  { id: 'obstacle_dodger', emoji: '🧱', name: '障碍克星', desc: '在有障碍的模式下得分200+', check: (gs) => gs.obstacles.length > 0 && gs.score >= 200, progress: (gs) => gs.obstacles.length > 0 ? Math.min(1, gs.score / 200) : 0 },
  { id: 'speed_demon', emoji: '🏎️', name: '极速恶魔', desc: '单局收集3个加速道具', check: (gs) => gs.speedPowerupCount >= 3, progress: (gs) => Math.min(1, gs.speedPowerupCount / 3) },
  { id: 'word_wizard', emoji: '🧙', name: '词汇巫师', desc: '单局吃掉3种不同类别单词', check: (gs) => gs.eatenCategories.length >= 3, progress: (gs) => Math.min(1, gs.eatenCategories.length / 3) },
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
  totalScore: number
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
    totalScore: 0,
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
        totalScore: parsed.totalScore ?? 0,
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
  private volumeMultiplier = 1

  private getCtx(): AudioContext | null {
    if (!this.ctx) {
      try { this.ctx = new AudioContext() } catch { return null }
    }
    return this.ctx
  }

  setVolume(v: number) { this.volumeMultiplier = v }
  toggle() { this.enabled = !this.enabled; return this.enabled }
  isOn() { return this.enabled }

  private vg(base: number): number { return Math.min(base * this.volumeMultiplier, 1) }

  playEat() {
    if (!this.enabled) return
    const ctx = this.getCtx(); if (!ctx) return
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain); gain.connect(ctx.destination)
    osc.type = 'sine'
    osc.frequency.setValueAtTime(523, ctx.currentTime)
    osc.frequency.exponentialRampToValueAtTime(1047, ctx.currentTime + 0.1)
    gain.gain.setValueAtTime(this.vg(0.15), ctx.currentTime)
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
      gain.gain.setValueAtTime(this.vg(0.12), ctx.currentTime + i * 0.08)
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
    gain.gain.setValueAtTime(this.vg(0.12), ctx.currentTime)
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
    gain.gain.setValueAtTime(this.vg(0.1), ctx.currentTime)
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
    gain.gain.setValueAtTime(this.vg(0.15), ctx.currentTime)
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
      gain.gain.setValueAtTime(this.vg(0.1), ctx.currentTime + i * 0.06)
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
      gain.gain.setValueAtTime(this.vg(0.12), ctx.currentTime + i * 0.1)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.1 + 0.3)
      osc.start(ctx.currentTime + i * 0.1)
      osc.stop(ctx.currentTime + i * 0.1 + 0.3)
    })
  }

  playGhost() {
    if (!this.enabled) return
    const ctx = this.getCtx(); if (!ctx) return
    // Eerie wobbly sound: two detuned sine oscillators sweeping down
    const osc1 = ctx.createOscillator()
    const osc2 = ctx.createOscillator()
    const gain1 = ctx.createGain()
    const gain2 = ctx.createGain()
    osc1.connect(gain1); gain1.connect(ctx.destination)
    osc2.connect(gain2); gain2.connect(ctx.destination)
    osc1.type = 'sine'
    osc2.type = 'sine'
    osc1.frequency.setValueAtTime(800, ctx.currentTime)
    osc1.frequency.exponentialRampToValueAtTime(200, ctx.currentTime + 0.5)
    osc2.frequency.setValueAtTime(810, ctx.currentTime)
    osc2.frequency.exponentialRampToValueAtTime(210, ctx.currentTime + 0.5)
    gain1.gain.setValueAtTime(this.vg(0.08), ctx.currentTime)
    gain1.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5)
    gain2.gain.setValueAtTime(this.vg(0.08), ctx.currentTime)
    gain2.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5)
    osc1.start(ctx.currentTime)
    osc1.stop(ctx.currentTime + 0.5)
    osc2.start(ctx.currentTime)
    osc2.stop(ctx.currentTime + 0.5)
  }

  playShrink() {
    if (!this.enabled) return
    const ctx = this.getCtx(); if (!ctx) return
    // Quick descending snip: square wave 1200Hz then 800Hz
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.connect(gain); gain.connect(ctx.destination)
    osc.type = 'square'
    osc.frequency.setValueAtTime(1200, ctx.currentTime)
    osc.frequency.setValueAtTime(800, ctx.currentTime + 0.05)
    gain.gain.setValueAtTime(this.vg(0.1), ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.1)
    osc.start(ctx.currentTime)
    osc.stop(ctx.currentTime + 0.1)
  }

  playAchievement() {
    if (!this.enabled) return
    const ctx = this.getCtx(); if (!ctx) return
    // Two quick ascending notes: E5 then G5
    const notes = [659, 784]
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.connect(gain); gain.connect(ctx.destination)
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.15)
      gain.gain.setValueAtTime(this.vg(0.12), ctx.currentTime + i * 0.15)
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.15 + 0.2)
      osc.start(ctx.currentTime + i * 0.15)
      osc.stop(ctx.currentTime + i * 0.15 + 0.2)
    })
  }
}

const soundEngine = new SoundEngine()

// ========================
// HELPER FUNCTIONS
// ========================
function getPlayerRank(totalScore: number): { emoji: string; name: string; color: string; minScore: number } {
  if (totalScore >= 20000) return { emoji: '👑', name: '大师', color: '#fbbf24', minScore: 20000 }
  if (totalScore >= 8000) return { emoji: '💎', name: '钻石', color: '#06b6d4', minScore: 8000 }
  if (totalScore >= 3000) return { emoji: '🥇', name: '黄金', color: '#eab308', minScore: 3000 }
  if (totalScore >= 1000) return { emoji: '🥈', name: '白银', color: '#94a3b8', minScore: 1000 }
  return { emoji: '🥉', name: '青铜', color: '#d97706', minScore: 0 }
}

function getRandomWordFromCategory(difficulty: string, rng?: () => number): { word: string; category: string; categoryColor: string; rarity: WordRarity } {
  const rand = rng ?? Math.random
  const catKey = difficulty === 'timeAttack' ? 'medium' : difficulty === 'daily' ? (rand() > 0.5 ? 'medium' : 'hard') : difficulty
  const categories = WORD_CATEGORIES[catKey] || WORD_CATEGORIES.medium
  const cat = categories[Math.floor(rand() * categories.length)]
  const word = cat.words[Math.floor(rand() * cat.words.length)]
  const rarity = getRandomRarity(rng)
  return { word, category: cat.category, categoryColor: cat.color, rarity }
}

function getRandomPosition(
  snake: Position[],
  existingWords: WordItem[],
  powerups: PowerupItem[] = [],
  obstacles: Obstacle[] = [],
  rng?: () => number
): Position {
  const rand = rng ?? Math.random
  let pos: Position
  let attempts = 0
  do {
    pos = {
      x: Math.floor(rand() * GRID_COLS),
      y: Math.floor(rand() * GRID_ROWS),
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
  // Layer 1: 10 small dim stars
  for (let i = 0; i < 10; i++) {
    stars.push({
      x: Math.random() * CANVAS_WIDTH,
      y: Math.random() * CANVAS_HEIGHT,
      phase: Math.random() * Math.PI * 2,
      speed: 0.01 + Math.random() * 0.015,
      size: 0.5 + Math.random() * 0.5,
      layer: 1,
    })
  }
  // Layer 2: 15 medium stars
  for (let i = 0; i < 15; i++) {
    stars.push({
      x: Math.random() * CANVAS_WIDTH,
      y: Math.random() * CANVAS_HEIGHT,
      phase: Math.random() * Math.PI * 2,
      speed: 0.012 + Math.random() * 0.018,
      size: 1 + Math.random() * 0.5,
      layer: 2,
    })
  }
  // Layer 3: 10 bright stars
  for (let i = 0; i < 10; i++) {
    stars.push({
      x: Math.random() * CANVAS_WIDTH,
      y: Math.random() * CANVAS_HEIGHT,
      phase: Math.random() * Math.PI * 2,
      speed: 0.015 + Math.random() * 0.02,
      size: 1 + Math.random() * 1,
      layer: 3,
    })
  }
  return stars
}

function generateAmbientParticles(difficulty: Difficulty, densityMult: number = 1): AmbientParticle[] {
  const particles: AmbientParticle[] = []
  let count = Math.round(15 * densityMult)
  let color = '#a3e635'
  if (difficulty === 'medium') { count = Math.round(20 * densityMult); color = '#e2e8f0' }
  if (difficulty === 'hard') { count = Math.round(25 * densityMult); color = '#ef4444' }
  if (difficulty === 'timeAttack') { count = 0 }
  if (difficulty === 'daily') { count = Math.round(18 * densityMult); color = '#93c5fd' }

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

function generateObstacles(count: number, snake: Position[], words: WordItem[], movingCount: number = 0): Obstacle[] {
  const obs: Obstacle[] = []
  for (let i = 0; i < count; i++) {
    let pos: Position
    let attempts = 0
    do {
      pos = {
        x: Math.floor(Math.random() * (GRID_COLS - 4)) + 2,
        y: Math.floor(Math.random() * (GRID_ROWS - 4)) + 2,
      }
      attempts++
    } while (
      attempts < 1000 &&
      (snake.some(s => s.x === pos.x && s.y === pos.y) ||
        words.some(w => w.position.x === pos.x && w.position.y === pos.y) ||
        obs.some(o => o.position.x === pos.x && o.position.y === pos.y) ||
        (Math.abs(pos.x - 11) <= 3 && Math.abs(pos.y - 11) <= 3))
    )
    // Moving obstacles move horizontally or vertically in a small range
    const isMoving = i < movingCount
    const horizontal = Math.random() > 0.5
    obs.push({
      position: { ...pos },
      moving: isMoving,
      dx: isMoving ? (horizontal ? 1 : 0) : 0,
      dy: isMoving ? (horizontal ? 0 : 1) : 0,
      originX: pos.x,
      originY: pos.y,
      movePhase: Math.random() * Math.PI * 2,
    })
  }
  return obs
}

function spawnConfetti(count: number): ConfettiPiece[] {
  const colors = ['#ef4444', '#eab308', '#22c55e', '#06b6d4', '#ec4899', '#f97316']
  const pieces: ConfettiPiece[] = []
  for (let i = 0; i < count; i++) {
    pieces.push({
      x: CANVAS_WIDTH / 2 + (Math.random() - 0.5) * 200,
      y: -20,
      vx: (Math.random() - 0.5) * 4,
      vy: 1 + Math.random() * 3,
      rotation: Math.random() * Math.PI * 2,
      rotationSpeed: (Math.random() - 0.5) * 0.2,
      width: 4 + Math.random() * 4,
      height: 6 + Math.random() * 6,
      color: colors[Math.floor(Math.random() * colors.length)],
      life: 120,
    })
  }
  return pieces
}

function generateWeatherParticles(difficulty: Difficulty): WeatherParticle[] {
  const particles: WeatherParticle[] = []
  if (difficulty === 'timeAttack') return particles
  if (difficulty === 'easy' || difficulty === 'daily') {
    // Gentle snow
    const count = 25
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * CANVAS_WIDTH,
        y: Math.random() * CANVAS_HEIGHT,
        vx: (Math.random() - 0.5) * 0.3,
        vy: 0.3 + Math.random() * 0.5,
        size: 2 + Math.random() * 2,
        alpha: 0.3 + Math.random() * 0.4,
        type: 'snow',
      })
    }
  } else if (difficulty === 'medium') {
    // Light rain
    const count = 30
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * CANVAS_WIDTH,
        y: Math.random() * CANVAS_HEIGHT,
        vx: (Math.random() - 0.5) * 0.5,
        vy: 2 + Math.random() * 2,
        size: 1 + Math.random() * 1,
        alpha: 0.2 + Math.random() * 0.3,
        type: 'rain',
      })
    }
  } else if (difficulty === 'hard') {
    // Heavy rain with wind
    const count = 40
    for (let i = 0; i < count; i++) {
      particles.push({
        x: Math.random() * CANVAS_WIDTH,
        y: Math.random() * CANVAS_HEIGHT,
        vx: 0.5 + Math.random() * 1,
        vy: 3 + Math.random() * 2,
        size: 1 + Math.random() * 2,
        alpha: 0.15 + Math.random() * 0.25,
        type: 'rain',
      })
    }
  }
  return particles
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
  wordsByRarity: { common: number; rare: number; epic: number; legendary: number }
  shieldSaveCount: number
  ambientParticles: AmbientParticle[]
  lightningFlash: number
  // New fields
  confetti: ConfettiPiece[]
  powerupAnnouncement: { text: string; color: string; age: number; maxAge: number } | null
  dailyRng: (() => number) | null
  wordArrows: WordArrow[]
  settings: GameSettings
  gameOverScoreAnim: number
  targetSpeed: number
  speedTransitionFrames: number
  // Ghost power-up wall pass counter
  ghostWallPassCount: number
  // Shrink power-up use counter
  shrinkUsedCount: number
  // Combo emoji reactions
  comboEmoji: { emoji: string; x: number; y: number; age: number; maxAge: number } | null
  // Screen pulse on achievement
  screenPulse: number
  // Category chain bonus
  lastEatenCategory: string
  categoryChainCount: number
  // Game start time for survival tracking
  gameStartTime: number
  // Power-up spawn cooldown: words eaten since last powerup spawn
  wordsSinceLastPowerup: number
  // Achievement banner on canvas
  achievementBanner: { emoji: string; name: string; desc: string; age: number; maxAge: number } | null
  // Death scatter segments
  deathSegments: DeathSegment[]
  // Power-up combo stacking
  powerupComboCount: number
  powerupComboTimer: number
  // Word of the Day
  wordOfTheDay: string | null
  wordOfTheDayPosition: Position | null
  // Speed powerup count for achievement
  speedPowerupCount: number
  // Eaten word categories for achievement
  eatenCategories: string[]
  // Weather particles
  weatherParticles: WeatherParticle[]
}

// ========================
// MAIN COMPONENT
// ========================
export default function SnakeWordGame() {
  const { toast } = useToast()

  const [settingsOpen, setSettingsOpen] = useState(false)
  const [showHelp, setShowHelp] = useState(false)
  const [currentSettings, setCurrentSettings] = useState<GameSettings>(safeGetSettings())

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
    confetti: [],
    powerupAnnouncement: null,
    dailyRng: null,
    wordArrows: [],
    settings: safeGetSettings(),
    gameOverScoreAnim: 0,
    targetSpeed: 200,
    speedTransitionFrames: 0,
    ghostWallPassCount: 0,
    shrinkUsedCount: 0,
    comboEmoji: null,
    screenPulse: 0,
    lastEatenCategory: '',
    categoryChainCount: 0,
    gameStartTime: Date.now(),
    wordsSinceLastPowerup: 0,
    achievementBanner: null,
    deathSegments: [],
    powerupComboCount: 0,
    powerupComboTimer: 0,
    wordOfTheDay: null,
    wordOfTheDayPosition: null,
    speedPowerupCount: 0,
    eatenCategories: [],
    weatherParticles: [],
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
    categoryChainCount: 0,
  })

  // Apply volume setting to sound engine
  useEffect(() => {
    soundEngine.setVolume(VOLUME_MULT[currentSettings.volume])
  }, [currentSettings.volume])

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
      categoryChainCount: gs.categoryChainCount,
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
          gs.screenPulse = 20
          gs.achievementBanner = { emoji: ach.emoji, name: ach.name, desc: ach.desc, age: 0, maxAge: 120 }
          soundEngine.playAchievement()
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
    const rng = gs.difficulty === 'daily' ? (gs.dailyRng ?? undefined) : undefined
    const id = ++gs.wordIdCounter
    const position = getRandomPosition(snake, existingWords, gs.powerups, gs.obstacles, rng)
    const { word, category, categoryColor, rarity } = getRandomWordFromCategory(gs.difficulty, rng)
    // Add word arrow for direction indicator
    const headX = snake[0]?.x ?? 11
    const headY = snake[0]?.y ?? 11
    const dist = Math.abs(position.x - headX) + Math.abs(position.y - headY)
    if (dist > 8) {
      gs.wordArrows.push({
        x: position.x, y: position.y,
        targetX: position.x, targetY: position.y,
        color: categoryColor,
        age: 0, maxAge: 60,
      })
    }
    return { word, position, id, spawnAge: 0, category, categoryColor, rarity, isWordOfTheDay: word === gs.wordOfTheDay }
  }, [])

  // Spawn a powerup (weighted by rarity, dynamic spawn rate)
  const spawnPowerup = useCallback((snake: Position[], existingWords: WordItem[]): PowerupItem | null => {
    const gs = gameStateRef.current
    // Dynamic spawn rate: 15% base + 3% per word without powerup, capped at 50%
    const spawnChance = Math.min(0.5, 0.15 + gs.wordsSinceLastPowerup * 0.03)
    if (Math.random() > spawnChance) return null
    // Weighted selection based on POWERUP_RARITY
    const types: PowerupType[] = ['speed', 'shield', 'magnet', 'diamond', 'freeze', 'ghost', 'shrink']
    const totalWeight = types.reduce((sum, t) => sum + POWERUP_RARITY[t].weight, 0)
    let roll = Math.random() * totalWeight
    let type: PowerupType = types[0]
    for (const t of types) {
      roll -= POWERUP_RARITY[t].weight
      if (roll <= 0) { type = t; break }
    }
    const id = ++gs.wordIdCounter
    const position = getRandomPosition(snake, existingWords, gs.powerups, gs.obstacles)
    // Set powerup announcement
    gs.powerupAnnouncement = {
      text: `✨ ${POWERUP_LABELS[type]} 出现了!`,
      color: POWERUP_COLORS[type],
      age: 0,
      maxAge: 90,
    }
    return { type, position, id }
  }, [])

  // Spawn particles
  const spawnParticles = useCallback((x: number, y: number, color: string, count: number) => {
    const gs = gameStateRef.current
    const densityMult = PARTICLE_DENSITY_MULT[gs.settings.particleDensity]
    const adjustedCount = Math.round(count * densityMult)
    for (let i = 0; i < adjustedCount; i++) {
      const angle = (Math.PI * 2 * i) / adjustedCount + Math.random() * 0.5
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
    // Populate death scatter segments from snake body
    const skin = SNAKE_SKINS[gs.selectedSkin] || SNAKE_SKINS.classic
    gs.deathSegments = gs.snake.map((seg, i) => {
      const t = i / Math.max(gs.snake.length - 1, 1)
      const cr = Math.round(skin.bodyR[0] - t * (skin.bodyR[0] - skin.bodyR[1]))
      const cg = Math.round(skin.bodyG[0] - t * (skin.bodyG[0] - skin.bodyG[1]))
      const cb = Math.round(skin.bodyB[0] - t * (skin.bodyB[0] - skin.bodyB[1]))
      return {
        x: seg.x * CELL_SIZE + CELL_SIZE / 2,
        y: seg.y * CELL_SIZE + CELL_SIZE / 2,
        vx: (Math.random() - 0.5) * 6,
        vy: (Math.random() - 0.5) * 6,
        rotation: Math.random() * Math.PI * 2,
        alpha: 1,
        _color: `rgb(${cr}, ${cg}, ${cb})`,
      } as DeathSegment & { _color: string }
    })
    const stats = statsRef.current
    stats.highScores[gs.difficulty] = Math.max(stats.highScores[gs.difficulty], gs.score)
    stats.totalGames += 1
    stats.totalWords += gs.wordsEatenThisSession
    stats.totalScore += gs.score
    if (gs.combo > stats.bestCombo) stats.bestCombo = gs.combo
    if (gs.longestWord && gs.longestWord.length > stats.longestWordEver.length) {
      stats.longestWordEver = gs.longestWord
    }
    stats.gameHistory = [
      { difficulty: gs.difficulty, score: gs.score, words: gs.wordsEatenThisSession, snakeLength: gs.snake.length, level: gs.level, date: new Date().toISOString() },
      ...stats.gameHistory,
    ].slice(0, 10)
    safeSetStats(stats)
    // Confetti on high score
    if (gs.score >= 300) {
      gs.confetti = spawnConfetti(50)
    }
    // Reset score animation
    gs.gameOverScoreAnim = 0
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

    // Initialize daily RNG
    if (gs.difficulty === 'daily') {
      gs.dailyRng = mulberry32(getDailySeed())
    } else {
      gs.dailyRng = null
    }

    // Apply current settings
    gs.settings = currentSettings

    const initialSnake = [
      { x: 11, y: 11 },
      { x: 10, y: 11 },
      { x: 9, y: 11 },
    ]
    const wordList: WordItem[] = []
    for (let i = 0; i < config.wordCount; i++) {
      wordList.push(spawnWord(initialSnake, wordList))
    }

    const obs = generateObstacles(config.obstacles, initialSnake, wordList, config.movingObstacles)

    gs.snake = initialSnake
    gs.words = wordList
    gs.collectedWords = []
    gs.direction = 'RIGHT'
    gs.nextDirection = 'RIGHT'
    gs.score = 0
    gs.speed = config.speed
    gs.baseSpeed = config.speed
    gs.targetSpeed = config.speed
    gs.speedTransitionFrames = 0
    gs.ghostWallPassCount = 0
    gs.shrinkUsedCount = 0
    gs.comboEmoji = null
    gs.screenPulse = 0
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
    const densityMult = PARTICLE_DENSITY_MULT[gs.settings.particleDensity]
    gs.ambientParticles = generateAmbientParticles(gs.difficulty, densityMult)
    gs.lightningFlash = 0
    gs.confetti = []
    gs.powerupAnnouncement = null
    gs.wordArrows = []
    gs.gameOverScoreAnim = 0
    gs.lastEatenCategory = ''
    gs.categoryChainCount = 0
    gs.gameStartTime = Date.now()
    gs.wordsSinceLastPowerup = 0
    gs.achievementBanner = null
    gs.deathSegments = []
    gs.powerupComboCount = 0
    gs.powerupComboTimer = 0
    // Word of the Day
    const dailyRngForWotd = gs.difficulty === 'daily' ? mulberry32(getDailySeed()) : null
    if (gs.difficulty === 'hard' || gs.difficulty === 'daily') {
      gs.wordOfTheDay = dailyRngForWotd ? WORD_POOL_HARD[Math.floor(dailyRngForWotd() * WORD_POOL_HARD.length)] : WORD_POOL_HARD[Math.floor(Math.random() * WORD_POOL_HARD.length)]
    } else {
      gs.wordOfTheDay = WORD_POOL_MEDIUM[Math.floor(Math.random() * WORD_POOL_MEDIUM.length)]
    }
    gs.wordOfTheDayPosition = null
    gs.speedPowerupCount = 0
    gs.eatenCategories = []
    gs.weatherParticles = generateWeatherParticles(gs.difficulty)

    achievementsShownRef.current = new Set()
  }, [spawnWord, currentSettings])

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
    const settings = gs.settings

    // Clear
    ctx.fillStyle = '#0f172a'
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

    // Difficulty background tint
    const tint = DIFFICULTY_TINT[gs.difficulty]
    if (tint) {
      ctx.fillStyle = tint
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
    }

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

    // Background stars with parallax
    const headPosForStars = gs.snake[0]
    gs.bgStars.forEach(star => {
      star.phase += star.speed
      const layerAlpha = star.layer === 1 ? 0.05 + 0.1 * Math.sin(star.phase) : star.layer === 2 ? 0.1 + 0.15 * Math.sin(star.phase) : 0.15 + 0.15 * Math.sin(star.phase)
      const parallaxFactor = star.layer === 1 ? 0.02 : star.layer === 2 ? 0.04 : 0.06
      const drawX = star.x + (headPosForStars.x - GRID_COLS / 2) * parallaxFactor * CELL_SIZE
      const drawY = star.y + (headPosForStars.y - GRID_ROWS / 2) * parallaxFactor * CELL_SIZE
      ctx.fillStyle = `rgba(200, 210, 240, ${layerAlpha})`
      ctx.beginPath()
      ctx.arc(drawX, drawY, star.size, 0, Math.PI * 2)
      ctx.fill()
    })

    // Grid (respect settings)
    if (settings.gridLines) {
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

    // Weather particles (after background tint, before grid and game elements)
    gs.weatherParticles.forEach(wp => {
      wp.x += wp.vx
      wp.y += wp.vy
      // Wrap around
      if (wp.y > CANVAS_HEIGHT) { wp.y = -5; wp.x = Math.random() * CANVAS_WIDTH }
      if (wp.x > CANVAS_WIDTH) wp.x = 0
      if (wp.x < 0) wp.x = CANVAS_WIDTH

      if (wp.type === 'snow') {
        ctx.fillStyle = `rgba(255, 255, 255, ${wp.alpha})`
        ctx.beginPath()
        ctx.arc(wp.x, wp.y, wp.size / 2, 0, Math.PI * 2)
        ctx.fill()
      } else {
        // Rain: short diagonal lines
        const len = 4 + wp.size * 2
        ctx.strokeStyle = wp.size > 1.5 ? `rgba(100, 116, 139, ${wp.alpha})` : `rgba(147, 197, 253, ${wp.alpha})`
        ctx.lineWidth = wp.size > 1.5 ? 1.5 : 1
        ctx.beginPath()
        ctx.moveTo(wp.x, wp.y)
        ctx.lineTo(wp.x + wp.vx * 2, wp.y + len)
        ctx.stroke()
        ctx.lineWidth = 1
      }
    })

    // Ambient particles (respect density settings)
    gs.ambientParticles.forEach(ap => {
      ap.x += ap.vx
      ap.y += ap.vy
      ap.life -= 1

      if (ap.life <= 0) {
        ap.x = Math.random() * CANVAS_WIDTH
        ap.y = gs.difficulty === 'hard' ? CANVAS_HEIGHT + 10 : Math.random() * CANVAS_HEIGHT
        ap.life = ap.maxLife
        ap.vx = (Math.random() - 0.5) * 0.3
        ap.vy = gs.difficulty === 'hard' ? -(0.2 + Math.random() * 0.5) : (Math.random() - 0.5) * 0.2
      }

      if (ap.x < 0) ap.x = CANVAS_WIDTH
      if (ap.x > CANVAS_WIDTH) ap.x = 0
      if (ap.y < -10) ap.y = CANVAS_HEIGHT + 10
      if (ap.y > CANVAS_HEIGHT + 10) ap.y = -10

      const lifeRatio = ap.life / ap.maxLife
      const fadeAlpha = ap.alpha * Math.sin(lifeRatio * Math.PI)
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
      } else if (Math.random() < 0.003) {
        gs.lightningFlash = 2
      }
    }

    // Draw obstacles (update moving obstacles position)
    gs.obstacles.forEach(obs => {
      // Update moving obstacles
      if (obs.moving && obs.originX !== undefined && obs.originY !== undefined) {
        obs.movePhase = (obs.movePhase || 0) + 0.03
        const range = 3
        const offset = Math.round(Math.sin(obs.movePhase) * range)
        const newX = obs.originX + (obs.dx || 0) * offset
        const newY = obs.originY + (obs.dy || 0) * offset
        // Only update if new position is within bounds
        if (newX >= 0 && newX < GRID_COLS && newY >= 0 && newY < GRID_ROWS) {
          obs.position.x = newX
          obs.position.y = newY
        }
      }

      const px = obs.position.x * CELL_SIZE
      const py = obs.position.y * CELL_SIZE

      // Moving obstacles have a pulsing red-orange color
      if (obs.moving) {
        const pulse = 0.8 + 0.2 * Math.sin(gs.frameCount * 0.08)
        ctx.fillStyle = `rgba(239, 68, 68, ${pulse})`
        ctx.shadowColor = '#ef4444'
        ctx.shadowBlur = 6
      } else {
        ctx.fillStyle = '#475569'
      }
      ctx.beginPath()
      ctx.roundRect(px + 1, py + 1, CELL_SIZE - 2, CELL_SIZE - 2, 3)
      ctx.fill()
      if (obs.moving) ctx.shadowBlur = 0

      if (obs.moving) {
        // Moving obstacles have arrow indicators showing direction
        ctx.strokeStyle = 'rgba(255, 200, 200, 0.8)'
      } else {
        ctx.strokeStyle = 'rgba(71, 85, 105, 0.8)'
      }
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.moveTo(px + 4, py + 4)
      ctx.lineTo(px + CELL_SIZE - 4, py + CELL_SIZE - 4)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(px + CELL_SIZE - 4, py + 4)
      ctx.lineTo(px + 4, py + CELL_SIZE - 4)
      ctx.stroke()

      if (obs.moving) {
        ctx.strokeStyle = '#fca5a5'
        // Draw direction arrow for moving obstacles
        const cx = px + CELL_SIZE / 2
        const cy = py + CELL_SIZE / 2
        const arrowLen = 3
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.moveTo(cx - (obs.dx || 0) * arrowLen, cy - (obs.dy || 0) * arrowLen)
        ctx.lineTo(cx + (obs.dx || 0) * arrowLen, cy + (obs.dy || 0) * arrowLen)
        ctx.stroke()
      } else {
        ctx.strokeStyle = '#64748b'
      }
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
        ctx.strokeStyle = color
        ctx.lineWidth = 2
        for (let i = 0; i < 6; i++) {
          const a = (Math.PI / 3) * i
          ctx.beginPath()
          ctx.moveTo(px, py)
          ctx.lineTo(px + Math.cos(a) * 8, py + Math.sin(a) * 8)
          ctx.stroke()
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
      } else if (pu.type === 'ghost') {
        // Ghost shape: wavy blob
        ctx.fillStyle = color + '60'
        ctx.beginPath()
        ctx.ellipse(px, py - 2, 8, 10, 0, 0, Math.PI * 2)
        ctx.fill()
        ctx.strokeStyle = color
        ctx.lineWidth = 1.5
        ctx.stroke()
        // Eyes
        ctx.fillStyle = '#0f172a'
        ctx.beginPath()
        ctx.arc(px - 3, py - 4, 2, 0, Math.PI * 2)
        ctx.fill()
        ctx.beginPath()
        ctx.arc(px + 3, py - 4, 2, 0, Math.PI * 2)
        ctx.fill()
        // Wavy bottom
        ctx.strokeStyle = color
        ctx.lineWidth = 1.5
        ctx.beginPath()
        for (let i = 0; i <= 4; i++) {
          const wx = px - 8 + i * 4
          const wy = py + 6 + (i % 2 === 0 ? 0 : 3)
          if (i === 0) ctx.moveTo(wx, wy)
          else ctx.lineTo(wx, wy)
        }
        ctx.stroke()
      } else if (pu.type === 'shrink') {
        // Scissors shape
        ctx.strokeStyle = color
        ctx.lineWidth = 2
        // Two crossing blades
        ctx.beginPath()
        ctx.moveTo(px - 6, py - 7)
        ctx.lineTo(px + 4, py + 3)
        ctx.stroke()
        ctx.beginPath()
        ctx.moveTo(px + 6, py - 7)
        ctx.lineTo(px - 4, py + 3)
        ctx.stroke()
        // Handles
        ctx.beginPath()
        ctx.arc(px - 5, py + 5, 3, 0, Math.PI * 2)
        ctx.stroke()
        ctx.beginPath()
        ctx.arc(px + 5, py + 5, 3, 0, Math.PI * 2)
        ctx.stroke()
      }

      ctx.shadowBlur = 0

      // Draw rarity dot in corner
      const rarityDotColor = POWERUP_RARITY[pu.type].color
      ctx.fillStyle = rarityDotColor
      ctx.beginPath()
      ctx.arc(px + 8, py - 8, 3, 0, Math.PI * 2)
      ctx.fill()
    })

    // Draw words with rarity-based visual effects + proximity glow
    const headPos = gs.snake[0]
    gs.words.forEach((wordItem, index) => {
      const { position, word, spawnAge, categoryColor, rarity } = wordItem
      wordItem.spawnAge += 1
      const baseColor = categoryColor || WORD_COLORS[index % WORD_COLORS.length]
      const rarityConf = WORD_RARITY_CONFIG[rarity]
      const px = position.x * CELL_SIZE
      const py = position.y * CELL_SIZE

      // Proximity glow: if snake head is within 3 cells, glow brighter
      const dist = Math.abs(position.x - headPos.x) + Math.abs(position.y - headPos.y)
      const proximityGlow = dist <= 3 ? 1.4 : 1

      const spawnScale = Math.min(spawnAge / 10, 1)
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

      if (rarity === 'common') {
        ctx.shadowColor = baseColor
        ctx.shadowBlur = 10 * proximityGlow
        ctx.fillStyle = baseColor + '30'
        ctx.strokeStyle = baseColor
      } else if (rarity === 'rare') {
        ctx.shadowColor = rarityConf.color
        ctx.shadowBlur = rarityConf.glow * proximityGlow
        ctx.fillStyle = baseColor + '30'
        ctx.strokeStyle = rarityConf.color
      } else if (rarity === 'epic') {
        ctx.shadowColor = rarityConf.color
        ctx.shadowBlur = rarityConf.glow * proximityGlow
        ctx.fillStyle = baseColor + '30'
        ctx.strokeStyle = rarityConf.color
      } else if (rarity === 'legendary') {
        ctx.shadowColor = rarityConf.color
        ctx.shadowBlur = rarityConf.glow * proximityGlow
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

      // Word of the Day: golden sparkles and glow
      if (wordItem.isWordOfTheDay) {
        const centerX = px + CELL_SIZE / 2
        const centerY = py + CELL_SIZE / 2
        // Golden glow
        ctx.shadowColor = '#fbbf24'
        ctx.shadowBlur = 25
        ctx.strokeStyle = '#fbbf24'
        ctx.lineWidth = 2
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
        ctx.stroke()
        ctx.shadowBlur = 0
        // 8 orbiting sparkle particles
        const sparkleCount = 8
        for (let s = 0; s < sparkleCount; s++) {
          const angle = (gs.frameCount * 0.04) + (Math.PI * 2 * s) / sparkleCount
          const orbitR = 20 + 4 * Math.sin(gs.frameCount * 0.07 + s)
          const sx = centerX + Math.cos(angle) * orbitR
          const sy = centerY + Math.sin(angle) * orbitR
          ctx.fillStyle = `rgba(251, 191, 36, ${0.6 + 0.3 * Math.sin(gs.frameCount * 0.12 + s)})`
          ctx.beginPath()
          ctx.arc(sx, sy, 2, 0, Math.PI * 2)
          ctx.fill()
        }
        // "今日" label
        ctx.fillStyle = '#fbbf24'
        ctx.font = '7px "Geist Sans", sans-serif'
        ctx.textAlign = 'center'
        ctx.fillText('🌟 今日', centerX, ry - 4)
      }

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

      if (rarity !== 'common') {
        ctx.fillStyle = rarityConf.color + 'aa'
        ctx.font = '7px "Geist Sans", sans-serif'
        ctx.fillText(rarityConf.label, px + CELL_SIZE / 2, py + CELL_SIZE - 2)
      }

      ctx.restore()
    })

    // Snake head to nearest word direction guide line
    if (gs.isPlaying && !gs.isGameOver && gs.words.length > 0) {
      const headPos = gs.snake[0]
      let nearestWord: WordItem | null = null
      let nearestDist = Infinity
      gs.words.forEach(w => {
        const d = Math.abs(w.position.x - headPos.x) + Math.abs(w.position.y - headPos.y)
        if (d < nearestDist) {
          nearestDist = d
          nearestWord = w
        }
      })
      if (nearestWord && nearestDist > 5) {
        const fromX = headPos.x * CELL_SIZE + CELL_SIZE / 2
        const fromY = headPos.y * CELL_SIZE + CELL_SIZE / 2
        const toX = nearestWord.position.x * CELL_SIZE + CELL_SIZE / 2
        const toY = nearestWord.position.y * CELL_SIZE + CELL_SIZE / 2
        ctx.setLineDash([4, 8])
        ctx.strokeStyle = nearestWord.categoryColor + '26' // 15% opacity
        ctx.lineWidth = 1
        ctx.beginPath()
        ctx.moveTo(fromX, fromY)
        ctx.lineTo(toX, toY)
        ctx.stroke()
        ctx.setLineDash([])
        ctx.lineWidth = 1
      }
    }

    // Draw trail (respect settings)
    if (settings.trailEffect) {
      const skin = SNAKE_SKINS[gs.selectedSkin] || SNAKE_SKINS.classic
      gs.trail = gs.trail.filter(t => t.age < t.maxAge)
      gs.trail.forEach(t => {
        t.age += 1
        const alpha = Math.max(0, 1 - t.age / t.maxAge) * 0.4
        const tpx = t.x * CELL_SIZE + CELL_SIZE / 2
        const tpy = t.y * CELL_SIZE + CELL_SIZE / 2
        const trailColor = skin.glow
        const tr = parseInt(trailColor.slice(1, 3), 16)
        const tg = parseInt(trailColor.slice(3, 5), 16)
        const tb = parseInt(trailColor.slice(5, 7), 16)
        ctx.fillStyle = `rgba(${tr}, ${tg}, ${tb}, ${alpha})`
        ctx.shadowColor = `rgba(${tr}, ${tg}, ${tb}, ${alpha * 0.5})`
        ctx.shadowBlur = 6
        ctx.beginPath()
        ctx.arc(tpx, tpy, CELL_SIZE / 3, 0, Math.PI * 2)
        ctx.fill()
        ctx.shadowBlur = 0
      })
    }

    // Draw snake with skin
    const skin = SNAKE_SKINS[gs.selectedSkin] || SNAKE_SKINS.classic
    const snake = gs.snake
    const hasGhostActive = gs.activePowerups.some(ap => ap.type === 'ghost' && ap.expiresAt > Date.now())
    if (hasGhostActive) {
      ctx.globalAlpha = 0.6
    }
    // Draw connecting lines between adjacent body segments BEFORE drawing segments
    for (let i = 0; i < snake.length - 1; i++) {
      const seg1 = snake[i]
      const seg2 = snake[i + 1]
      const cx1 = seg1.x * CELL_SIZE + CELL_SIZE / 2
      const cy1 = seg1.y * CELL_SIZE + CELL_SIZE / 2
      const cx2 = seg2.x * CELL_SIZE + CELL_SIZE / 2
      const cy2 = seg2.y * CELL_SIZE + CELL_SIZE / 2
      const t = i / Math.max(snake.length - 1, 1)
      let lineColor: string
      if (skin.special === 'rainbow') {
        const hue = (i * 25 + gs.frameCount * 2) % 360
        lineColor = `hsla(${hue}, 80%, 60%, 0.5)`
      } else {
        const cr = Math.round(skin.bodyR[0] - t * (skin.bodyR[0] - skin.bodyR[1]))
        const cg = Math.round(skin.bodyG[0] - t * (skin.bodyG[0] - skin.bodyG[1]))
        const cb = Math.round(skin.bodyB[0] - t * (skin.bodyB[0] - skin.bodyB[1]))
        lineColor = `rgba(${cr}, ${cg}, ${cb}, 0.5)`
      }
      ctx.strokeStyle = lineColor
      ctx.lineWidth = CELL_SIZE - 8
      ctx.lineCap = 'round'
      ctx.beginPath()
      ctx.moveTo(cx1, cy1)
      ctx.lineTo(cx2, cy2)
      ctx.stroke()
    }
    ctx.lineCap = 'butt'
    ctx.lineWidth = 1
    snake.forEach((segment, index) => {
      const px = segment.x * CELL_SIZE
      const py = segment.y * CELL_SIZE

      if (index === 0) {
        // Head glow
        const hasShield = gs.activePowerups.some(ap => ap.type === 'shield')
        const hasGhost = gs.activePowerups.some(ap => ap.type === 'ghost' && ap.expiresAt > Date.now())
        let headColor = skin.glow
        if (hasShield) headColor = '#06b6d4'
        else if (hasGhost) headColor = '#e2e8f0'
        ctx.shadowColor = headColor
        ctx.shadowBlur = hasGhost ? 18 : 12

        const gradient = ctx.createRadialGradient(
          px + CELL_SIZE / 2, py + CELL_SIZE / 2, 2,
          px + CELL_SIZE / 2, py + CELL_SIZE / 2, CELL_SIZE / 2
        )
        gradient.addColorStop(0, hasShield ? '#67e8f9' : hasGhost ? '#f1f5f9' : skin.headInner)
        gradient.addColorStop(1, hasShield ? '#0891b2' : hasGhost ? '#94a3b8' : skin.headOuter)
        ctx.fillStyle = gradient
        ctx.beginPath()
        ctx.roundRect(px + 1, py + 1, CELL_SIZE - 2, CELL_SIZE - 2, 6)
        ctx.fill()
        ctx.shadowBlur = 0

        // Eyes with direction awareness and blink
        const dir = gs.direction
        const blinkCycle = gs.frameCount % 120
        const isBlinking = blinkCycle >= 115 && blinkCycle < 120 // 5 frames of blink every ~120

        let eye1x = px + CELL_SIZE / 2
        let eye1y = py + CELL_SIZE / 2
        let eye2x = px + CELL_SIZE / 2
        let eye2y = py + CELL_SIZE / 2
        if (dir === 'UP')    { eye1x -= 4; eye2x += 4; eye1y -= 4; eye2y -= 4; }
        if (dir === 'DOWN')  { eye1x -= 4; eye2x += 4; eye1y += 4; eye2y += 4; }
        if (dir === 'LEFT')  { eye1x -= 4; eye2x -= 4; eye1y -= 4; eye2y += 4; }
        if (dir === 'RIGHT') { eye1x += 4; eye2x += 4; eye1y -= 4; eye2y += 4; }

        if (isBlinking) {
          // Blink: draw thin horizontal lines instead of circles
          ctx.strokeStyle = '#ffffff'
          ctx.lineWidth = 1.5
          ctx.beginPath()
          ctx.moveTo(eye1x - 2.5, eye1y)
          ctx.lineTo(eye1x + 2.5, eye1y)
          ctx.stroke()
          ctx.beginPath()
          ctx.moveTo(eye2x - 2.5, eye2y)
          ctx.lineTo(eye2x + 2.5, eye2y)
          ctx.stroke()
        } else {
          // White sclera
          ctx.fillStyle = '#ffffff'
          ctx.beginPath()
          ctx.arc(eye1x, eye1y, 3, 0, Math.PI * 2)
          ctx.fill()
          ctx.beginPath()
          ctx.arc(eye2x, eye2y, 3, 0, Math.PI * 2)
          ctx.fill()

          // Pupils - direction-aware offset
          ctx.fillStyle = '#0f172a'
          const pox = dir === 'RIGHT' ? 1 : dir === 'LEFT' ? -1 : 0
          const poy = dir === 'DOWN' ? 1 : dir === 'UP' ? -1 : 0
          ctx.beginPath()
          ctx.arc(eye1x + pox, eye1y + poy, 1.5, 0, Math.PI * 2)
          ctx.fill()
          ctx.beginPath()
          ctx.arc(eye2x + pox, eye2y + poy, 1.5, 0, Math.PI * 2)
          ctx.fill()
        }

        // Snake tongue animation (flicks every ~30 frames)
        const tonguePhase = gs.frameCount % 30
        if (tonguePhase < 10) {
          const tongueExtend = tonguePhase < 5 ? (tonguePhase / 5) : (1 - (tonguePhase - 5) / 5)
          const tongueLen = 7 * tongueExtend
          const forkLen = 3 * tongueExtend
          const forkAngle = Math.PI / 6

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

          ctx.beginPath()
          ctx.moveTo(tongueBaseX, tongueBaseY)
          ctx.lineTo(tipX, tipY)
          ctx.stroke()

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

        if (skin.special === 'rainbow') {
          ctx.fillStyle = `rgba(255, 255, 255, 0.2)`
        } else {
          ctx.fillStyle = `rgba(255, 255, 255, ${0.15 - t * 0.1})`
        }
        ctx.beginPath()
        ctx.arc(px + CELL_SIZE / 2, py + CELL_SIZE / 2, 3, 0, Math.PI * 2)
        ctx.fill()

        // Snake body scale/pattern detail per skin
        const segCx = px + CELL_SIZE / 2
        const segCy = py + CELL_SIZE / 2
        if (skin === SNAKE_SKINS.classic || gs.selectedSkin === 'classic') {
          // Classic: diamond/scale pattern - two small curved lines forming V
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)'
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.moveTo(segCx - 3, segCy + 2)
          ctx.lineTo(segCx, segCy - 2)
          ctx.lineTo(segCx + 3, segCy + 2)
          ctx.stroke()
        } else if (skin === SNAKE_SKINS.ocean || gs.selectedSkin === 'ocean') {
          // Ocean: wave-like pattern - two small curved lines
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.15)'
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.moveTo(segCx - 5, segCy + 1)
          ctx.quadraticCurveTo(segCx - 2, segCy - 2, segCx, segCy + 1)
          ctx.stroke()
          ctx.beginPath()
          ctx.moveTo(segCx, segCy + 1)
          ctx.quadraticCurveTo(segCx + 3, segCy - 2, segCx + 5, segCy + 1)
          ctx.stroke()
        } else if (skin === SNAKE_SKINS.royal || gs.selectedSkin === 'royal') {
          // Royal: crown-like small triangular pattern
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.18)'
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.moveTo(segCx - 4, segCy + 2)
          ctx.lineTo(segCx - 2, segCy - 3)
          ctx.lineTo(segCx, segCy)
          ctx.lineTo(segCx + 2, segCy - 3)
          ctx.lineTo(segCx + 4, segCy + 2)
          ctx.stroke()
        } else if (skin === SNAKE_SKINS.fire || gs.selectedSkin === 'fire') {
          // Fire: flicker effect - randomize segment color slightly each frame
          // (already drawn above; add inner flicker detail)
          const flicker = Math.random()
          if (flicker > 0.7) {
            ctx.fillStyle = 'rgba(255, 200, 50, 0.2)'
            ctx.beginPath()
            ctx.arc(segCx, segCy - 2, 2, 0, Math.PI * 2)
            ctx.fill()
          }
        } else if (skin.special === 'rainbow') {
          // Rainbow: small white sparkle dot on 1-2 random segments per frame
          if (Math.random() < 0.1) {
            ctx.fillStyle = 'rgba(255, 255, 255, 0.8)'
            ctx.beginPath()
            ctx.arc(segCx + (Math.random() - 0.5) * 6, segCy + (Math.random() - 0.5) * 6, 1.5, 0, Math.PI * 2)
            ctx.fill()
          }
        } else if (skin.special === 'neon') {
          // Neon: subtle inner glow ring inside each body segment
          ctx.strokeStyle = skin.glow + '40'
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.arc(segCx, segCy, CELL_SIZE / 2 - 4, 0, Math.PI * 2)
          ctx.stroke()
        }

        if (skin.special === 'neon') ctx.shadowBlur = 0
      }
    })
    if (hasGhostActive) {
      ctx.globalAlpha = 1
    }

    // Obstacle collision prediction warning (red pulsing ring near moving obstacles)
    if (gs.isPlaying && !gs.isGameOver) {
      const headPos = gs.snake[0]
      const nearMovingObs = gs.obstacles.some(o => {
        if (!o.moving) return false
        const dist = Math.abs(o.position.x - headPos.x) + Math.abs(o.position.y - headPos.y)
        return dist <= 2
      })
      if (nearMovingObs) {
        const warningAlpha = Math.sin(gs.frameCount * 0.2) * 0.3 + 0.5
        ctx.strokeStyle = `rgba(239, 68, 68, ${warningAlpha})`
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.arc(
          headPos.x * CELL_SIZE + CELL_SIZE / 2,
          headPos.y * CELL_SIZE + CELL_SIZE / 2,
          CELL_SIZE / 2 + 4,
          0, Math.PI * 2
        )
        ctx.stroke()
        ctx.lineWidth = 1
      }
    }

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

    // Draw combo emoji reaction
    if (gs.comboEmoji) {
      const ce = gs.comboEmoji
      ce.age += 1
      if (ce.age >= ce.maxAge) {
        gs.comboEmoji = null
      } else {
        const progress = ce.age / ce.maxAge
        const alpha = progress < 0.3 ? progress / 0.3 : 1 - (progress - 0.3) / 0.7
        const scale = 1 + progress * 0.8
        const yOffset = progress * 20
        ctx.save()
        ctx.translate(ce.x, ce.y - yOffset)
        ctx.scale(scale, scale)
        ctx.globalAlpha = Math.max(0, alpha)
        ctx.font = '20px sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText(ce.emoji, 0, 0)
        ctx.globalAlpha = 1
        ctx.restore()
      }
    }

    // Screen pulse effect (on achievement unlock)
    if (gs.screenPulse > 0) {
      gs.screenPulse -= 1
      const pulseAlpha = gs.screenPulse / 20 * 0.15
      ctx.fillStyle = `rgba(16, 185, 129, ${pulseAlpha})`
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)
    }

    // Draw word direction arrows
    gs.wordArrows = gs.wordArrows.filter(a => a.age < a.maxAge)
    gs.wordArrows.forEach(arrow => {
      arrow.age += 1
      const alpha = Math.max(0, 1 - arrow.age / arrow.maxAge)
      // Calculate arrow position at canvas edge pointing toward the word
      const wordPx = arrow.targetX * CELL_SIZE + CELL_SIZE / 2
      const wordPy = arrow.targetY * CELL_SIZE + CELL_SIZE / 2
      const cx = CANVAS_WIDTH / 2
      const cy = CANVAS_HEIGHT / 2
      let dx = wordPx - cx
      let dy = wordPy - cy
      const len = Math.sqrt(dx * dx + dy * dy)
      if (len > 0) { dx /= len; dy /= len }

      // Place at nearest edge
      let edgeX = cx + dx * (CANVAS_WIDTH / 2 - 20)
      let edgeY = cy + dy * (CANVAS_HEIGHT / 2 - 20)
      edgeX = Math.max(16, Math.min(CANVAS_WIDTH - 16, edgeX))
      edgeY = Math.max(16, Math.min(CANVAS_HEIGHT - 16, edgeY))

      const angle = Math.atan2(dy, dx)
      const arrowSize = 8

      ctx.save()
      ctx.translate(edgeX, edgeY)
      ctx.rotate(angle)
      ctx.fillStyle = arrow.color + Math.round(alpha * 200).toString(16).padStart(2, '0')
      ctx.beginPath()
      ctx.moveTo(arrowSize, 0)
      ctx.lineTo(-arrowSize, -arrowSize / 2)
      ctx.lineTo(-arrowSize, arrowSize / 2)
      ctx.closePath()
      ctx.fill()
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

      // Level progress bar (emerald green)
      const lvlProgX = 8
      const lvlProgY = 78
      const lvlProgW = 80
      const lvlProgH = 6
      const lvlProgress = (5 - gs.wordsForNextLevel) / 5
      // Background
      ctx.fillStyle = 'rgba(0, 0, 0, 0.4)'
      ctx.beginPath()
      ctx.roundRect(lvlProgX, lvlProgY, lvlProgW, lvlProgH, 2)
      ctx.fill()
      // Progress fill
      if (lvlProgress > 0) {
        ctx.fillStyle = '#10b981'
        ctx.beginPath()
        ctx.roundRect(lvlProgX, lvlProgY, lvlProgW * lvlProgress, lvlProgH, 2)
        ctx.fill()
      }
      // Label
      ctx.fillStyle = 'rgba(255,255,255,0.5)'
      ctx.font = '7px "Geist Sans", sans-serif'
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      ctx.fillText(`Lv.${gs.level}`, lvlProgX - 2, lvlProgY + lvlProgH / 2)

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

      // Active powerups on canvas HUD - timer rings
      const activeNow = gs.activePowerups.filter(ap => ap.expiresAt > now)
      if (activeNow.length > 0) {
        let hudX = 8
        const hudY = 95
        activeNow.forEach(ap => {
          const totalDuration = POWERUP_DURATIONS[ap.type]
          const elapsed = now - (ap.expiresAt - totalDuration)
          const remaining = Math.max(0, Math.ceil((ap.expiresAt - now) / 1000))
          const color = POWERUP_COLORS[ap.type]
          const cx = hudX + 14
          const cy = hudY + 14
          const ringR = 10

          // Background circle with 20% opacity
          ctx.fillStyle = color + '33'
          ctx.beginPath()
          ctx.arc(cx, cy, ringR, 0, Math.PI * 2)
          ctx.fill()

          // Arc stroke showing remaining time
          if (totalDuration >= 999999) {
            // Permanent powerups: full ring
            ctx.strokeStyle = color
            ctx.lineWidth = 2
            ctx.beginPath()
            ctx.arc(cx, cy, ringR, 0, Math.PI * 2)
            ctx.stroke()
          } else {
            const ratio = Math.max(0, Math.min(1, (ap.expiresAt - now) / totalDuration))
            const endAngle = -Math.PI / 2 + ratio * Math.PI * 2
            ctx.strokeStyle = color
            ctx.lineWidth = 2
            ctx.beginPath()
            ctx.arc(cx, cy, ringR, -Math.PI / 2, endAngle)
            ctx.stroke()
          }

          // Icon/emoji in center
          const label = POWERUP_LABELS[ap.type]
          const emojiMatch = label.match(/^(\S+)/)
          ctx.font = '10px sans-serif'
          ctx.textAlign = 'center'
          ctx.textBaseline = 'middle'
          ctx.fillStyle = color
          ctx.fillText(emojiMatch ? emojiMatch[1] : '?', cx, cy)

          // Remaining seconds below
          if (totalDuration < 999999) {
            ctx.fillStyle = 'rgba(255,255,255,0.7)'
            ctx.font = '7px "Geist Sans", sans-serif'
            ctx.textAlign = 'center'
            ctx.textBaseline = 'top'
            ctx.fillText(`${remaining}s`, cx, cy + ringR + 2)
          }

          hudX += 36
        })
      }

      // Power-up combo indicator on canvas HUD
      if (gs.powerupComboTimer > 0) {
        gs.powerupComboTimer -= 1
        if (gs.powerupComboTimer <= 0) {
          gs.powerupComboCount = 0
        }
        if (gs.powerupComboCount >= 2) {
          ctx.fillStyle = 'rgba(0, 0, 0, 0.5)'
          ctx.beginPath()
          ctx.roundRect(CANVAS_WIDTH - 130, 8, 122, 28, 6)
          ctx.fill()
          ctx.fillStyle = '#fbbf24'
          ctx.font = 'bold 12px "Geist Sans", sans-serif'
          ctx.textAlign = 'right'
          ctx.textBaseline = 'middle'
          ctx.fillText(`⚡ 道具连击 x${gs.powerupComboCount}`, CANVAS_WIDTH - 16, 22)
        }
      }
    }

    // Powerup spawn announcement
    if (gs.powerupAnnouncement) {
      const ann = gs.powerupAnnouncement
      ann.age += 1
      if (ann.age >= ann.maxAge) {
        gs.powerupAnnouncement = null
      } else {
        const fadeIn = Math.min(ann.age / 15, 1)
        const fadeOut = ann.age > ann.maxAge - 20 ? (ann.maxAge - ann.age) / 20 : 1
        const alpha = fadeIn * fadeOut
        ctx.save()
        ctx.globalAlpha = alpha
        ctx.fillStyle = ann.color
        ctx.font = 'bold 16px "Geist Sans", sans-serif'
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.shadowColor = ann.color
        ctx.shadowBlur = 12
        ctx.fillText(ann.text, CANVAS_WIDTH / 2, 120)
        ctx.shadowBlur = 0
        ctx.globalAlpha = 1
        ctx.restore()
      }
    }

    // Combo vignette effect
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

      ctx.fillStyle = 'rgba(15, 23, 42, 0.7)'
      ctx.beginPath()
      ctx.roundRect(mmX - 2, mmY - 2, mmSize + 4, mmSize + 4, 6)
      ctx.fill()
      ctx.strokeStyle = 'rgba(100, 116, 139, 0.4)'
      ctx.lineWidth = 1
      ctx.beginPath()
      ctx.roundRect(mmX - 2, mmY - 2, mmSize + 4, mmSize + 4, 6)
      ctx.stroke()

      gs.obstacles.forEach(o => {
        ctx.fillStyle = '#64748b'
        ctx.fillRect(mmX + o.position.x * mmCellW, mmY + o.position.y * mmCellH, mmCellW, mmCellH)
      })

      gs.words.forEach(w => {
        ctx.fillStyle = w.rarity !== 'common' ? WORD_RARITY_CONFIG[w.rarity].color : (w.categoryColor || '#f97316')
        ctx.fillRect(mmX + w.position.x * mmCellW, mmY + w.position.y * mmCellH, mmCellW + 1, mmCellH + 1)
      })

      gs.powerups.forEach(p => {
        ctx.fillStyle = POWERUP_COLORS[p.type]
        ctx.fillRect(mmX + p.position.x * mmCellW - 0.5, mmY + p.position.y * mmCellH - 0.5, mmCellW + 1, mmCellH + 1)
      })

      gs.snake.forEach((s, i) => {
        ctx.fillStyle = i === 0 ? '#ffffff' : skin.glow + '80'
        const dotSize = i === 0 ? 2.5 : 1.5
        ctx.fillRect(mmX + s.x * mmCellW + (mmCellW - dotSize) / 2, mmY + s.y * mmCellH + (mmCellH - dotSize) / 2, dotSize, dotSize)
      })
    }

    // Draw confetti (before game over overlay)
    if (gs.confetti.length > 0) {
      gs.confetti = gs.confetti.filter(c => c.life > 0)
      gs.confetti.forEach(c => {
        c.x += c.vx
        c.y += c.vy
        c.vy += 0.08 // gravity
        c.vx += (Math.random() - 0.5) * 0.1 // wind
        c.rotation += c.rotationSpeed
        c.life -= 1
        const alpha = Math.min(1, c.life / 30)
        ctx.save()
        ctx.translate(c.x, c.y)
        ctx.rotate(c.rotation)
        ctx.fillStyle = c.color + Math.round(alpha * 255).toString(16).padStart(2, '0')
        ctx.fillRect(-c.width / 2, -c.height / 2, c.width, c.height)
        ctx.restore()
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

    // Achievement banner on canvas
    if (gs.achievementBanner) {
      const banner = gs.achievementBanner
      banner.age += 1
      if (banner.age >= banner.maxAge) {
        gs.achievementBanner = null
      } else {
        const slideIn = Math.min(banner.age / 15, 1)
        const bannerY = -60 + (60 + 60) * slideIn // slides from -60 to 60
        const fadeOut = banner.age > banner.maxAge - 30 ? (banner.maxAge - banner.age) / 30 : 1
        const bannerX = (CANVAS_WIDTH - 300) / 2

        ctx.save()
        ctx.globalAlpha = fadeOut
        // Background
        const bannerGrad = ctx.createLinearGradient(bannerX, 0, bannerX + 300, 0)
        bannerGrad.addColorStop(0, '#059669')
        bannerGrad.addColorStop(1, '#047857')
        ctx.fillStyle = bannerGrad
        ctx.beginPath()
        ctx.roundRect(bannerX, bannerY, 300, 60, 8)
        ctx.fill()
        // Border
        ctx.strokeStyle = '#fbbf24'
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.roundRect(bannerX, bannerY, 300, 60, 8)
        ctx.stroke()
        // Emoji
        ctx.font = '24px sans-serif'
        ctx.textAlign = 'left'
        ctx.textBaseline = 'middle'
        ctx.fillStyle = '#ffffff'
        ctx.fillText(banner.emoji, bannerX + 12, bannerY + 30)
        // Name
        ctx.font = 'bold 14px "Geist Sans", sans-serif'
        ctx.fillStyle = '#ffffff'
        ctx.fillText(banner.name, bannerX + 50, bannerY + 22)
        // Description
        ctx.font = '10px "Geist Sans", sans-serif'
        ctx.fillStyle = '#a7f3d0'
        ctx.fillText(banner.desc, bannerX + 50, bannerY + 42)
        ctx.globalAlpha = 1
        ctx.restore()
      }
    }

    // Powerup probability bar (bottom-left)
    if (gs.isPlaying && !gs.isGameOver) {
      const progX = 8
      const progY = CANVAS_HEIGHT - 30
      const progW = 60
      const progH = 6
      const progRatio = Math.min(1, gs.wordsSinceLastPowerup / 7)
      // Label
      ctx.fillStyle = 'rgba(148, 163, 184, 0.6)'
      ctx.font = '6px "Geist Sans", sans-serif'
      ctx.textAlign = 'left'
      ctx.textBaseline = 'bottom'
      ctx.fillText('道具概率', progX, progY - 1)
      // Background
      ctx.fillStyle = 'rgba(0, 0, 0, 0.4)'
      ctx.beginPath()
      ctx.roundRect(progX, progY, progW, progH, 2)
      ctx.fill()
      // Fill with gradient
      if (progRatio > 0) {
        const progGrad = ctx.createLinearGradient(progX, 0, progX + progW, 0)
        progGrad.addColorStop(0, '#22c55e')
        progGrad.addColorStop(1, '#fbbf24')
        ctx.fillStyle = progGrad
        ctx.beginPath()
        ctx.roundRect(progX, progY, progW * progRatio, progH, 2)
        ctx.fill()
      }
    }

    // Help hint on canvas (bottom-left, very subtle)
    if (gs.isPlaying && !gs.isGameOver) {
      ctx.fillStyle = 'rgba(255, 255, 255, 0.2)'
      ctx.font = '8px "Geist Sans", sans-serif'
      ctx.textAlign = 'left'
      ctx.textBaseline = 'bottom'
      ctx.fillText('按 ? 查看帮助', 8, CANVAS_HEIGHT - 4)
    }

    // Game over gradient overlay
    if (gs.isGameOver) {
      // Animate score counter
      if (gs.gameOverScoreAnim < gs.score) {
        gs.gameOverScoreAnim = Math.min(gs.score, gs.gameOverScoreAnim + Math.max(1, Math.ceil((gs.score - gs.gameOverScoreAnim) / 15)))
      }

      // Gradient overlay
      const goGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT)
      goGrad.addColorStop(0, 'rgba(15, 23, 42, 0.85)')
      goGrad.addColorStop(0.5, 'rgba(30, 41, 59, 0.9)')
      goGrad.addColorStop(1, 'rgba(15, 23, 42, 0.95)')
      ctx.fillStyle = goGrad
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

      // Draw death scatter segments (visible through semi-transparent overlay)
      gs.deathSegments = gs.deathSegments.filter(ds => ds.alpha > 0)
      gs.deathSegments.forEach(ds => {
        ds.x += ds.vx
        ds.y += ds.vy
        ds.vy += 0.1 // gravity
        ds.rotation += ds.vx * 0.05
        ds.alpha -= 0.015
        if (ds.alpha > 0) {
          ctx.save()
          ctx.globalAlpha = Math.max(0, ds.alpha)
          ctx.translate(ds.x, ds.y)
          ctx.rotate(ds.rotation)
          const colorStr = (ds as DeathSegment & { _color?: string })._color || skin.glow
          ctx.fillStyle = colorStr
          ctx.beginPath()
          ctx.roundRect(-CELL_SIZE / 2 + 2, -CELL_SIZE / 2 + 2, CELL_SIZE - 4, CELL_SIZE - 4, 4)
          ctx.fill()
          ctx.globalAlpha = 1
          ctx.restore()
        }
      })

      // Animated border pulse
      const borderAlpha = 0.3 + 0.2 * Math.sin(gs.frameCount * 0.06)
      ctx.strokeStyle = `rgba(239, 68, 68, ${borderAlpha})`
      ctx.lineWidth = 3
      ctx.strokeRect(4, 4, CANVAS_WIDTH - 8, CANVAS_HEIGHT - 8)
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

    // Smooth speed transition
    if (gs.speedTransitionFrames > 0) {
      gs.speedTransitionFrames -= 1
      const diff = gs.targetSpeed - gs.speed
      gs.speed += diff / (gs.speedTransitionFrames + 1)
    } else {
      // Calculate current speed
      const hasSpeedBoost = gs.activePowerups.some(ap => ap.type === 'speed')
      const hasFreeze = gs.activePowerups.some(ap => ap.type === 'freeze')
      let effectiveSpeed = hasSpeedBoost ? Math.min(gs.baseSpeed + 120, gs.baseSpeed * 1.6) : gs.baseSpeed
      if (hasFreeze) effectiveSpeed = Math.min(effectiveSpeed * 1.5, gs.baseSpeed * 1.6)
      gs.speed = effectiveSpeed
      gs.targetSpeed = effectiveSpeed
    }

    const head = { ...gs.snake[0] }
    switch (gs.direction) {
      case 'UP': head.y -= 1; break
      case 'DOWN': head.y += 1; break
      case 'LEFT': head.x -= 1; break
      case 'RIGHT': head.x += 1; break
    }

    // Wall collision (with grace period / shield / ghost)
    if (head.x < 0 || head.x >= GRID_COLS || head.y < 0 || head.y >= GRID_ROWS) {
      const hasShield = gs.activePowerups.some(ap => ap.type === 'shield')
      const hasGhost = gs.activePowerups.some(ap => ap.type === 'ghost')
      if (gs.graceMovesLeft > 0 || hasGhost) {
        if (head.x < 0) head.x = GRID_COLS - 1
        if (head.x >= GRID_COLS) head.x = 0
        if (head.y < 0) head.y = GRID_ROWS - 1
        if (head.y >= GRID_ROWS) head.y = 0
        if (gs.graceMovesLeft > 0) gs.graceMovesLeft -= 1
        if (hasGhost) {
          gs.ghostWallPassCount += 1
          gs.floatingTexts.push({
            text: '👻 穿墙!',
            x: head.x * CELL_SIZE + CELL_SIZE / 2,
            y: head.y * CELL_SIZE,
            age: 0,
            color: '#e2e8f0',
            size: 14,
          })
        }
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

    // Obstacle collision
    if (gs.obstacles.some(o => o.position.x === head.x && o.position.y === head.y)) {
      handleDeath(gs)
      return
    }

    // Self collision (ghost allows passing through own body)
    if (gs.snake.some(s => s.x === head.x && s.y === head.y)) {
      const hasShield = gs.activePowerups.some(ap => ap.type === 'shield')
      const hasGhost = gs.activePowerups.some(ap => ap.type === 'ghost' && ap.expiresAt > Date.now())
      if (hasGhost) {
        // Ghost allows passing through own body - no death
        gs.ghostWallPassCount += 1
      } else if (hasShield) {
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

    // Add trail from tail before moving (respect settings)
    if (gs.settings.trailEffect) {
      const tail = gs.snake[gs.snake.length - 1]
      gs.trail.push({ x: tail.x, y: tail.y, age: 0, maxAge: 3 })
    }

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

      // Power-up combo stacking
      if (gs.powerupComboTimer > 0) {
        gs.powerupComboCount += 1
      } else {
        gs.powerupComboCount = 1
      }
      gs.powerupComboTimer = 180
      const comboBonus = gs.powerupComboCount >= 4 ? 300 : gs.powerupComboCount === 3 ? 150 : gs.powerupComboCount === 2 ? 50 : 0
      if (comboBonus > 0) {
        gs.score += comboBonus
        gs.floatingTexts.push({
          text: `⚡ 道具连击 x${gs.powerupComboCount}! +${comboBonus}`,
          x: head.x * CELL_SIZE + CELL_SIZE / 2,
          y: head.y * CELL_SIZE - 30,
          age: 0,
          color: '#fbbf24',
          size: 16,
        })
      }

      // Track speed powerup count for achievement
      if (pu.type === 'speed') {
        gs.speedPowerupCount += 1
      }

      let duration = 0
      if (pu.type === 'speed') duration = 5000
      if (pu.type === 'shield') duration = 999999
      if (pu.type === 'magnet') duration = 999999
      if (pu.type === 'diamond') duration = 10000
      if (pu.type === 'freeze') duration = 5000
      if (pu.type === 'ghost') duration = 8000
      if (pu.type === 'shrink') duration = 0 // instant effect

      // Shrink is instant: reduce snake length by 3 (minimum 3)
      if (pu.type === 'shrink' && gs.snake.length > 3) {
        const removeCount = Math.min(3, gs.snake.length - 3)
        gs.snake = gs.snake.slice(0, gs.snake.length - removeCount)
        gs.shrinkUsedCount += 1
      }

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
      // Use specific sound effects for ghost and shrink
      if (pu.type === 'ghost') {
        soundEngine.playGhost()
      } else if (pu.type === 'shrink') {
        soundEngine.playShrink()
      } else {
        soundEngine.playPowerup()
      }
    }

    // Check word collision
    const eatenWordIndex = gs.words.findIndex(
      w => w.position.x === head.x && w.position.y === head.y
    )

    if (eatenWordIndex >= 0) {
      const eatenWord = gs.words[eatenWordIndex]
      gs.collectedWords = [...gs.collectedWords, { word: eatenWord.word, category: eatenWord.category, categoryColor: eatenWord.categoryColor, rarity: eatenWord.rarity, isWordOfTheDay: eatenWord.isWordOfTheDay }]
      gs.wordsEatenThisSession += 1
      gs.wordsByRarity[eatenWord.rarity] += 1

      // Category chain bonus
      let chainBonus = 0
      if (eatenWord.category === gs.lastEatenCategory) {
        gs.categoryChainCount += 1
      } else {
        gs.lastEatenCategory = eatenWord.category
        gs.categoryChainCount = 1
      }
      if (gs.categoryChainCount >= 4) chainBonus = 75
      else if (gs.categoryChainCount === 3) chainBonus = 50
      else if (gs.categoryChainCount === 2) chainBonus = 25

      // Show chain indicator on canvas
      if (gs.categoryChainCount >= 2) {
        gs.floatingTexts.push({
          text: `🔗 类别连击 x${gs.categoryChainCount}!`,
          x: head.x * CELL_SIZE + CELL_SIZE / 2,
          y: head.y * CELL_SIZE - 20,
          age: 0,
          color: eatenWord.categoryColor,
          size: 12,
        })
      }

      // Track eaten word categories for achievement
      if (!gs.eatenCategories.includes(eatenWord.category)) {
        gs.eatenCategories.push(eatenWord.category)
      }

      // Combo system
      gs.combo += 1
      gs.comboTimer = 30
      const comboMultiplier = Math.min(gs.combo, 5)

      // Combo emoji reactions (visual popup for high combos)
      if (gs.combo >= 3) {
        const comboEmojis = ['🔥', '💥', '⚡', '🌟', '👑']
        const emojiIndex = Math.min(gs.combo - 3, comboEmojis.length - 1)
        gs.comboEmoji = {
          emoji: comboEmojis[emojiIndex],
          x: head.x * CELL_SIZE + CELL_SIZE / 2,
          y: head.y * CELL_SIZE - 10,
          age: 0,
          maxAge: 45,
        }
      }

      // Base points with rarity multiplier (or Word of the Day 5x)
      const rarityMultiplier = WORD_RARITY_CONFIG[eatenWord.rarity].pointMultiplier
      const isWotD = eatenWord.isWordOfTheDay
      const basePoints = Math.round(eatenWord.word.length * 10 * (isWotD ? 5 : rarityMultiplier))
      let points = basePoints * comboMultiplier

      const hasMagnet = gs.activePowerups.some(ap => ap.type === 'magnet')
      if (hasMagnet) {
        points *= 3
        gs.activePowerups = gs.activePowerups.filter(ap => ap.type !== 'magnet')
      }

      const hasDiamond = gs.activePowerups.some(ap => ap.type === 'diamond')
      if (hasDiamond) {
        points *= 2
      }

      gs.score += points + chainBonus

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

      // Speed increase (smooth transition)
      const speedIncScaled = config.speedInc * (1 + (gs.level - 1) * 0.1)
      const newBaseSpeed = Math.max(gs.baseSpeed - speedIncScaled, config.minSpeed)
      if (newBaseSpeed !== gs.baseSpeed) {
        gs.baseSpeed = newBaseSpeed
        gs.targetSpeed = newBaseSpeed
        gs.speedTransitionFrames = 5
      }

      // Visual feedback
      const wordColor = eatenWord.categoryColor || WORD_COLORS[gs.words.indexOf(eatenWord) % WORD_COLORS.length]
      let floatText = `+${points} ${eatenWord.word}`
      if (comboMultiplier > 1) floatText += ` x${comboMultiplier}`
      if (hasMagnet) floatText += ' 🧲x3'
      if (hasDiamond) floatText += ' 💎x2'
      if (isWotD) floatText += ' 🌟 今日之星! x5'
      if (eatenWord.rarity !== 'common' && !isWotD) {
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
        gs.wordsSinceLastPowerup = 0
      } else {
        gs.wordsSinceLastPowerup += 1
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
        case '?': case '/': setShowHelp(prev => !prev); break
        case 'Escape': setShowHelp(false); setSettingsOpen(false); break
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

  const [activeDirection, setActiveDirection] = useState<Direction | null>(null)

  const handleDirectionButton = (dir: Direction) => {
    const gs = gameStateRef.current
    const current = gs.direction
    if (dir === 'UP' && current !== 'DOWN') gs.nextDirection = 'UP'
    if (dir === 'DOWN' && current !== 'UP') gs.nextDirection = 'DOWN'
    if (dir === 'LEFT' && current !== 'RIGHT') gs.nextDirection = 'LEFT'
    if (dir === 'RIGHT' && current !== 'LEFT') gs.nextDirection = 'RIGHT'
    setActiveDirection(dir)
    setTimeout(() => setActiveDirection(null), 150)
  }

  const toggleSound = () => {
    const enabled = soundEngine.toggle()
    soundEnabledRef.current = enabled
    syncToRender()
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

  const updateSettings = (partial: Partial<GameSettings>) => {
    const newSettings = { ...currentSettings, ...partial }
    setCurrentSettings(newSettings)
    safeSetSettings(newSettings)
    gameStateRef.current.settings = newSettings
    // Apply volume immediately
    soundEngine.setVolume(VOLUME_MULT[newSettings.volume])
    // Regenerate ambient particles with new density
    const densityMult = PARTICLE_DENSITY_MULT[newSettings.particleDensity]
    gameStateRef.current.ambientParticles = generateAmbientParticles(gameStateRef.current.difficulty, densityMult)
  }

  // Skin unlock check
  const isSkinUnlocked = (skin: SnakeSkin): boolean => {
    if (skin === 'classic') return true
    const stats = statsRef.current
    const skinData = SNAKE_SKINS[skin]
    if (skinData.unlockAch) return stats.achievements.includes(skinData.unlockAch)
    return false
  }

  const handleShareScore = () => {
    const gs = gameStateRef.current
    const difficultyLabel = DIFFICULTY_CONFIG[gs.difficulty].label
    const rarityBreakdown = `普通:${gs.wordsByRarity.common} 稀有:${gs.wordsByRarity.rare} 史诗:${gs.wordsByRarity.epic} 传说:${gs.wordsByRarity.legendary}`
    const text = `🐍 Word Snake\n难度: ${difficultyLabel} | 得分: ${gs.score}\n等级: Lv.${gs.level} | 单词: ${gs.wordsEatenThisSession} | 连击: x${gs.combo}\n品质: ${rarityBreakdown}`
    navigator.clipboard.writeText(text).then(() => {
      toast({ title: '📋 已复制到剪贴板!', description: '分享你的成绩吧' })
    }).catch(() => {})
  }

  const {
    snake, collectedWords, score, isPlaying, isGameOver, isPaused,
    highScore, speed, combo, longestWord, difficulty, wordsEatenThisSession,
    powerups, activePowerups, obstacles, powerupsCollectedThisSession, stats,
    level, wordsForNextLevel, timeLeft, selectedSkin, isTimeUp,
    wordsByRarity, shieldSaveCount, categoryChainCount
  } = renderState

  const displayHighScore = Math.max(highScore, stats.highScores[difficulty], score)
  const config = DIFFICULTY_CONFIG[difficulty]
  const now = Date.now()
  const activePowerupsNow = activePowerups.filter(ap => ap.expiresAt > now)

  // Star rating for game over
  const starCount = score >= 500 ? 3 : score >= 300 ? 2 : score >= 100 ? 1 : 0
  const isNewRecord = score > 0 && score >= stats.highScores[difficulty] && score > (stats.highScores[difficulty] - score <= 0 ? 0 : stats.highScores[difficulty] - 1)

  // Animated score for game over display
  const animatedScore = gameStateRef.current.gameOverScoreAnim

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
            {/* Help button */}
            <button
              onClick={() => setShowHelp(true)}
              className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-sm transition-colors"
              aria-label="帮助"
            >
              ❓
            </button>
            {/* Sound toggle */}
            <button
              onClick={toggleSound}
              className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-sm transition-colors"
              aria-label="音效开关"
            >
              {renderState.soundEnabled ? '🔊' : '🔇'}
            </button>
            {/* Settings gear button */}
            <div className="relative">
              <button
                onClick={() => setSettingsOpen(!settingsOpen)}
                className={`w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-700 flex items-center justify-center text-sm transition-colors ${settingsOpen ? 'ring-2 ring-emerald-400' : ''}`}
                aria-label="设置"
              >
                ⚙️
              </button>
              {settingsOpen && (
                <div className="absolute right-0 top-10 z-50 bg-slate-800 border border-slate-600 rounded-lg shadow-xl p-3 w-56 space-y-3" onClick={(e) => e.stopPropagation()}>
                  {/* Click-outside-close backdrop */}
                  <div className="fixed inset-0 z-[-1]" onClick={() => setSettingsOpen(false)} />
                  <div className="flex items-center justify-between">
                    <div className="text-xs font-bold text-slate-300">⚙️ 游戏设置</div>
                    <button onClick={() => setSettingsOpen(false)} className="text-slate-500 hover:text-slate-300 text-xs">✕</button>
                  </div>
                  {/* Grid lines */}
                  <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
                    <span>网格线</span>
                    <button
                      onClick={() => updateSettings({ gridLines: !currentSettings.gridLines })}
                      className={`w-9 h-5 rounded-full transition-colors ${currentSettings.gridLines ? 'bg-emerald-500' : 'bg-slate-600'}`}
                    >
                      <div className={`w-4 h-4 rounded-full bg-white shadow transform transition-transform ${currentSettings.gridLines ? 'translate-x-4.5 ml-[18px]' : 'ml-[2px]'}`} />
                    </button>
                  </label>
                  {/* Trail effect */}
                  <label className="flex items-center justify-between text-xs text-slate-300 cursor-pointer">
                    <span>蛇尾特效</span>
                    <button
                      onClick={() => updateSettings({ trailEffect: !currentSettings.trailEffect })}
                      className={`w-9 h-5 rounded-full transition-colors ${currentSettings.trailEffect ? 'bg-emerald-500' : 'bg-slate-600'}`}
                    >
                      <div className={`w-4 h-4 rounded-full bg-white shadow transform transition-transform ${currentSettings.trailEffect ? 'translate-x-4.5 ml-[18px]' : 'ml-[2px]'}`} />
                    </button>
                  </label>
                  {/* Particle density */}
                  <div className="flex items-center justify-between text-xs text-slate-300">
                    <span>粒子密度</span>
                    <div className="flex gap-1">
                      {(['low', 'medium', 'high'] as const).map(d => (
                        <button
                          key={d}
                          onClick={() => updateSettings({ particleDensity: d })}
                          className={`px-2 py-0.5 rounded text-[10px] ${currentSettings.particleDensity === d ? 'bg-emerald-500 text-white' : 'bg-slate-700 text-slate-400'}`}
                        >
                          {d === 'low' ? '低' : d === 'medium' ? '中' : '高'}
                        </button>
                      ))}
                    </div>
                  </div>
                  {/* Volume */}
                  <div className="flex items-center justify-between text-xs text-slate-300">
                    <span>音量</span>
                    <div className="flex gap-1">
                      {(['low', 'medium', 'high'] as const).map(v => (
                        <button
                          key={v}
                          onClick={() => updateSettings({ volume: v })}
                          className={`px-2 py-0.5 rounded text-[10px] ${currentSettings.volume === v ? 'bg-emerald-500 text-white' : 'bg-slate-700 text-slate-400'}`}
                        >
                          {v === 'low' ? '低' : v === 'medium' ? '中' : '高'}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
            <Badge variant="outline" className="border-emerald-500/50 text-emerald-400">
              🏆 {displayHighScore}
            </Badge>
            <Badge variant="outline" className="border-amber-500/50 text-amber-400" style={{ borderColor: getPlayerRank(stats.totalScore).color + '80', color: getPlayerRank(stats.totalScore).color }}>
              {getPlayerRank(stats.totalScore).emoji} {getPlayerRank(stats.totalScore).name}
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
                  className={`rounded-lg border-2 max-w-full h-auto ${
                    difficulty === 'easy' ? 'border-emerald-500/40 shadow-[0_0_15px_rgba(34,197,94,0.3)]' :
                    difficulty === 'medium' ? 'border-amber-500/40 shadow-[0_0_15px_rgba(245,158,11,0.3)]' :
                    difficulty === 'hard' ? 'border-red-500/40 shadow-[0_0_15px_rgba(239,68,68,0.3)] animate-pulse' :
                    difficulty === 'timeAttack' ? 'border-cyan-500/40 shadow-[0_0_15px_rgba(6,182,212,0.4)] animate-pulse' :
                    'border-blue-500/40 shadow-[0_0_15px_rgba(59,130,246,0.3)]'
                  }`}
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
                    <div className="absolute inset-0 overflow-hidden rounded-lg opacity-10 pointer-events-none">
                      <svg viewBox="0 0 528 528" className="w-full h-full">
                        <path
                          d="M 80,264 C 120,180 180,140 240,200 C 300,260 340,180 400,220 C 440,248 460,300 440,340"
                          fill="none"
                          stroke="#4ade80"
                          strokeWidth="8"
                          strokeLinecap="round"
                        >
                          <animate attributeName="d"
                            values="M 80,264 C 120,180 180,140 240,200 C 300,260 340,180 400,220 C 440,248 460,300 440,340;
                                    M 80,264 C 120,340 180,380 240,300 C 300,220 340,380 400,300 C 440,260 460,220 440,180;
                                    M 80,264 C 120,180 180,140 240,200 C 300,260 340,180 400,220 C 440,248 460,300 440,340"
                            dur="4s" repeatCount="indefinite" />
                        </path>
                      </svg>
                    </div>
                    <div className="text-5xl mb-2">🐍</div>
                    <h2 className="text-3xl font-black tracking-tight">
                      Word <span className="text-emerald-400">Snake</span>
                    </h2>
                    <p className="text-slate-400 text-sm text-center max-w-xs">
                      吃掉单词，收集词汇！方向键/WASD控制，空格暂停，按 ? 查看帮助
                    </p>

                    {/* Difficulty selector on start screen */}
                    <div className="flex flex-wrap gap-2 justify-center mt-2">
                      {(['easy', 'medium', 'hard', 'timeAttack', 'daily'] as Difficulty[]).map(d => (
                        <button
                          key={d}
                          onClick={() => setDifficulty(d)}
                          className={`px-3 py-2 rounded-lg text-sm font-medium transition-all shadow-[0_0_12px_rgba(16,185,129,0.1)] ${
                            difficulty === d
                              ? 'bg-emerald-600 text-white shadow-[0_0_12px_rgba(16,185,129,0.3)]'
                              : 'bg-slate-700 text-slate-300 hover:bg-slate-600'
                          }`}
                        >
                          {DIFFICULTY_CONFIG[d].emoji} {DIFFICULTY_CONFIG[d].label}
                        </button>
                      ))}
                    </div>

                    {/* High score */}
                    <div className="text-slate-400 text-sm">
                      最高分: <span className="text-amber-400 font-bold">{stats.highScores[difficulty]}</span>
                    </div>

                    <Button
                      onClick={startGame}
                      className="mt-2 bg-emerald-600 hover:bg-emerald-500 text-white px-8 py-3 text-lg font-bold shadow-[0_0_20px_rgba(16,185,129,0.3)]"
                    >
                      🎮 开始游戏
                    </Button>
                  </div>
                )}

                {/* Game Over overlay */}
                {isGameOver && (
                  <div className="absolute inset-0 rounded-lg flex flex-col items-center justify-center gap-3 p-4">
                    {/* CSS for animated stats entrance */}
                    <style>{`
                      @keyframes fadeSlideUp {
                        from { opacity: 0; transform: translateY(8px); }
                        to { opacity: 1; transform: translateY(0); }
                      }
                    `}</style>

                    <div className="text-4xl mb-1">{isTimeUp ? '⏱️' : '💀'}</div>
                    <h2 className="text-2xl font-black text-red-400">
                      {isTimeUp ? '时间到!' : '游戏结束'}
                    </h2>

                    {/* Animated score counter */}
                    <div className="text-4xl font-black text-amber-400">
                      ⭐ {animatedScore}
                    </div>

                    {/* Star rating */}
                    <div className="text-2xl">
                      {[1, 2, 3].map(i => (
                        <span key={i} className={i <= starCount ? 'text-amber-400' : 'text-slate-600'}>
                          {i <= starCount ? '★' : '☆'}
                        </span>
                      ))}
                    </div>

                    {/* New record badge */}
                    {isNewRecord && (
                      <Badge className="bg-amber-500 text-black font-bold animate-pulse">
                        🏆 新纪录!
                      </Badge>
                    )}

                    {/* Rank badge */}
                    {(() => {
                      const rank = getPlayerRank(stats.totalScore)
                      return (
                        <div className="flex items-center gap-1" style={{ color: rank.color }}>
                          <span className="text-lg">{rank.emoji}</span>
                          <span className="text-sm font-bold">{rank.name}</span>
                        </div>
                      )
                    })()}

                    {/* Personal best comparison */}
                    {!isNewRecord && stats.highScores[difficulty] > 0 && (
                      <div className="text-xs text-amber-400/80">
                        距纪录差 {stats.highScores[difficulty] - score} 分
                      </div>
                    )}

                    {/* Stats with stagger animation */}
                    {(() => {
                      const survivalTime = Math.round((Date.now() - gameStateRef.current.gameStartTime) / 1000)
                      const mins = Math.floor(survivalTime / 60)
                      const secs = survivalTime % 60
                      const statItems = [
                        { label: '单词', value: wordsEatenThisSession, className: 'text-white font-bold' },
                        { label: '蛇长', value: snake.length, className: 'text-white font-bold' },
                        { label: '连击', value: `x${combo}`, className: 'text-purple-400 font-bold' },
                        { label: '等级', value: `Lv.${level}`, className: 'text-amber-400 font-bold' },
                        { label: '道具', value: powerupsCollectedThisSession, className: 'text-cyan-400 font-bold' },
                        { label: '最长词', value: longestWord || '-', className: 'text-white font-bold' },
                        { label: '存活', value: `${mins}分${secs}秒`, className: 'text-emerald-400 font-bold' },
                      ]
                      return (
                        <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-sm">
                          {statItems.map((item, i) => (
                            <div
                              key={i}
                              className="text-slate-400"
                              style={{
                                animation: 'fadeSlideUp 0.3s ease-out forwards',
                                animationDelay: `${i * 100}ms`,
                                opacity: 0,
                              }}
                            >
                              {item.label}: <span className={item.className}>{item.value}</span>
                            </div>
                          ))}
                        </div>
                      )
                    })()}

                    {/* Rarity breakdown */}
                    {(wordsByRarity.rare + wordsByRarity.epic + wordsByRarity.legendary > 0) && (
                      <div className="flex gap-3 text-xs">
                        <span className="text-blue-400">稀有:{wordsByRarity.rare}</span>
                        <span className="text-purple-400">史诗:{wordsByRarity.epic}</span>
                        <span className="text-amber-400">传说:{wordsByRarity.legendary}</span>
                      </div>
                    )}

                    {shieldSaveCount > 0 && (
                      <div className="text-xs text-cyan-400">🛡️ 护盾抵消: {shieldSaveCount}次</div>
                    )}

                    <div className="flex gap-2 mt-2">
                      <Button
                        onClick={startGame}
                        className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold"
                      >
                        🔄 再来一次
                      </Button>
                      <Button
                        onClick={handleShareScore}
                        variant="outline"
                        className="border-slate-500 text-slate-300 hover:bg-slate-700"
                      >
                        📋 分享
                      </Button>
                    </div>
                  </div>
                )}

                {/* Pause overlay */}
                {isPaused && !isGameOver && (
                  <div className="absolute inset-0 bg-slate-900/70 backdrop-blur-sm rounded-lg flex flex-col items-center justify-center gap-3">
                    <div className="text-5xl">⏸️</div>
                    <h2 className="text-2xl font-bold text-slate-200">暂停</h2>
                    <p className="text-slate-400 text-sm">按空格键继续</p>
                  </div>
                )}

                {/* Keyboard help overlay */}
                {showHelp && (
                  <div className="absolute inset-0 bg-slate-900/90 backdrop-blur-md rounded-lg flex flex-col items-center justify-center gap-3 p-6 z-50" onClick={() => setShowHelp(false)}>
                    <h2 className="text-xl font-bold text-emerald-400 mb-2">⌨️ 快捷键</h2>
                    <div className="grid grid-cols-2 gap-x-6 gap-y-2 text-sm w-full max-w-xs">
                      <div className="text-slate-400 text-right">↑↓←→ / WASD</div><div className="text-white">方向控制</div>
                      <div className="text-slate-400 text-right">空格</div><div className="text-white">暂停/继续</div>
                      <div className="text-slate-400 text-right">?</div><div className="text-white">显示帮助</div>
                      <div className="text-slate-400 text-right">Esc</div><div className="text-white">关闭面板</div>
                    </div>
                    <div className="border-t border-slate-700 w-full mt-2 pt-2">
                      <h3 className="text-sm font-bold text-amber-400 mb-2">🎮 道具说明</h3>
                      <div className="grid grid-cols-1 gap-1.5 text-xs">
                        <div className="flex items-center gap-2"><span className="text-yellow-400">🏃</span><span className="text-slate-300">减速</span><span className="text-slate-500">- 蛇减速5秒</span></div>
                        <div className="flex items-center gap-2"><span className="text-cyan-400">🛡️</span><span className="text-slate-300">护盾</span><span className="text-slate-500">- 抵挡一次碰撞</span></div>
                        <div className="flex items-center gap-2"><span className="text-pink-400">🧲</span><span className="text-slate-300">磁铁</span><span className="text-slate-500">- 下一个单词3倍分</span></div>
                        <div className="flex items-center gap-2"><span className="text-purple-400">💎</span><span className="text-slate-300">双倍</span><span className="text-slate-500">- 分数翻倍10秒</span></div>
                        <div className="flex items-center gap-2"><span className="text-blue-400">❄️</span><span className="text-slate-300">冻结</span><span className="text-slate-500">- 蛇减速50% 5秒</span></div>
                        <div className="flex items-center gap-2"><span className="text-slate-300">👻</span><span className="text-slate-300">穿墙</span><span className="text-slate-500">- 穿墙+穿身8秒</span></div>
                        <div className="flex items-center gap-2"><span className="text-orange-400">✂️</span><span className="text-slate-300">缩短</span><span className="text-slate-500">- 蛇身缩短3格</span></div>
                      </div>
                    </div>
                    <p className="text-slate-500 text-xs mt-1">点击任意处关闭</p>
                  </div>
                )}
              </div>

              {/* Mobile D-pad */}
              <div className="mt-3 grid grid-cols-3 gap-1.5 max-w-[220px] mx-auto lg:hidden">
                <div />
                <button onClick={() => handleDirectionButton('UP')} className={`transition-all duration-100 rounded-xl p-3.5 flex items-center justify-center text-xl select-none shadow-md shadow-slate-900/50 border ${activeDirection === 'UP' ? 'bg-emerald-500 scale-95 border-emerald-400' : 'bg-gradient-to-b from-slate-600 to-slate-700 hover:from-slate-500 hover:to-slate-600 border-slate-500/30'}`}>↑</button>
                <div />
                <button onClick={() => handleDirectionButton('LEFT')} className={`transition-all duration-100 rounded-xl p-3.5 flex items-center justify-center text-xl select-none shadow-md shadow-slate-900/50 border ${activeDirection === 'LEFT' ? 'bg-emerald-500 scale-95 border-emerald-400' : 'bg-gradient-to-b from-slate-600 to-slate-700 hover:from-slate-500 hover:to-slate-600 border-slate-500/30'}`}>←</button>
                <button onClick={() => { const gs = gameStateRef.current; gs.isPaused = !gs.isPaused; syncToRender() }} className="bg-gradient-to-b from-emerald-700 to-emerald-800 hover:from-emerald-600 hover:to-emerald-700 rounded-xl p-3.5 flex items-center justify-center text-sm active:scale-90 select-none shadow-md shadow-slate-900/50 border border-emerald-500/30">⏸</button>
                <button onClick={() => handleDirectionButton('RIGHT')} className={`transition-all duration-100 rounded-xl p-3.5 flex items-center justify-center text-xl select-none shadow-md shadow-slate-900/50 border ${activeDirection === 'RIGHT' ? 'bg-emerald-500 scale-95 border-emerald-400' : 'bg-gradient-to-b from-slate-600 to-slate-700 hover:from-slate-500 hover:to-slate-600 border-slate-500/30'}`}>→</button>
                <div />
                <button onClick={() => handleDirectionButton('DOWN')} className={`transition-all duration-100 rounded-xl p-3.5 flex items-center justify-center text-xl select-none shadow-md shadow-slate-900/50 border ${activeDirection === 'DOWN' ? 'bg-emerald-500 scale-95 border-emerald-400' : 'bg-gradient-to-b from-slate-600 to-slate-700 hover:from-slate-500 hover:to-slate-600 border-slate-500/30'}`}>↓</button>
                <div />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="w-full lg:w-80 space-y-4">
          <Card className="bg-slate-800/50 border-slate-700/50">
            <CardContent className="p-4">
              <Tabs defaultValue="collection">
                <TabsList className="w-full grid grid-cols-4">
                  <TabsTrigger value="collection" className="text-xs">📦 收集</TabsTrigger>
                  <TabsTrigger value="stats" className="text-xs">📊 统计</TabsTrigger>
                  <TabsTrigger value="achievements" className="text-xs">🏅 成就</TabsTrigger>
                  <TabsTrigger value="history" className="text-xs">📜 记录</TabsTrigger>
                </TabsList>

                <TabsContent value="collection" className="mt-3 space-y-3">
                  {/* Level progress */}
                  <div>
                    <div className="flex justify-between text-xs text-slate-400 mb-1">
                      <span>🏆 Lv.{level}</span>
                      <span>{5 - wordsForNextLevel}/5 下一级</span>
                    </div>
                    <Progress value={(5 - wordsForNextLevel) / 5 * 100} className="h-2" />
                  </div>

                  {/* Active powerups */}
                  {activePowerupsNow.length > 0 && (
                    <div className="space-y-1">
                      <div className="text-xs text-slate-400">活跃道具:</div>
                      {activePowerupsNow.map((ap, i) => {
                        const remaining = Math.max(0, Math.ceil((ap.expiresAt - Date.now()) / 1000))
                        const color = POWERUP_COLORS[ap.type]
                        return (
                          <div key={i} className="flex items-center gap-2 text-xs border rounded px-2 py-1" style={{ borderColor: color + '60' }}>
                            <span style={{ color }}>{POWERUP_LABELS[ap.type]}</span>
                            <span className="text-slate-400">{remaining}s</span>
                          </div>
                        )
                      })}
                    </div>
                  )}

                  {/* Combo */}
                  {combo >= 2 && (
                    <div className="flex items-center gap-2">
                      <span className="text-purple-400 text-sm font-bold">🔥 x{combo}</span>
                      <div className="flex-1 h-2 bg-slate-700 rounded-full overflow-hidden">
                        <div className="h-full bg-purple-500 rounded-full transition-all" style={{ width: `${(comboTimer / 30) * 100}%` }} />
                      </div>
                    </div>
                  )}

                  {/* Category Chain */}
                  {categoryChainCount >= 2 && (
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold">🔗 类别连击 x{categoryChainCount}</span>
                    </div>
                  )}

                  {/* Timer for Time Attack */}
                  {difficulty === 'timeAttack' && timeLeft > 0 && (
                    <div className="text-center">
                      <span className={`text-2xl font-bold ${timeLeft <= 10 ? 'text-red-400 animate-pulse' : timeLeft <= 20 ? 'text-amber-400' : 'text-emerald-400'}`}>
                        ⏱ {Math.ceil(timeLeft)}s
                      </span>
                    </div>
                  )}

                  {/* Collected words */}
                  <div>
                    <div className="text-xs text-slate-400 mb-1">收集的单词 ({collectedWords.length})</div>
                    <ScrollArea className="max-h-48">
                      <div className="flex flex-wrap gap-1">
                        {collectedWords.map((cw, i) => (
                          <div key={i} className="group relative">
                            <span
                              className="inline-block px-1.5 py-0.5 rounded text-xs font-medium cursor-default"
                              style={{ backgroundColor: cw.categoryColor + '20', color: cw.categoryColor, border: `1px solid ${cw.categoryColor}40` }}
                            >
                              {cw.rarity !== 'common' && (
                                <span className="mr-0.5" style={{ color: RARITY_DOT_COLORS[cw.rarity] }}>●</span>
                              )}
                              {cw.isWordOfTheDay && <span className="mr-0.5">🌟</span>}
                              {cw.word}
                              {WORD_DEFINITIONS[cw.word] && <span className="ml-0.5 opacity-50 text-[9px]">📖</span>}
                            </span>
                            {WORD_DEFINITIONS[cw.word] && (
                              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-1 px-2 py-1 bg-slate-900 border border-slate-600 rounded text-xs text-slate-200 whitespace-nowrap z-10 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                                {WORD_DEFINITIONS[cw.word]}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  </div>

                  {/* Sentence builder */}
                  {collectedWords.length > 0 && (
                    <div>
                      <div className="text-xs text-slate-400 mb-1">句子构建:</div>
                      <div className="text-sm leading-relaxed min-h-[2em]">
                        {collectedWords.map((cw, i) => (
                          <span key={i} style={{ color: cw.categoryColor }}>{cw.word} </span>
                        ))}
                      </div>
                    </div>
                  )}

                  {/* Current stats */}
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="text-slate-400">分数: <span className="text-amber-400 font-bold">{score}</span></div>
                    <div className="text-slate-400">蛇长: <span className="text-emerald-400 font-bold">{snake.length}</span></div>
                  </div>
                </TabsContent>

                <TabsContent value="stats" className="mt-3 space-y-3">
                  <div className="text-xs text-slate-400">历史最高分:</div>
                  {(['easy', 'medium', 'hard', 'timeAttack', 'daily'] as Difficulty[]).map(d => (
                    <div key={d} className="flex justify-between text-xs">
                      <span className="text-slate-400">{DIFFICULTY_CONFIG[d].emoji} {DIFFICULTY_CONFIG[d].label}</span>
                      <span className="text-amber-400 font-bold">{stats.highScores[d]}</span>
                    </div>
                  ))}
                  <Separator className="bg-slate-700" />
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div className="text-slate-400">总游戏: <span className="text-white">{stats.totalGames}</span></div>
                    <div className="text-slate-400">总单词: <span className="text-white">{stats.totalWords}</span></div>
                    <div className="text-slate-400">🔥 最高连击: <span className="text-purple-400">{stats.bestCombo}</span></div>
                    <div className="text-slate-400">最长词: <span className="text-white">{stats.longestWordEver || '-'}</span></div>
                  </div>
                  <Separator className="bg-slate-700" />
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-slate-400">段位:</span>
                    <span style={{ color: getPlayerRank(stats.totalScore).color }} className="font-bold">
                      {getPlayerRank(stats.totalScore).emoji} {getPlayerRank(stats.totalScore).name}
                    </span>
                    <span className="text-slate-500">({stats.totalScore}分)</span>
                  </div>
                  <Separator className="bg-slate-700" />
                  <div className="text-xs text-slate-400">皮肤解锁:</div>
                  {(['classic', 'ocean', 'royal', 'fire', 'rainbow', 'neon'] as SnakeSkin[]).map(s => {
                    const skinData = SNAKE_SKINS[s]
                    const unlocked = isSkinUnlocked(s)
                    return (
                      <div key={s} className="flex justify-between items-center text-xs">
                        <span className="flex items-center gap-1">
                          <span className="w-3 h-3 rounded-full inline-block" style={{ backgroundColor: unlocked ? skinData.glow : '#475569' }} />
                          {skinData.name}
                        </span>
                        <span className={unlocked ? 'text-emerald-400' : 'text-slate-500'}>
                          {unlocked ? '✓' : '🔒'}
                        </span>
                      </div>
                    )
                  })}
                </TabsContent>

                <TabsContent value="achievements" className="mt-3 space-y-2">
                  <div className="flex items-center gap-2 text-xs text-slate-400">
                    <span>成就: {stats.achievements.length}/{ACHIEVEMENTS.length}</span>
                    <Badge variant="outline" className="text-[10px] border-emerald-500/50 text-emerald-400">
                      {Math.round(stats.achievements.length / ACHIEVEMENTS.length * 100)}%
                    </Badge>
                  </div>
                  <ScrollArea className="max-h-96">
                    <div className="space-y-1.5">
                      {ACHIEVEMENTS.map(ach => {
                        const unlocked = stats.achievements.includes(ach.id)
                        const prog = (!unlocked && ach.progress) ? ach.progress(gameStateRef.current, stats) : 0
                        return (
                          <div key={ach.id} className={`flex items-center gap-2 text-xs p-1.5 rounded ${unlocked ? 'bg-emerald-500/10' : 'bg-slate-800/50'}`}>
                            <span className="text-base">{ach.emoji}</span>
                            <div className="flex-1 min-w-0">
                              <div className={unlocked ? 'text-emerald-400 font-medium' : 'text-slate-500'}>{ach.name}</div>
                              <div className="text-slate-500 text-[10px]">{ach.desc}</div>
                              {!unlocked && ach.progress && prog > 0 && (
                                <div className="mt-0.5 h-1 bg-slate-700 rounded-full overflow-hidden">
                                  <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${Math.min(1, prog) * 100}%` }} />
                                </div>
                              )}
                            </div>
                            {unlocked && <span className="text-emerald-400">✓</span>}
                          </div>
                        )
                      })}
                    </div>
                  </ScrollArea>
                </TabsContent>

                <TabsContent value="history" className="mt-3 space-y-2">
                  {stats.gameHistory.length === 0 ? (
                    <div className="text-xs text-slate-500 text-center py-4">暂无游戏记录</div>
                  ) : (
                    <ScrollArea className="max-h-96">
                      <div className="space-y-1.5">
                        {stats.gameHistory.map((entry, i) => {
                          const isTopScore = entry.score === Math.max(...stats.gameHistory.map(e => e.score))
                          return (
                            <div key={i} className={`flex items-center justify-between text-xs p-2 rounded ${isTopScore ? 'bg-amber-500/10 border border-amber-500/30' : 'bg-slate-800/50'}`}>
                              <div className="flex items-center gap-2">
                                <span>{DIFFICULTY_CONFIG[entry.difficulty].emoji}</span>
                                {isTopScore && <span>👑</span>}
                                <span className="text-slate-300">{DIFFICULTY_CONFIG[entry.difficulty].label}</span>
                              </div>
                              <div className="flex items-center gap-3">
                                <span className="text-amber-400 font-bold">{entry.score}</span>
                                <span className="text-slate-500">{entry.words}词</span>
                              </div>
                            </div>
                          )
                        })}
                      </div>
                    </ScrollArea>
                  )}
                </TabsContent>
              </Tabs>
            </CardContent>
          </Card>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-800 bg-slate-900/50 mt-auto">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <div className="flex items-center gap-3">
            <span>🐍 Word Snake v2.0</span>
            <span>•</span>
            <span>🎯 {ACHIEVEMENTS.length} 成就</span>
            <span>•</span>
            <span>🎮 5 难度</span>
            <span>•</span>
            <span>🎨 {Object.keys(SNAKE_SKINS).length} 皮肤</span>
          </div>
          <div className="flex items-center gap-3">
            <span>⚙️ {currentSettings.gridLines ? '网格' : ''} {currentSettings.trailEffect ? '拖尾' : ''} {currentSettings.particleDensity !== 'low' ? '粒子' : ''}</span>
            <span>•</span>
            <span>📅 每日挑战</span>
            <span>•</span>
            <span>🗺️ 小地图</span>
            <span>•</span>
            <span>👻 穿墙 ✂️ 缩短</span>
          </div>
        </div>
      </footer>
    </div>
  )
}
