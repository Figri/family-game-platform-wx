import { useCallback, useEffect, useRef, useState } from 'react'
import { View, Text, Canvas } from '@tarojs/components'
import { useLoad, useReady } from '@tarojs/taro'
import Taro from '@tarojs/taro'

import {
  type SnakeGameState,
  type GameMode,
  type Direction,
  createInitialState,
  updateGame,
  changeDirection,
  togglePause,
  getGameSpeed,
  addLeaderboardEntry,
} from '../../../lib/games/snake'

import { useThemeStore } from '../../../stores/theme'
import { useElderlyStore } from '../../../stores/elderly'

import './index.scss'

const CANVAS_ID = 'snakeCanvas'
const GRID_SIZE = 20

export default function SnakeGamePage() {
  const { darkMode } = useThemeStore()
  const { enabled: elderlyEnabled } = useElderlyStore()

  const [mode, setMode] = useState<GameMode>('single')
  const [renderTick, setRenderTick] = useState(0)
  const [canvasReady, setCanvasReady] = useState(false)

  const stateRef = useRef<SnakeGameState>(createInitialState('single'))
  const gameLoopRef = useRef<any>(null)
  const lastStateRef = useRef<SnakeGameState | null>(null)
  const canvasRef = useRef<{
    canvas?: HTMLCanvasElement
    ctx?: CanvasRenderingContext2D
    width: number
    height: number
    cellSize: number
    dpr: number
  }>({ width: 0, height: 0, cellSize: 0, dpr: 1 })

  // Read route params
  useLoad(() => {
    const instance = Taro.getCurrentInstance()
    const params = instance.router?.params || {}
    const m = params.mode === 'duo' ? 'duo' : 'single'
    setMode(m)
    const initialState = createInitialState(m)
    stateRef.current = initialState
    lastStateRef.current = null
    setRenderTick((t) => t + 1)
  })

  // Init canvas
  useReady(() => {
    initCanvas()
  })

  const initCanvas = () => {
    const sysInfo = Taro.getSystemInfoSync()
    const dpr = sysInfo.pixelRatio || 1
    const query = Taro.createSelectorQuery()
    query
      .select(`#${CANVAS_ID}`)
      .fields({ node: true, size: true })
      .exec((res) => {
        if (!res || !res[0] || !res[0].node) {
          console.warn('Canvas node not found')
          return
        }
        const canvas = res[0].node as HTMLCanvasElement
        const width = res[0].width
        const height = res[0].height

        canvas.width = width * dpr
        canvas.height = height * dpr

        const ctx = canvas.getContext('2d') as CanvasRenderingContext2D
        ctx.scale(dpr, dpr)

        const cellSize = width / GRID_SIZE

        canvasRef.current = {
          canvas,
          ctx,
          width,
          height,
          cellSize,
          dpr,
        }

        setCanvasReady(true)
        drawGame(ctx, stateRef.current, width, cellSize, darkMode)
      })
  }

  const drawGame = (
    ctx: CanvasRenderingContext2D,
    state: SnakeGameState,
    canvasWidth: number,
    cellSize: number,
    isDark: boolean
  ) => {
    const actualSize = canvasWidth

    // Clear
    ctx.clearRect(0, 0, actualSize, actualSize)

    // Background
    ctx.fillStyle = isDark ? '#1f2937' : '#ffffff'
    ctx.fillRect(0, 0, actualSize, actualSize)

    // Grid lines
    ctx.strokeStyle = isDark ? '#374151' : '#e5e7eb'
    ctx.lineWidth = 0.5
    for (let i = 0; i <= state.gridSize; i++) {
      ctx.beginPath()
      ctx.moveTo(i * cellSize, 0)
      ctx.lineTo(i * cellSize, actualSize)
      ctx.stroke()
      ctx.beginPath()
      ctx.moveTo(0, i * cellSize)
      ctx.lineTo(actualSize, i * cellSize)
      ctx.stroke()
    }

    // Food
    const food = state.food.position
    ctx.fillStyle = '#ef4444'
    ctx.beginPath()
    const fx = food.x * cellSize + cellSize / 2
    const fy = food.y * cellSize + cellSize / 2
    const fr = cellSize * 0.35
    ctx.arc(fx, fy, fr, 0, Math.PI * 2)
    ctx.fill()

    // Snakes
    const snakeColors = ['#22c55e', '#3b82f6']
    const snakeHeadColors = ['#16a34a', '#2563eb']

    state.snakes.forEach((snake, si) => {
      if (!snake.alive && snake.body.length === 0) return
      const color = snakeColors[si % snakeColors.length]
      const headColor = snakeHeadColors[si % snakeHeadColors.length]

      snake.body.forEach((seg, i) => {
        const x = seg.x * cellSize
        const y = seg.y * cellSize
        const padding = 1
        const size = cellSize - padding * 2

        ctx.fillStyle = i === 0 ? headColor : color
        ctx.fillRect(x + padding, y + padding, size, size)

        // Eyes on head
        if (i === 0 && snake.alive) {
          ctx.fillStyle = '#ffffff'
          const eyeSize = Math.max(2, cellSize * 0.15)
          const eyeOffset = cellSize * 0.25
          ctx.beginPath()
          ctx.arc(x + eyeOffset, y + eyeOffset, eyeSize, 0, Math.PI * 2)
          ctx.arc(x + cellSize - eyeOffset, y + eyeOffset, eyeSize, 0, Math.PI * 2)
          ctx.fill()
        }
      })
    })
  }

  const forceRender = useCallback(() => {
    setRenderTick((t) => t + 1)
  }, [])

  // Draw on state change
  useEffect(() => {
    const c = canvasRef.current
    if (!c.ctx || !canvasReady) return
    drawGame(c.ctx, stateRef.current, c.width, c.cellSize, darkMode)
  }, [renderTick, canvasReady, darkMode])

  const startGameLoop = useCallback(() => {
    if (gameLoopRef.current) {
      clearTimeout(gameLoopRef.current)
    }

    const scheduleNext = () => {
      const state = stateRef.current
      if (state.status !== 'running') return

      const newState = updateGame(state)
      stateRef.current = newState
      forceRender()

      // Check game over and save score
      if (newState.status === 'over' && lastStateRef.current?.status !== 'over') {
        if (mode === 'single') {
          const score = newState.snakes[0]?.score ?? 0
          addLeaderboardEntry({
            score,
            date: new Date().toISOString(),
            mode: 'single',
          })
        } else {
          newState.snakes.forEach((snake) => {
            addLeaderboardEntry({
              score: snake.score,
              date: new Date().toISOString(),
              mode: 'duo',
            })
          })
        }

        // Show game over modal
        let title = '游戏结束'
        let content = ''
        if (mode === 'single') {
          content = `得分: ${newState.snakes[0]?.score ?? 0}`
        } else {
          if (newState.winner === 0) {
            content = '玩家1 获胜！'
          } else if (newState.winner === 1) {
            content = '玩家2 获胜！'
          } else {
            content = '平局！'
          }
        }
        Taro.showModal({
          title,
          content,
          showCancel: false,
          confirmText: '确定',
        })
      }
      lastStateRef.current = newState

      if (newState.status === 'running') {
        const speed = getGameSpeed(newState)
        gameLoopRef.current = setTimeout(scheduleNext, speed)
      }
    }

    const speed = getGameSpeed(stateRef.current)
    gameLoopRef.current = setTimeout(scheduleNext, speed)
  }, [forceRender, mode])

  const stopGameLoop = useCallback(() => {
    if (gameLoopRef.current) {
      clearTimeout(gameLoopRef.current)
      gameLoopRef.current = null
    }
  }, [])

  const handleStart = useCallback(() => {
    const state = stateRef.current
    if (state.status === 'idle' || state.status === 'paused') {
      const newState = togglePause(state)
      stateRef.current = newState
      forceRender()
      if (newState.status === 'running') {
        startGameLoop()
      }
    }
  }, [forceRender, startGameLoop])

  const handlePause = useCallback(() => {
    const state = stateRef.current
    if (state.status === 'running') {
      const newState = togglePause(state)
      stateRef.current = newState
      stopGameLoop()
      forceRender()
    } else if (state.status === 'paused') {
      const newState = togglePause(state)
      stateRef.current = newState
      forceRender()
      startGameLoop()
    }
  }, [forceRender, startGameLoop, stopGameLoop])

  const handleRestart = useCallback(() => {
    stopGameLoop()
    const newState = createInitialState(mode)
    stateRef.current = newState
    lastStateRef.current = null
    forceRender()
    // Auto start after a short delay
    setTimeout(() => {
      const started = togglePause(stateRef.current)
      stateRef.current = started
      forceRender()
      startGameLoop()
    }, 300)
  }, [forceRender, mode, startGameLoop, stopGameLoop])

  const handleDirection = useCallback(
    (snakeIndex: number, direction: Direction) => {
      const state = stateRef.current
      if (state.status !== 'running') return
      const newState = changeDirection(state, snakeIndex, direction)
      stateRef.current = newState
      forceRender()
    },
    [forceRender]
  )

  const handleBackToMenu = useCallback(() => {
    stopGameLoop()
    Taro.navigateBack({ delta: 1 })
  }, [stopGameLoop])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopGameLoop()
    }
  }, [stopGameLoop])

  const state = stateRef.current
  const isGameOver = state.status === 'over'
  const isPaused = state.status === 'paused'
  const isIdle = state.status === 'idle'

  const rootClass = `${darkMode ? 'dark-mode' : ''} ${elderlyEnabled ? 'elderly-mode' : ''}`

  return (
    <View className={`snake-game ${rootClass}`}>
      {/* Score Board */}
      <View className='score-bar'>
        {mode === 'single' ? (
          <Text className='score-text'>得分: {state.snakes[0]?.score ?? 0}</Text>
        ) : (
          <View className='score-row'>
            <Text className='score-p1'>玩家1: {state.snakes[0]?.score ?? 0}</Text>
            <Text className='score-p2'>玩家2: {state.snakes[1]?.score ?? 0}</Text>
          </View>
        )}
        {isPaused && <Text className='paused-text'>已暂停</Text>}
      </View>

      {/* Canvas */}
      <View className='canvas-container'>
        <Canvas
          type='2d'
          id={CANVAS_ID}
          className='snake-canvas'
          style={{ width: '100%', height: '100%' }}
        />

        {/* Overlay for idle / paused / game over */}
        {(isIdle || isPaused || isGameOver) && (
          <View className='canvas-overlay'>
            {isIdle && (
              <>
                <Text className='overlay-title'>准备开始</Text>
                <View className='overlay-btn primary' onClick={handleStart}>
                  <Text className='overlay-btn-text'>开始游戏</Text>
                </View>
              </>
            )}
            {isPaused && (
              <>
                <Text className='overlay-title'>游戏暂停</Text>
                <View className='overlay-btn primary' onClick={handlePause}>
                  <Text className='overlay-btn-text'>继续游戏</Text>
                </View>
              </>
            )}
            {isGameOver && (
              <>
                <Text className='overlay-title'>游戏结束</Text>
                {mode === 'duo' && (
                  <Text className='overlay-subtitle'>
                    {state.winner === 0
                      ? '玩家1 获胜！'
                      : state.winner === 1
                      ? '玩家2 获胜！'
                      : '平局！'}
                  </Text>
                )}
                <View className='overlay-btn primary' onClick={handleRestart}>
                  <Text className='overlay-btn-text'>重新开始</Text>
                </View>
                <View className='overlay-btn ghost' onClick={handleBackToMenu}>
                  <Text className='overlay-btn-text'>返回菜单</Text>
                </View>
              </>
            )}
          </View>
        )}
      </View>

      {/* Control Buttons */}
      <View className='control-bar'>
        <View
          className={`control-btn ${isIdle || isGameOver ? 'control-btn-disabled' : ''}`}
          onClick={!(isIdle || isGameOver) ? handlePause : undefined}
        >
          <Text className='control-btn-text'>{isPaused ? '继续' : '暂停'}</Text>
        </View>
        <View className='control-btn' onClick={handleRestart}>
          <Text className='control-btn-text'>重新开始</Text>
        </View>
      </View>

      {/* Touch Controls */}
      <View className='touch-controls'>
        {mode === 'single' ? (
          <View className='dpad-grid'>
            <View />
            <View className='dpad-btn' onClick={() => handleDirection(0, 'UP')}>
              <Text className='dpad-btn-text'>上</Text>
            </View>
            <View />
            <View className='dpad-btn' onClick={() => handleDirection(0, 'LEFT')}>
              <Text className='dpad-btn-text'>左</Text>
            </View>
            <View className='dpad-btn' onClick={() => handleDirection(0, 'DOWN')}>
              <Text className='dpad-btn-text'>下</Text>
            </View>
            <View className='dpad-btn' onClick={() => handleDirection(0, 'RIGHT')}>
              <Text className='dpad-btn-text'>右</Text>
            </View>
          </View>
        ) : (
          <View className='dpad-duo'>
            <View className='dpad-group'>
              <Text className='dpad-label p1'>玩家1</Text>
              <View className='dpad-grid'>
                <View />
                <View className='dpad-btn p1' onClick={() => handleDirection(0, 'UP')}>
                  <Text className='dpad-btn-text'>上</Text>
                </View>
                <View />
                <View className='dpad-btn p1' onClick={() => handleDirection(0, 'LEFT')}>
                  <Text className='dpad-btn-text'>左</Text>
                </View>
                <View className='dpad-btn p1' onClick={() => handleDirection(0, 'DOWN')}>
                  <Text className='dpad-btn-text'>下</Text>
                </View>
                <View className='dpad-btn p1' onClick={() => handleDirection(0, 'RIGHT')}>
                  <Text className='dpad-btn-text'>右</Text>
                </View>
              </View>
            </View>
            <View className='dpad-group'>
              <Text className='dpad-label p2'>玩家2</Text>
              <View className='dpad-grid'>
                <View />
                <View className='dpad-btn p2' onClick={() => handleDirection(1, 'UP')}>
                  <Text className='dpad-btn-text'>上</Text>
                </View>
                <View />
                <View className='dpad-btn p2' onClick={() => handleDirection(1, 'LEFT')}>
                  <Text className='dpad-btn-text'>左</Text>
                </View>
                <View className='dpad-btn p2' onClick={() => handleDirection(1, 'DOWN')}>
                  <Text className='dpad-btn-text'>下</Text>
                </View>
                <View className='dpad-btn p2' onClick={() => handleDirection(1, 'RIGHT')}>
                  <Text className='dpad-btn-text'>右</Text>
                </View>
              </View>
            </View>
          </View>
        )}
      </View>

      <View className='back-btn' onClick={handleBackToMenu}>
        <Text className='back-btn-text'>← 返回菜单</Text>
      </View>
    </View>
  )
}
