import { useCallback, useEffect, useRef, useState } from 'react'
import { View, Text, Canvas } from '@tarojs/components'
import { useLoad, useReady } from '@tarojs/taro'
import Taro from '@tarojs/taro'

import {
  type GameState,
  type GameMode,
  type Position,
  createInitialState,
  makeMove,
  undoMove,
  surrender,
  drawGame,
  getAIMove,
  getPlayerLabel,
  getPlayerEmoji,
} from '../../../lib/games/gomoku'

import { useThemeStore } from '../../../stores/theme'
import { useElderlyStore } from '../../../stores/elderly'

import './index.scss'

const BOARD_SIZE = 15
const CANVAS_ID = 'gomokuCanvas'

export default function GomokuGame() {
  const { darkMode } = useThemeStore()
  const { enabled: elderlyEnabled } = useElderlyStore()

  const [mode, setMode] = useState<GameMode>('pvp')
  const [state, setState] = useState<GameState>(() => createInitialState('pvp'))
  const [lastMove, setLastMove] = useState<Position | null>(null)
  const [canvasReady, setCanvasReady] = useState(false)

  const canvasRef = useRef<{
    canvas?: HTMLCanvasElement
    ctx?: CanvasRenderingContext2D
    width: number
    height: number
    padding: number
    cellSize: number
    dpr: number
  }>({ width: 0, height: 0, padding: 0, cellSize: 0, dpr: 1 })

  // Read route params
  useLoad(() => {
    const instance = Taro.getCurrentInstance()
    const params = instance.router?.params || {}
    const m = params.mode === 'pve' ? 'pve' : 'pvp'
    setMode(m)
    setState(createInitialState(m))
    console.log('Gomoku game loaded, mode:', m)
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

        // padding around board, cellSize
        const padding = width * 0.06
        const cellSize = (width - padding * 2) / (BOARD_SIZE - 1)

        canvasRef.current = {
          canvas,
          ctx,
          width,
          height,
          padding,
          cellSize,
          dpr,
        }

        setCanvasReady(true)
        drawAll(canvas, ctx, width, height, padding, cellSize)
      })
  }

  const drawAll = (
    canvas: HTMLCanvasElement,
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    padding: number,
    cellSize: number
  ) => {
    if (!ctx) return
    ctx.clearRect(0, 0, width, height)
    drawBoard(ctx, width, height, padding, cellSize)
    drawPieces(ctx, padding, cellSize)
    drawMarks(ctx, padding, cellSize)
  }

  const redraw = useCallback(() => {
    const c = canvasRef.current
    if (!c.ctx || !c.canvas) return
    drawAll(c.canvas, c.ctx, c.width, c.height, c.padding, c.cellSize)
  }, [state, lastMove, darkMode])

  useEffect(() => {
    if (canvasReady) {
      redraw()
    }
  }, [canvasReady, state, lastMove, darkMode, redraw])

  const drawBoard = (
    ctx: CanvasRenderingContext2D,
    width: number,
    height: number,
    padding: number,
    cellSize: number
  ) => {
    // Background
    ctx.fillStyle = darkMode ? '#3d2b1f' : '#f3e5ab'
    ctx.fillRect(0, 0, width, height)

    // Grid lines
    ctx.strokeStyle = darkMode ? '#a08060' : '#8b6914'
    ctx.lineWidth = 1.5

    for (let i = 0; i < BOARD_SIZE; i++) {
      const pos = padding + i * cellSize
      // Horizontal
      ctx.beginPath()
      ctx.moveTo(padding, pos)
      ctx.lineTo(width - padding, pos)
      ctx.stroke()
      // Vertical
      ctx.beginPath()
      ctx.moveTo(pos, padding)
      ctx.lineTo(pos, height - padding)
      ctx.stroke()
    }

    // Star points (tian yuan)
    const stars = [3, 7, 11]
    ctx.fillStyle = darkMode ? '#a08060' : '#8b6914'
    for (const r of stars) {
      for (const c of stars) {
        const x = padding + c * cellSize
        const y = padding + r * cellSize
        ctx.beginPath()
        ctx.arc(x, y, cellSize * 0.12, 0, Math.PI * 2)
        ctx.fill()
      }
    }
  }

  const drawPieces = (
    ctx: CanvasRenderingContext2D,
    padding: number,
    cellSize: number
  ) => {
    const radius = cellSize * 0.38

    for (let r = 0; r < BOARD_SIZE; r++) {
      for (let c = 0; c < BOARD_SIZE; c++) {
        const cell = state.board[r][c]
        if (!cell) continue

        const x = padding + c * cellSize
        const y = padding + r * cellSize

        if (cell === 'black') {
          // Black piece with subtle highlight
          ctx.beginPath()
          ctx.arc(x, y, radius, 0, Math.PI * 2)
          ctx.fillStyle = '#1a1a1a'
          ctx.fill()
          // Highlight
          ctx.beginPath()
          ctx.arc(x - radius * 0.25, y - radius * 0.25, radius * 0.35, 0, Math.PI * 2)
          ctx.fillStyle = 'rgba(255,255,255,0.12)'
          ctx.fill()
        } else {
          // White piece
          ctx.beginPath()
          ctx.arc(x, y, radius, 0, Math.PI * 2)
          ctx.fillStyle = '#f5f5f5'
          ctx.fill()
          ctx.strokeStyle = '#d1d5db'
          ctx.lineWidth = 1
          ctx.stroke()
          // Highlight
          ctx.beginPath()
          ctx.arc(x - radius * 0.25, y - radius * 0.25, radius * 0.3, 0, Math.PI * 2)
          ctx.fillStyle = 'rgba(255,255,255,0.9)'
          ctx.fill()
        }
      }
    }
  }

  const drawMarks = (
    ctx: CanvasRenderingContext2D,
    padding: number,
    cellSize: number
  ) => {
    if (!lastMove) return

    const { row, col } = lastMove
    const x = padding + col * cellSize
    const y = padding + row * cellSize

    // Last move marker: small square or circle
    ctx.strokeStyle = '#ef4444'
    ctx.lineWidth = 2
    const markSize = cellSize * 0.15
    ctx.strokeRect(x - markSize, y - markSize, markSize * 2, markSize * 2)

    // Winning line highlight
    if (state.status === 'won' && state.winningLine.length > 0) {
      for (const p of state.winningLine) {
        const wx = padding + p.col * cellSize
        const wy = padding + p.row * cellSize
        ctx.beginPath()
        ctx.arc(wx, wy, cellSize * 0.42, 0, Math.PI * 2)
        ctx.strokeStyle = '#ef4444'
        ctx.lineWidth = 3
        ctx.stroke()
      }
    }
  }

  const handleTouch = (e: any) => {
    if (state.status !== 'playing') return
    if (mode === 'pve' && state.currentPlayer === 'white') return

    const c = canvasRef.current
    if (!c.ctx) return

    const touch = e.touches[0]
    const rect = e.target as any
    // In mini-program, use offsetX/offsetY if available, otherwise calculate
    let offsetX = touch.x ?? touch.clientX
    let offsetY = touch.y ?? touch.clientY

    // For 2d canvas in Taro, touch x/y may be relative to viewport
    // We need to query bounding client rect if needed
    // But usually Taro Canvas touch events provide x/y relative to canvas
    // Let's use the boundingClientRect approach for accuracy

    Taro.createSelectorQuery()
      .select(`#${CANVAS_ID}`)
      .boundingClientRect()
      .exec((res) => {
        if (!res || !res[0]) return
        const bounding = res[0] as any
        const canvasX = (touch.clientX || touch.x || 0) - bounding.left
        const canvasY = (touch.clientY || touch.y || 0) - bounding.top

        const col = Math.round((canvasX - c.padding) / c.cellSize)
        const row = Math.round((canvasY - c.padding) / c.cellSize)

        if (row < 0 || row >= BOARD_SIZE || col < 0 || col >= BOARD_SIZE) return

        const newState = makeMove(state, row, col)
        if (newState !== state) {
          setState(newState)
          setLastMove({ row, col })
        }
      })
  }

  // AI move
  useEffect(() => {
    if (mode !== 'pve') return
    if (state.status !== 'playing') return
    if (state.currentPlayer !== 'white') return

    const timer = setTimeout(() => {
      const aiMove = getAIMove(state)
      if (aiMove) {
        const newState = makeMove(state, aiMove.row, aiMove.col)
        setState(newState)
        setLastMove(aiMove)
      }
    }, 500)

    return () => clearTimeout(timer)
  }, [state, mode])

  // Game over modal
  useEffect(() => {
    if (state.status === 'playing') return

    let title = ''
    let content = ''

    if (state.status === 'won') {
      title = '游戏结束'
      content = `${getPlayerEmoji(state.winner!)} ${getPlayerLabel(state.winner!)} 获胜！`
    } else if (state.status === 'draw') {
      title = '游戏结束'
      content = '双方平局！'
    } else if (state.status === 'surrender') {
      const loser = state.surrenderPlayer!
      const winner = loser === 'black' ? 'white' : 'black'
      title = '游戏结束'
      content = `${getPlayerLabel(loser)} 认输，${getPlayerLabel(winner)} 获胜！`
    }

    if (title) {
      Taro.showModal({
        title,
        content,
        showCancel: false,
        confirmText: '确定',
      })
    }
  }, [state.status, state.winner, state.surrenderPlayer])

  const handleUndo = useCallback(() => {
    setState((prev) => undoMove(prev))
    setLastMove(null)
  }, [])

  const handleDraw = useCallback(() => {
    Taro.showModal({
      title: '确认求和',
      content: '确定要和棋吗？双方将以平局结束本局。',
      success: (res) => {
        if (res.confirm) {
          setState((prev) => drawGame(prev))
        }
      },
    })
  }, [])

  const handleSurrender = useCallback(() => {
    const content =
      mode === 'pve'
        ? '确定要认输吗？AI将获得胜利。'
        : `确定要认输吗？${getPlayerLabel(
            state.currentPlayer === 'black' ? 'white' : 'black'
          )}将获得胜利。`

    Taro.showModal({
      title: '确认认输',
      content,
      success: (res) => {
        if (res.confirm) {
          setState((prev) =>
            surrender(prev, mode === 'pve' ? 'black' : prev.currentPlayer)
          )
        }
      },
    })
  }, [mode, state.currentPlayer])

  const handleRestart = useCallback(() => {
    setState(createInitialState(mode))
    setLastMove(null)
  }, [mode])

  const handleBackToMenu = useCallback(() => {
    Taro.navigateBack({ delta: 1 })
  }, [])

  const statusText = (() => {
    if (state.status === 'won') {
      return `${getPlayerEmoji(state.winner!)} ${getPlayerLabel(state.winner!)} 获胜！`
    }
    if (state.status === 'draw') {
      return '🤝 平局！'
    }
    if (state.status === 'surrender') {
      const loser = state.surrenderPlayer!
      const winner = loser === 'black' ? 'white' : 'black'
      return `${getPlayerEmoji(winner)} ${getPlayerLabel(loser)} 认输，${getPlayerLabel(winner)} 获胜！`
    }
    return `${getPlayerEmoji(state.currentPlayer)} ${getPlayerLabel(state.currentPlayer)} 回合`
  })()

  const canUndo = state.history.length > 0 && state.status === 'playing'

  const rootClass = `${darkMode ? 'dark-mode' : ''} ${elderlyEnabled ? 'elderly-mode' : ''}`

  return (
    <View className={`gomoku-game ${rootClass}`}>
      {/* Status bar */}
      <View className='status-bar'>
        <Text
          className={`status-text ${
            state.status === 'playing'
              ? state.currentPlayer === 'black'
                ? 'status-black'
                : 'status-white'
              : 'status-end'
          }`}
        >
          {statusText}
        </Text>
        <Text className='step-text'>步数: {state.history.length}</Text>
      </View>

      {/* Board */}
      <View className='board-container'>
        <Canvas
          type='2d'
          id={CANVAS_ID}
          className='gomoku-canvas'
          onTouchStart={handleTouch}
          style={{ width: '100%', height: '100%' }}
        />
      </View>

      {/* Controls */}
      <View className='controls-grid'>
        <View
          className={`control-btn ${!canUndo ? 'control-btn-disabled' : ''}`}
          onClick={canUndo ? handleUndo : undefined}
        >
          <Text className='control-btn-text'>↩️ 悔棋</Text>
        </View>
        <View
          className={`control-btn ${state.status !== 'playing' ? 'control-btn-disabled' : ''}`}
          onClick={state.status === 'playing' ? handleDraw : undefined}
        >
          <Text className='control-btn-text'>🤝 求和</Text>
        </View>
        <View
          className={`control-btn control-btn-danger ${
            state.status !== 'playing' ? 'control-btn-disabled' : ''
          }`}
          onClick={state.status === 'playing' ? handleSurrender : undefined}
        >
          <Text className='control-btn-text'>🏳️ 认输</Text>
        </View>
        <View className='control-btn control-btn-primary' onClick={handleRestart}>
          <Text className='control-btn-text'>🔄 重新开始</Text>
        </View>
      </View>

      <View className='back-btn' onClick={handleBackToMenu}>
        <Text className='back-btn-text'>← 返回菜单</Text>
      </View>
    </View>
  )
}
