import { useCallback, useEffect, useRef, useState } from 'react'
import { View, Text, Canvas } from '@tarojs/components'
import { useLoad, useReady } from '@tarojs/taro'
import Taro from '@tarojs/taro'

import {
  type TetrisGameState,
  type GameMode,
  type PlayerState,
  type Tetromino,
  type TetrominoType,
  createInitialState,
  movePiece,
  rotatePiece,
  hardDrop,
  togglePause,
  getDropInterval,
  getGhostPosition,
  BOARD_WIDTH,
  BOARD_HEIGHT,
  TETROMINO_SHAPES,
  TETROMINO_COLORS,
} from '../../../lib/games/tetris'

import { useThemeStore } from '../../../stores/theme'
import { useElderlyStore } from '../../../stores/elderly'

import './index.scss'

// Drawing functions
function drawCell(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  color: string,
  cellSize: number,
  isGhost: boolean
) {
  const px = x * cellSize
  const py = y * cellSize
  const padding = 1
  const size = cellSize - padding * 2

  if (isGhost) {
    ctx.globalAlpha = 0.3
  }

  ctx.fillStyle = color
  ctx.fillRect(px + padding, py + padding, size, size)

  // Bevel effect
  ctx.globalAlpha = isGhost ? 0.15 : 0.3
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(px + padding, py + padding, size, 2)
  ctx.fillRect(px + padding, py + padding, 2, size)

  ctx.globalAlpha = isGhost ? 0.15 : 0.2
  ctx.fillStyle = '#000000'
  ctx.fillRect(px + padding, py + size - 2 + padding, size, 2)
  ctx.fillRect(px + size - 2 + padding, py + padding, 2, size)

  ctx.globalAlpha = 1
}

function drawPiece(
  ctx: CanvasRenderingContext2D,
  piece: Tetromino,
  offsetX: number,
  offsetY: number,
  cellSize: number,
  isGhost: boolean
) {
  for (let y = 0; y < piece.shape.length; y++) {
    for (let x = 0; x < piece.shape[y].length; x++) {
      if (piece.shape[y][x]) {
        const boardX = offsetX + x
        const boardY = offsetY + y
        if (boardY >= 0 && boardY < BOARD_HEIGHT && boardX >= 0 && boardX < BOARD_WIDTH) {
          drawCell(ctx, boardX, boardY, piece.color, cellSize, isGhost)
        }
      }
    }
  }
}

function drawBoard(
  ctx: CanvasRenderingContext2D,
  player: PlayerState,
  width: number,
  isDark: boolean
) {
  const cellSize = width / BOARD_WIDTH
  const height = cellSize * BOARD_HEIGHT

  ctx.clearRect(0, 0, width, height)

  // Background
  ctx.fillStyle = isDark ? '#1f2937' : '#ffffff'
  ctx.fillRect(0, 0, width, height)

  // Grid lines
  ctx.strokeStyle = isDark ? '#374151' : '#e5e7eb'
  ctx.lineWidth = 0.5
  for (let i = 0; i <= BOARD_WIDTH; i++) {
    ctx.beginPath()
    ctx.moveTo(i * cellSize, 0)
    ctx.lineTo(i * cellSize, height)
    ctx.stroke()
  }
  for (let i = 0; i <= BOARD_HEIGHT; i++) {
    ctx.beginPath()
    ctx.moveTo(0, i * cellSize)
    ctx.lineTo(width, i * cellSize)
    ctx.stroke()
  }

  // Draw locked cells
  for (let y = 0; y < BOARD_HEIGHT; y++) {
    for (let x = 0; x < BOARD_WIDTH; x++) {
      const color = player.board[y][x]
      if (color) {
        drawCell(ctx, x, y, color, cellSize, false)
      }
    }
  }

  // Draw ghost piece
  const ghost = getGhostPosition(player.board, player.currentPiece)
  drawPiece(ctx, player.currentPiece, ghost.x, ghost.y, cellSize, true)

  // Draw current piece
  drawPiece(ctx, player.currentPiece, player.currentPiece.position.x, player.currentPiece.position.y, cellSize, false)
}

function drawNextPiece(
  ctx: CanvasRenderingContext2D,
  pieceType: TetrominoType,
  size: number,
  isDark: boolean
) {
  const cellSize = size / 4
  const shape = TETROMINO_SHAPES[pieceType][0]
  const color = TETROMINO_COLORS[pieceType]

  ctx.clearRect(0, 0, size, size)
  ctx.fillStyle = isDark ? '#1f2937' : '#ffffff'
  ctx.fillRect(0, 0, size, size)

  const offsetX = Math.floor((4 - shape[0].length) / 2)
  const offsetY = Math.floor((4 - shape.length) / 2)

  for (let y = 0; y < shape.length; y++) {
    for (let x = 0; x < shape[y].length; x++) {
      if (shape[y][x]) {
        drawCell(ctx, offsetX + x, offsetY + y, color, cellSize, false)
      }
    }
  }
}

export default function TetrisGamePage() {
  const { darkMode } = useThemeStore()
  const { enabled: elderlyEnabled } = useElderlyStore()

  const [mode, setMode] = useState<GameMode>('single')
  const [renderTick, setRenderTick] = useState(0)
  const [canvasReady, setCanvasReady] = useState(false)

  const modeRef = useRef<GameMode>('single')
  const stateRef = useRef<TetrisGameState>(createInitialState('single'))
  const gameLoopRef = useRef<any>(null)
  const lastStateRef = useRef<TetrisGameState | null>(null)
  const lastDropRef = useRef<number>(0)
  const canvasRefs = useRef<Record<string, {
    ctx?: CanvasRenderingContext2D
    width: number
    height: number
    dpr: number
  }>>({})

  // Read route params
  useLoad(() => {
    const instance = Taro.getCurrentInstance()
    const params = instance.router?.params || {}
    const m = params.mode === 'duo' ? 'duo' : 'single'
    modeRef.current = m
    setMode(m)
    const initialState = createInitialState(m)
    stateRef.current = initialState
    lastStateRef.current = null
    setRenderTick((t) => t + 1)
  })

  // Init canvases
  useReady(() => {
    initAllCanvases()
  })

  const initCanvas = (id: string) => {
    const sysInfo = Taro.getSystemInfoSync()
    const dpr = sysInfo.pixelRatio || 1
    const query = Taro.createSelectorQuery()
    query
      .select(`#${id}`)
      .fields({ node: true, size: true })
      .exec((res) => {
        if (!res || !res[0] || !res[0].node) {
          console.warn(`Canvas node not found: ${id}`)
          return
        }
        const canvas = res[0].node as HTMLCanvasElement
        const width = res[0].width
        const height = res[0].height

        canvas.width = width * dpr
        canvas.height = height * dpr

        const ctx = canvas.getContext('2d') as CanvasRenderingContext2D
        ctx.scale(dpr, dpr)

        canvasRefs.current[id] = { ctx, width, height, dpr }

        // Check if all required canvases are ready
        const isDuo = modeRef.current === 'duo'
        const requiredIds = isDuo
          ? ['board-0', 'next-0', 'board-1', 'next-1']
          : ['board-0', 'next-0']
        const allReady = requiredIds.every((rid) => canvasRefs.current[rid]?.ctx)
        if (allReady) {
          setCanvasReady(true)
        }
      })
  }

  const initAllCanvases = () => {
    const isDuo = modeRef.current === 'duo'
    const ids = isDuo
      ? ['board-0', 'next-0', 'board-1', 'next-1']
      : ['board-0', 'next-0']
    ids.forEach((id) => initCanvas(id))
  }

  // Draw on state change
  useEffect(() => {
    if (!canvasReady) return
    stateRef.current.players.forEach((player, idx) => {
      const boardCanvas = canvasRefs.current[`board-${idx}`]
      const nextCanvas = canvasRefs.current[`next-${idx}`]
      if (boardCanvas?.ctx) {
        drawBoard(boardCanvas.ctx, player, boardCanvas.width, darkMode)
      }
      if (nextCanvas?.ctx) {
        drawNextPiece(nextCanvas.ctx, player.nextPiece, nextCanvas.width, darkMode)
      }
    })
  }, [renderTick, canvasReady, darkMode])

  const forceRender = useCallback(() => {
    setRenderTick((t) => t + 1)
  }, [])

  const stopGameLoop = useCallback(() => {
    if (gameLoopRef.current) {
      clearTimeout(gameLoopRef.current)
      gameLoopRef.current = null
    }
  }, [])

  const startGameLoop = useCallback(() => {
    if (gameLoopRef.current) {
      clearTimeout(gameLoopRef.current)
    }

    const scheduleNext = () => {
      const state = stateRef.current
      if (state.status !== 'running') {
        gameLoopRef.current = setTimeout(scheduleNext, 100)
        return
      }

      const now = Date.now()

      // Auto drop for each player
      state.players.forEach((player, idx) => {
        if (player.gameOver) return
        const playerDropInterval = getDropInterval(player.level)
        const lastDrop = lastDropRef.current || now
        if (now - lastDrop >= playerDropInterval) {
          const newState = movePiece(stateRef.current, idx, 0, 1)
          stateRef.current = newState
          lastDropRef.current = now
        }
      })

      forceRender()

      // Check game over and show modal
      if (stateRef.current.status === 'over' && lastStateRef.current?.status !== 'over') {
        stopGameLoop()
        const gameState = stateRef.current
        let title = '游戏结束'
        let content = ''
        if (modeRef.current === 'single') {
          content = `得分: ${gameState.players[0]?.score ?? 0}`
        } else {
          if (gameState.winner === 0) {
            content = '玩家1 获胜！'
          } else if (gameState.winner === 1) {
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
      lastStateRef.current = stateRef.current

      if (stateRef.current.status === 'running') {
        gameLoopRef.current = setTimeout(scheduleNext, 100)
      }
    }

    lastDropRef.current = Date.now()
    gameLoopRef.current = setTimeout(scheduleNext, 100)
  }, [forceRender, stopGameLoop])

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
    const newState = createInitialState(modeRef.current)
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
  }, [forceRender, startGameLoop, stopGameLoop])

  const handleAction = useCallback(
    (playerIndex: number, action: string) => {
      const state = stateRef.current
      if (state.status !== 'running') return

      let newState = state
      switch (action) {
        case 'left':
          newState = movePiece(state, playerIndex, -1, 0)
          break
        case 'right':
          newState = movePiece(state, playerIndex, 1, 0)
          break
        case 'down':
          newState = movePiece(state, playerIndex, 0, 1)
          break
        case 'rotate':
          newState = rotatePiece(state, playerIndex, true)
          break
        case 'hardDrop':
          newState = hardDrop(state, playerIndex)
          break
      }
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
    <View className={`tetris-game ${rootClass}`}>
      {/* Status Bar */}
      <View className='status-bar'>
        {mode === 'single' ? (
          <Text className='status-score'>得分: {state.players[0]?.score ?? 0}</Text>
        ) : (
          <View className='status-row'>
            <Text className='status-p1'>玩家1: {state.players[0]?.score ?? 0}</Text>
            <Text className='status-p2'>玩家2: {state.players[1]?.score ?? 0}</Text>
          </View>
        )}
        {isPaused && <Text className='status-paused'>已暂停</Text>}
      </View>

      {/* Boards */}
      <View className='boards-container'>
        {state.players.map((player, idx) => (
          <View className='player-board' key={idx}>
            {mode === 'duo' && (
              <Text className={`player-label ${idx === 0 ? 'p1' : 'p2'}`}>
                {idx === 0 ? '玩家1' : '玩家2'}
              </Text>
            )}
            <View className='board-row'>
              <View className='board-container'>
                <Canvas
                  type='2d'
                  id={`board-${idx}`}
                  className='board-canvas'
                  style={{ width: '100%', height: '100%' }}
                />
                {mode === 'duo' && player.gameOver && state.status !== 'over' && (
                  <View className='player-gameover-overlay'>
                    <Text className='player-gameover-text'>已出局</Text>
                  </View>
                )}
              </View>
              <View className='side-panel'>
                <View className='next-container'>
                  <Text className='next-label'>下一个</Text>
                  <Canvas
                    type='2d'
                    id={`next-${idx}`}
                    className='next-canvas'
                    style={{ width: '100%', height: '100%' }}
                  />
                </View>
                <View className='stats-panel'>
                  <View className='stat-item'>
                    <Text className='stat-label'>分数</Text>
                    <Text className='stat-value'>{player.score}</Text>
                  </View>
                  <View className='stat-item'>
                    <Text className='stat-label'>等级</Text>
                    <Text className='stat-value'>{player.level}</Text>
                  </View>
                  <View className='stat-item'>
                    <Text className='stat-label'>消行</Text>
                    <Text className='stat-value'>{player.lines}</Text>
                  </View>
                  {mode === 'duo' && player.garbageQueue > 0 && (
                    <View className='stat-item'>
                      <Text className='stat-label stat-label-danger'>待接收垃圾</Text>
                      <Text className='stat-value stat-value-danger'>{player.garbageQueue}</Text>
                    </View>
                  )}
                </View>
              </View>
            </View>
          </View>
        ))}
      </View>

      {/* Global overlay for idle / paused / game over */}
      {(isIdle || isPaused || isGameOver) && (
        <View className='global-overlay'>
          <View className='overlay-card'>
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
                <View className='score-list'>
                  {state.players.map((p, pidx) => (
                    <View className='score-item' key={pidx}>
                      <Text className='score-item-label'>
                        {mode === 'duo' ? `玩家${pidx + 1}` : '得分'}
                      </Text>
                      <Text className='score-item-value'>{p.score}</Text>
                    </View>
                  ))}
                </View>
                <View className='overlay-btn primary' onClick={handleRestart}>
                  <Text className='overlay-btn-text'>重新开始</Text>
                </View>
                <View className='overlay-btn ghost' onClick={handleBackToMenu}>
                  <Text className='overlay-btn-text'>返回菜单</Text>
                </View>
              </>
            )}
          </View>
        </View>
      )}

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
          <View className='control-single'>
            <View className='dpad-grid'>
              <View />
              <View className='dpad-btn' onClick={() => handleAction(0, 'rotate')}>
                <Text className='dpad-btn-text'>旋转</Text>
              </View>
              <View />
              <View className='dpad-btn' onClick={() => handleAction(0, 'left')}>
                <Text className='dpad-btn-text'>左</Text>
              </View>
              <View className='dpad-btn' onClick={() => handleAction(0, 'down')}>
                <Text className='dpad-btn-text'>下</Text>
              </View>
              <View className='dpad-btn' onClick={() => handleAction(0, 'right')}>
                <Text className='dpad-btn-text'>右</Text>
              </View>
            </View>
            <View className='dpad-btn harddrop' onClick={() => handleAction(0, 'hardDrop')}>
              <Text className='dpad-btn-text'>硬降</Text>
            </View>
          </View>
        ) : (
          <View className='control-duo'>
            {/* Player 1 */}
            <View className='duo-group'>
              <Text className='duo-label p1'>玩家1</Text>
              <View className='dpad-grid'>
                <View />
                <View className='dpad-btn p1' onClick={() => handleAction(0, 'rotate')}>
                  <Text className='dpad-btn-text'>旋转</Text>
                </View>
                <View />
                <View className='dpad-btn p1' onClick={() => handleAction(0, 'left')}>
                  <Text className='dpad-btn-text'>左</Text>
                </View>
                <View className='dpad-btn p1' onClick={() => handleAction(0, 'down')}>
                  <Text className='dpad-btn-text'>下</Text>
                </View>
                <View className='dpad-btn p1' onClick={() => handleAction(0, 'right')}>
                  <Text className='dpad-btn-text'>右</Text>
                </View>
              </View>
              <View className='dpad-btn harddrop p1' onClick={() => handleAction(0, 'hardDrop')}>
                <Text className='dpad-btn-text'>硬降</Text>
              </View>
            </View>

            {/* Player 2 */}
            <View className='duo-group'>
              <Text className='duo-label p2'>玩家2</Text>
              <View className='dpad-grid'>
                <View />
                <View className='dpad-btn p2' onClick={() => handleAction(1, 'rotate')}>
                  <Text className='dpad-btn-text'>旋转</Text>
                </View>
                <View />
                <View className='dpad-btn p2' onClick={() => handleAction(1, 'left')}>
                  <Text className='dpad-btn-text'>左</Text>
                </View>
                <View className='dpad-btn p2' onClick={() => handleAction(1, 'down')}>
                  <Text className='dpad-btn-text'>下</Text>
                </View>
                <View className='dpad-btn p2' onClick={() => handleAction(1, 'right')}>
                  <Text className='dpad-btn-text'>右</Text>
                </View>
              </View>
              <View className='dpad-btn harddrop p2' onClick={() => handleAction(1, 'hardDrop')}>
                <Text className='dpad-btn-text'>硬降</Text>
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
