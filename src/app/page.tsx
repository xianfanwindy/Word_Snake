'use client'

import { useState, useEffect, useCallback, useRef } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'

// Word pool for the game
const WORD_POOL = [
  'Hello', 'World', 'Apple', 'Green', 'Light', 'Dream', 'Star', 'Moon',
  'Fire', 'Wind', 'Rain', 'Snow', 'Ocean', 'River', 'Lake', 'Hill',
  'Cloud', 'Bird', 'Fish', 'Tree', 'Rose', 'Gold', 'Silver', 'Ruby',
  'Jade', 'Amber', 'Coral', 'Pearl', 'Opal', 'Ivory', 'Ebony', 'Maple',
  'Cedar', 'Birch', 'Willow', 'Pine', 'Iris', 'Lily', 'Daisy', 'Tulip',
  'Orchid', 'Lotus', 'Violet', 'Honey', 'Sugar', 'Spice', 'Mint', 'Sage',
  'Basil', 'Thyme', 'Echo', 'Nova', 'Blaze', 'Frost', 'Storm', 'Spark',
  'Glow', 'Shade', 'Dusk', 'Dawn', 'Zen', 'Aura', 'Flux', 'Pulse',
  'Prism', 'Helix', 'Orbit', 'Comet', 'Neon', 'Pixel', 'Byte', 'Code',
  'Data', 'Link', 'Mesh', 'Grid', 'Loop', 'Node', 'Path', 'Wave',
  'Edge', 'Core', 'Seed', 'Leaf', 'Bloom', 'Vine', 'Fern', 'Moss',
  'Reed', 'Shell', 'Tide', 'Cove', 'Bay', 'Peak', 'Ridge', 'Dew',
]

// Game constants
const CELL_SIZE = 24
const GRID_COLS = 22
const GRID_ROWS = 22
const CANVAS_WIDTH = GRID_COLS * CELL_SIZE
const CANVAS_HEIGHT = GRID_ROWS * CELL_SIZE
const INITIAL_SPEED = 200
const SPEED_INCREMENT = 2
const MIN_SPEED = 70

type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT'
type Position = { x: number; y: number }
type FloatingText = { text: string; x: number; y: number; age: number; color: string }

type WordItem = { word: string; position: Position; id: number }

// Color palette for word items
const WORD_COLORS = [
  '#f97316', '#eab308', '#22c55e', '#06b6d4', '#8b5cf6',
  '#ec4899', '#f43f5e', '#14b8a6', '#a855f7', '#6366f1',
]

function getRandomWord(): string {
  return WORD_POOL[Math.floor(Math.random() * WORD_POOL.length)]
}

function getRandomPosition(snake: Position[], existingWords: WordItem[]): Position {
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
      existingWords.some(w => w.position.x === pos.x && w.position.y === pos.y))
  )
  return pos
}

// Game state type for the ref-based approach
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
  gameTime: number
}

export default function SnakeWordGame() {
  // Ref-based game state (source of truth)
  const gameStateRef = useRef<GameState>({
    snake: [{ x: 5, y: 11 }],
    words: [],
    collectedWords: [],
    direction: 'RIGHT',
    nextDirection: 'RIGHT',
    score: 0,
    speed: INITIAL_SPEED,
    isPlaying: false,
    isGameOver: false,
    isPaused: false,
    highScore: 0,
    wordIdCounter: 0,
    floatingTexts: [],
    gameTime: 0,
  })

  const gameLoopRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const animFrameRef = useRef<number>(0)

  // React state for rendering (synced from ref)
  const [renderState, setRenderState] = useState({
    snake: [{ x: 5, y: 11 }] as Position[],
    words: [] as WordItem[],
    collectedWords: [] as string[],
    score: 0,
    isPlaying: false,
    isGameOver: false,
    isPaused: false,
    highScore: 0,
    speed: INITIAL_SPEED,
  })

  // Sync ref state to React state for rendering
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
    })
  }, [])

  // Spawn a new word
  const spawnWord = useCallback((snake: Position[], existingWords: WordItem[]): WordItem => {
    const gs = gameStateRef.current
    const id = ++gs.wordIdCounter
    const position = getRandomPosition(snake, existingWords)
    const word = getRandomWord()
    return { word, position, id }
  }, [])

  // Initialize / reset game
  const initGame = useCallback(() => {
    const gs = gameStateRef.current
    // Save high score before resetting
    gs.highScore = Math.max(gs.highScore, gs.score)

    const initialSnake = [
      { x: 5, y: 11 },
      { x: 4, y: 11 },
      { x: 3, y: 11 },
    ]
    const wordList: WordItem[] = []
    for (let i = 0; i < 3; i++) {
      wordList.push(spawnWord(initialSnake, wordList))
    }

    gs.snake = initialSnake
    gs.words = wordList
    gs.collectedWords = []
    gs.direction = 'RIGHT'
    gs.nextDirection = 'RIGHT'
    gs.score = 0
    gs.speed = INITIAL_SPEED
    gs.isGameOver = false
    gs.isPaused = false
    gs.floatingTexts = []
    gs.gameTime = 0
  }, [spawnWord])

  // Draw game on canvas
  const drawGame = useCallback(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const gs = gameStateRef.current

    // Clear canvas
    ctx.fillStyle = '#0f172a'
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

    // Draw subtle grid
    ctx.strokeStyle = 'rgba(51, 65, 85, 0.3)'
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

      // Glow effect
      ctx.shadowColor = color
      ctx.shadowBlur = 8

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

    // Draw snake
    const snake = gs.snake
    snake.forEach((segment, index) => {
      const px = segment.x * CELL_SIZE
      const py = segment.y * CELL_SIZE

      if (index === 0) {
        // Head with gradient
        const gradient = ctx.createRadialGradient(
          px + CELL_SIZE / 2, py + CELL_SIZE / 2, 2,
          px + CELL_SIZE / 2, py + CELL_SIZE / 2, CELL_SIZE / 2
        )
        gradient.addColorStop(0, '#4ade80')
        gradient.addColorStop(1, '#16a34a')
        ctx.fillStyle = gradient
        ctx.beginPath()
        ctx.roundRect(px + 1, py + 1, CELL_SIZE - 2, CELL_SIZE - 2, 6)
        ctx.fill()

        // Eyes
        ctx.fillStyle = '#ffffff'
        const dir = gs.direction
        let eye1x = px + CELL_SIZE / 2
        let eye1y = py + CELL_SIZE / 2
        let eye2x = px + CELL_SIZE / 2
        let eye2y = py + CELL_SIZE / 2

        if (dir === 'UP') { eye1x -= 4; eye2x += 4; eye1y -= 4; eye2y -= 4; }
        if (dir === 'DOWN') { eye1x -= 4; eye2x += 4; eye1y += 4; eye2y += 4; }
        if (dir === 'LEFT') { eye1x -= 4; eye2x -= 4; eye1y -= 4; eye2y += 4; }
        if (dir === 'RIGHT') { eye1x += 4; eye2x += 4; eye1y -= 4; eye2y += 4; }

        ctx.beginPath()
        ctx.arc(eye1x, eye1y, 3, 0, Math.PI * 2)
        ctx.fill()
        ctx.beginPath()
        ctx.arc(eye2x, eye2y, 3, 0, Math.PI * 2)
        ctx.fill()

        // Pupils
        ctx.fillStyle = '#0f172a'
        const pupilOffsetX = dir === 'RIGHT' ? 1 : dir === 'LEFT' ? -1 : 0
        const pupilOffsetY = dir === 'DOWN' ? 1 : dir === 'UP' ? -1 : 0
        ctx.beginPath()
        ctx.arc(eye1x + pupilOffsetX, eye1y + pupilOffsetY, 1.5, 0, Math.PI * 2)
        ctx.fill()
        ctx.beginPath()
        ctx.arc(eye2x + pupilOffsetX, eye2y + pupilOffsetY, 1.5, 0, Math.PI * 2)
        ctx.fill()
      } else {
        // Body segments with color gradient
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

    // Draw floating score texts
    gs.floatingTexts = gs.floatingTexts.filter(ft => ft.age < 60)
    gs.floatingTexts.forEach(ft => {
      ft.age += 1
      ft.y -= 0.8
      const alpha = Math.max(0, 1 - ft.age / 60)
      ctx.fillStyle = ft.color + Math.round(alpha * 255).toString(16).padStart(2, '0')
      ctx.font = 'bold 14px "Geist Sans", sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(ft.text, ft.x, ft.y)
    })

    // Draw score on canvas (top-left corner)
    if (gs.isPlaying || gs.isGameOver) {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.5)'
      ctx.beginPath()
      ctx.roundRect(8, 8, 100, 28, 6)
      ctx.fill()
      ctx.fillStyle = '#eab308'
      ctx.font = 'bold 14px "Geist Sans", sans-serif'
      ctx.textAlign = 'left'
      ctx.textBaseline = 'middle'
      ctx.fillText(`⭐ ${gs.score}`, 16, 22)
    }
  }, [])

  // Game step - all state changes in one place (ref-based)
  const gameStep = useCallback(() => {
    const gs = gameStateRef.current

    if (!gs.isPlaying || gs.isPaused || gs.isGameOver) return

    // Apply direction
    gs.direction = gs.nextDirection

    const head = { ...gs.snake[0] }
    switch (gs.direction) {
      case 'UP': head.y -= 1; break
      case 'DOWN': head.y += 1; break
      case 'LEFT': head.x -= 1; break
      case 'RIGHT': head.x += 1; break
    }

    // Wall collision
    if (head.x < 0 || head.x >= GRID_COLS || head.y < 0 || head.y >= GRID_ROWS) {
      gs.isPlaying = false
      gs.isGameOver = true
      gs.highScore = Math.max(gs.highScore, gs.score)
      syncToRender()
      return
    }

    // Self collision
    if (gs.snake.some(s => s.x === head.x && s.y === head.y)) {
      gs.isPlaying = false
      gs.isGameOver = true
      gs.highScore = Math.max(gs.highScore, gs.score)
      syncToRender()
      return
    }

    // Add new head
    const newSnake = [head, ...gs.snake]

    // Check word collision
    const eatenWordIndex = gs.words.findIndex(
      w => w.position.x === head.x && w.position.y === head.y
    )

    if (eatenWordIndex >= 0) {
      const eatenWord = gs.words[eatenWordIndex]
      // Collect word and increase score
      gs.collectedWords = [...gs.collectedWords, eatenWord.word]
      const points = eatenWord.word.length * 10
      gs.score += points
      gs.speed = Math.max(gs.speed - SPEED_INCREMENT, MIN_SPEED)

      // Add floating score text
      gs.floatingTexts.push({
        text: `+${points} ${eatenWord.word}`,
        x: head.x * CELL_SIZE + CELL_SIZE / 2,
        y: head.y * CELL_SIZE,
        age: 0,
        color: WORD_COLORS[gs.words.indexOf(eatenWord) % WORD_COLORS.length],
      })

      // Remove eaten word and spawn new one
      const remaining = gs.words.filter((_, i) => i !== eatenWordIndex)
      const newWord = spawnWord(newSnake, remaining)
      gs.words = [...remaining, newWord]
      gs.snake = newSnake // Snake grows (no pop)
    } else {
      // No word eaten, remove tail
      newSnake.pop()
      gs.snake = newSnake
    }

    syncToRender()
  }, [spawnWord, syncToRender])

  // Render loop using requestAnimationFrame for smooth canvas drawing
  useEffect(() => {
    let running = true
    const render = () => {
      if (!running) return
      drawGame()
      animFrameRef.current = requestAnimationFrame(render)
    }
    animFrameRef.current = requestAnimationFrame(render)
    return () => {
      running = false
      cancelAnimationFrame(animFrameRef.current)
    }
  }, [drawGame])

  // Game loop using setTimeout (for game tick speed)
  useEffect(() => {
    const tick = () => {
      if (gameStateRef.current.isPlaying &&
          !gameStateRef.current.isPaused &&
          !gameStateRef.current.isGameOver) {
        gameStep()
        gameLoopRef.current = setTimeout(tick, gameStateRef.current.speed)
      } else {
        gameLoopRef.current = null
      }
    }

    // Watch for isPlaying changes
    const interval = setInterval(() => {
      const gs = gameStateRef.current
      if (gs.isPlaying && !gs.isPaused && !gs.isGameOver && !gameLoopRef.current) {
        gameLoopRef.current = setTimeout(tick, gs.speed)
      }
    }, 100)

    return () => {
      clearInterval(interval)
      if (gameLoopRef.current) {
        clearTimeout(gameLoopRef.current)
        gameLoopRef.current = null
      }
    }
  }, [gameStep])

  // Countdown state
  const [countdown, setCountdown] = useState(0)
  const countdownRef = useRef<ReturnType<typeof setInterval> | null>(null)

  const startGame = useCallback(() => {
    // Clear any existing countdown
    if (countdownRef.current) {
      clearInterval(countdownRef.current)
      countdownRef.current = null
    }
    initGame()
    syncToRender()
    // Start countdown
    setCountdown(3)
    let count = 3
    countdownRef.current = setInterval(() => {
      count -= 1
      if (count <= 0) {
        if (countdownRef.current) clearInterval(countdownRef.current)
        countdownRef.current = null
        setCountdown(0)
        gameStateRef.current.isPlaying = true
        syncToRender()
      } else {
        setCountdown(count)
      }
    }, 800)
  }, [initGame, syncToRender])

  // Keyboard controls
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'w', 'a', 's', 'd', ' '].includes(e.key)) {
        e.preventDefault()
      }

      const gs = gameStateRef.current

      if (e.key === ' ') {
        if (gs.isGameOver || !gs.isPlaying) {
          startGame()
          return
        } else {
          gs.isPaused = !gs.isPaused
          if (!gs.isPaused) {
            // Resume game loop
            if (gameLoopRef.current) clearTimeout(gameLoopRef.current)
            gameLoopRef.current = null
          }
          syncToRender()
        }
        return
      }

      const current = gs.direction
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          if (current !== 'DOWN') gs.nextDirection = 'UP'
          break
        case 'ArrowDown':
        case 's':
        case 'S':
          if (current !== 'UP') gs.nextDirection = 'DOWN'
          break
        case 'ArrowLeft':
        case 'a':
        case 'A':
          if (current !== 'RIGHT') gs.nextDirection = 'LEFT'
          break
        case 'ArrowRight':
        case 'd':
        case 'D':
          if (current !== 'LEFT') gs.nextDirection = 'RIGHT'
          break
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [initGame, syncToRender, startGame])

  // Touch controls
  const touchStartRef = useRef<{ x: number; y: number } | null>(null)

  const handleTouchStart = useCallback((e: React.TouchEvent) => {
    const touch = e.touches[0]
    touchStartRef.current = { x: touch.clientX, y: touch.clientY }
  }, [])

  const handleTouchEnd = useCallback((e: React.TouchEvent) => {
    if (!touchStartRef.current) return
    const touch = e.changedTouches[0]
    const dx = touch.clientX - touchStartRef.current.x
    const dy = touch.clientY - touchStartRef.current.y
    const minSwipe = 20

    if (Math.abs(dx) < minSwipe && Math.abs(dy) < minSwipe) return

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

  // D-pad button handler
  const handleDirectionButton = (dir: Direction) => {
    const gs = gameStateRef.current
    const current = gs.direction
    if (dir === 'UP' && current !== 'DOWN') gs.nextDirection = 'UP'
    if (dir === 'DOWN' && current !== 'UP') gs.nextDirection = 'DOWN'
    if (dir === 'LEFT' && current !== 'RIGHT') gs.nextDirection = 'LEFT'
    if (dir === 'RIGHT' && current !== 'LEFT') gs.nextDirection = 'RIGHT'
  }

  const { snake, words, collectedWords, score, isPlaying, isGameOver, isPaused, highScore, speed } = renderState
  const displayHighScore = Math.max(highScore, score)

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950 text-white">
      {/* Header */}
      <header className="border-b border-slate-700/50 bg-slate-900/80 backdrop-blur-sm">
        <div className="max-w-7xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center">
              <span className="text-lg font-bold">🐍</span>
            </div>
            <h1 className="text-xl font-bold tracking-tight">
              Word <span className="text-emerald-400">Snake</span>
            </h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="border-emerald-500/50 text-emerald-400">
                🏆 最高: {displayHighScore}
              </Badge>
              <Badge variant="outline" className="border-amber-500/50 text-amber-400">
                ⭐ 分数: {score}
              </Badge>
            </div>
          </div>
        </div>
      </header>

      {/* Main content */}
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

                {/* Countdown overlay */}
                {countdown > 0 && !isGameOver && (
                  <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm rounded-lg flex flex-col items-center justify-center gap-4">
                    <div className="text-8xl font-black text-emerald-400 animate-pulse">{countdown}</div>
                    <p className="text-slate-300 text-sm">准备开始...</p>
                  </div>
                )}

                {/* Start screen overlay */}
                {!isPlaying && !isGameOver && countdown === 0 && (
                  <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm rounded-lg flex flex-col items-center justify-center gap-4">
                    <div className="text-6xl mb-2">🐍</div>
                    <h2 className="text-2xl font-bold text-emerald-400">Word Snake</h2>
                    <p className="text-slate-300 text-sm text-center max-w-[250px]">
                      控制蛇吃掉单词，收集它们！<br />
                      用方向键或 WASD 控制方向
                    </p>
                    <Button
                      onClick={startGame}
                      size="lg"
                      className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-8"
                    >
                      开始游戏
                    </Button>
                  </div>
                )}

                {/* Paused overlay */}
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

                {/* Game Over overlay */}
                {isGameOver && (
                  <div className="absolute inset-0 bg-slate-900/80 backdrop-blur-sm rounded-lg flex flex-col items-center justify-center gap-3">
                    <div className="text-5xl">💀</div>
                    <h2 className="text-2xl font-bold text-red-400">游戏结束</h2>
                    <div className="text-center">
                      <p className="text-slate-300">最终分数</p>
                      <p className="text-4xl font-bold text-emerald-400">{score}</p>
                      <div className="flex items-center justify-center gap-4 mt-2">
                        <div className="text-center">
                          <p className="text-2xl font-bold text-amber-400">{collectedWords.length}</p>
                          <p className="text-xs text-slate-400">单词</p>
                        </div>
                        <div className="w-px h-8 bg-slate-600" />
                        <div className="text-center">
                          <p className="text-2xl font-bold text-emerald-400">{snake.length}</p>
                          <p className="text-xs text-slate-400">长度</p>
                        </div>
                      </div>
                      {collectedWords.length > 0 && (
                        <p className="text-xs text-slate-500 mt-2 max-w-[200px] mx-auto truncate">
                          {collectedWords.join(' ')}
                        </p>
                      )}
                    </div>
                    <Button
                      onClick={startGame}
                      size="lg"
                      className="bg-emerald-600 hover:bg-emerald-500 text-white font-bold px-8"
                    >
                      再来一次
                    </Button>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          {/* Mobile D-pad controls */}
          <div className="flex flex-col items-center gap-1 lg:hidden">
            <Button
              variant="outline"
              size="icon"
              className="w-14 h-14 border-slate-600 text-slate-300 hover:bg-slate-700 text-xl"
              onClick={() => handleDirectionButton('UP')}
              aria-label="上"
            >
              ↑
            </Button>
            <div className="flex gap-1">
              <Button
                variant="outline"
                size="icon"
                className="w-14 h-14 border-slate-600 text-slate-300 hover:bg-slate-700 text-xl"
                onClick={() => handleDirectionButton('LEFT')}
                aria-label="左"
              >
                ←
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="w-14 h-14 border-slate-600 text-slate-300 hover:bg-slate-700 text-xl"
                onClick={() => handleDirectionButton('DOWN')}
                aria-label="下"
              >
                ↓
              </Button>
              <Button
                variant="outline"
                size="icon"
                className="w-14 h-14 border-slate-600 text-slate-300 hover:bg-slate-700 text-xl"
                onClick={() => handleDirectionButton('RIGHT')}
                aria-label="右"
              >
                →
              </Button>
            </div>
          </div>

          {/* Desktop controls */}
          <div className="hidden lg:flex gap-3 items-center">
            {isPlaying && !isGameOver && (
              <Button
                onClick={() => {
                  gameStateRef.current.isPaused = !gameStateRef.current.isPaused
                  if (!gameStateRef.current.isPaused) {
                    if (gameLoopRef.current) clearTimeout(gameLoopRef.current)
                    gameLoopRef.current = null
                  }
                  syncToRender()
                }}
                variant="outline"
                className="border-slate-600 text-slate-300 hover:bg-slate-700"
              >
                {isPaused ? '▶ 继续' : '⏸ 暂停'}
              </Button>
            )}
            <div className="flex items-center gap-4 text-xs text-slate-500">
              <span>🎮 方向键 / WASD 移动</span>
              <span>⏸ 空格键 暂停/继续</span>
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
                <Badge className="ml-auto bg-emerald-600 text-white">
                  {collectedWords.length}
                </Badge>
              </CardTitle>
            </CardHeader>
            <Separator className="bg-slate-700/50" />
            <CardContent className="pt-4">
              {collectedWords.length === 0 ? (
                <div className="text-center py-8 text-slate-500">
                  <div className="text-4xl mb-2">🫙</div>
                  <p className="text-sm">还没有收集到单词</p>
                  <p className="text-xs mt-1">吃掉蛇路上的单词吧！</p>
                </div>
              ) : (
                <ScrollArea className="h-[400px] lg:h-[500px]">
                  <div className="flex flex-wrap gap-2">
                    {collectedWords.map((word, index) => (
                      <div
                        key={`${word}-${index}`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-medium transition-all duration-200 hover:scale-105"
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
                    <div className="bg-slate-900/50 rounded-lg p-3 border border-slate-700/30">
                      <p className="text-sm text-slate-300 leading-relaxed">
                        {collectedWords.map((word, i) => (
                          <span
                            key={i}
                            style={{ color: WORD_COLORS[i % WORD_COLORS.length] }}
                          >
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
                      <span className="text-amber-400 font-bold">
                        {(1000 / speed).toFixed(1)} 格/秒
                      </span>
                    </div>
                  </div>
                </>
              )}
            </CardContent>
          </Card>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-slate-700/50 bg-slate-900/80 backdrop-blur-sm mt-auto">
        <div className="max-w-7xl mx-auto px-4 py-3 text-center text-sm text-slate-500">
          Word Snake — 用蛇吃单词，收集它们！ | 方向键/WASD 控制方向 | 空格键暂停
        </div>
      </footer>
    </div>
  )
}
