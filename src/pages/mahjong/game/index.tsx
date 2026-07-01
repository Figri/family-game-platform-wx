import { useState, useEffect, useCallback, useRef } from 'react'
import { View, Text } from '@tarojs/components'
import { useLoad } from '@tarojs/taro'
import Taro from '@tarojs/taro'

import { type Tile, type Suit, getSuitShortName } from '../../../lib/games/mahjong'
import {
  type GameState,
  type GameRules,
  type GamePhase,
  createInitialState,
  playerSelectSwap,
  executeSwap,
  playerSetLack,
  aiAutoLack,
  allLackSelected,
  startGame,
  drawTile,
  discardTile,
  doPong,
  doKong,
  doAnKong,
  doBuKong,
  doHu,
  doPass,
  aiTurn,
  aiRespond,
  checkSelfKong,
  checkSelfHu,
  getCurrentPlayerAction,
} from '../../../lib/games/sichuan-mahjong'
import { MahjongTile, MahjongHand, MahjongExposed, MahjongDiscard } from '../../../components/mahjong-tile'

import { useThemeStore } from '../../../stores/theme'
import { useElderlyStore } from '../../../stores/elderly'

import './index.scss'

const SUITS: Suit[] = ['wan', 'tiao', 'tong']

export default function MahjongGame() {
  const { darkMode } = useThemeStore()
  const { enabled: elderlyEnabled } = useElderlyStore()

  const [gameState, setGameState] = useState<GameState | null>(null)
  const [selectedSwapTiles, setSelectedSwapTiles] = useState<Tile[]>([])
  const [selectedDiscard, setSelectedDiscard] = useState<Tile | null>(null)
  const [showHuDialog, setShowHuDialog] = useState(false)
  const [huInfo, setHuInfo] = useState<{ isZimo: boolean; tile: Tile } | null>(null)
  const [rules, setRules] = useState<GameRules | null>(null)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Read route params
  useLoad(() => {
    const instance = Taro.getCurrentInstance()
    const params = instance.router?.params || {}

    const parsedRules: GameRules = {
      enablePong: params.enablePong !== 'false',
      enableMingKong: params.enableMingKong !== 'false',
      enableAnKong: params.enableAnKong !== 'false',
      enableBuKong: params.enableBuKong !== 'false',
      enableQiangGangHu: params.enableQiangGangHu !== 'false',
      enableDianPao: params.enableDianPao !== 'false',
      enableZiMoFan: params.enableZiMoFan !== 'false',
      enableGangShangKaiHua: params.enableGangShangKaiHua !== 'false',
      enableHaiDiLaoYue: params.enableHaiDiLaoYue !== 'false',
      enableSwapThree: params.enableSwapThree !== 'false',
      enableLack: params.enableLack !== 'false',
    }

    setRules(parsedRules)
    const state = createInitialState(parsedRules)
    setGameState(state)
    console.log('Mahjong game loaded, rules:', parsedRules)
  })

  // AI自动操作循环
  useEffect(() => {
    if (!gameState) return

    if (gameState.phase === 'waiting_action' && gameState.pendingAction) {
      const actionPlayer = gameState.pendingAction.player
      if (gameState.players[actionPlayer].isAI) {
        timerRef.current = setTimeout(() => {
          setGameState((prev) => (prev ? aiRespond(prev) : prev))
        }, 1000)
      }
    } else if (gameState.phase === 'playing') {
      const current = gameState.currentPlayer
      if (gameState.players[current].isAI && !gameState.players[current].hasHu) {
        timerRef.current = setTimeout(() => {
          setGameState((prev) => (prev ? aiTurn(prev) : prev))
        }, 1200)
      }
    } else if (gameState.phase === 'lacking') {
      const needAiLack = gameState.players.some((p, i) => i !== 0 && !p.lack)
      if (needAiLack) {
        timerRef.current = setTimeout(() => {
          setGameState((prev) => {
            if (!prev) return prev
            const after = aiAutoLack(prev)
            if (allLackSelected(after)) {
              return startGame(after)
            }
            return after
          })
        }, 800)
      }
    }

    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [gameState])

  // 玩家选择换三张
  const handleSelectSwap = useCallback((tile: Tile) => {
    setSelectedSwapTiles((prev) => {
      const exists = prev.find((t) => t.id === tile.id)
      if (exists) return prev.filter((t) => t.id !== tile.id)
      if (prev.length >= 3) return prev
      if (prev.length > 0 && prev[0].suit !== tile.suit) return prev
      return [...prev, tile]
    })
  }, [])

  const handleConfirmSwap = useCallback(() => {
    if (selectedSwapTiles.length !== 3) return
    setGameState((prev) => {
      if (!prev) return prev
      const after = playerSelectSwap(prev, 0, selectedSwapTiles)
      const afterAi = executeSwap(after)
      return afterAi
    })
    setSelectedSwapTiles([])
  }, [selectedSwapTiles])

  // 玩家定缺
  const handleSetLack = useCallback((lack: Suit) => {
    setGameState((prev) => {
      if (!prev) return prev
      const after = playerSetLack(prev, 0, lack)
      if (allLackSelected(after)) {
        return startGame(after)
      }
      return after
    })
  }, [])

  // 玩家摸牌
  const handleDraw = useCallback(() => {
    setGameState((prev) => {
      if (!prev) return prev
      return drawTile(prev, 0)
    })
  }, [])

  // 玩家出牌
  const handleDiscard = useCallback((tile: Tile) => {
    setGameState((prev) => {
      if (!prev) return prev
      setSelectedDiscard(null)
      return discardTile(prev, 0, tile)
    })
  }, [])

  // 玩家操作
  const handlePong = useCallback(() => {
    setGameState((prev) => (prev ? doPong(prev) : prev))
  }, [])

  const handleKong = useCallback(() => {
    setGameState((prev) => (prev ? doKong(prev) : prev))
  }, [])

  const handleAnKong = useCallback((tile: Tile) => {
    setGameState((prev) => (prev ? doAnKong(prev, 0, tile) : prev))
  }, [])

  const handleBuKong = useCallback((tile: Tile) => {
    setGameState((prev) => (prev ? doBuKong(prev, 0, tile) : prev))
  }, [])

  const handleHu = useCallback(() => {
    setGameState((prev) => {
      if (!prev) return prev
      setShowHuDialog(false)
      return doHu(prev)
    })
  }, [])

  const handlePass = useCallback(() => {
    setGameState((prev) => (prev ? doPass(prev) : prev))
    setShowHuDialog(false)
  }, [])

  // 检查玩家自摸胡弹窗
  useEffect(() => {
    if (!gameState) return
    if (gameState.phase === 'playing' && gameState.currentPlayer === 0 && !gameState.players[0].isAI) {
      const canHu = checkSelfHu(gameState, 0)
      if (canHu && gameState.lastDraw && !showHuDialog) {
        setHuInfo({ isZimo: true, tile: gameState.lastDraw })
        setShowHuDialog(true)
      }
    }
  }, [gameState, showHuDialog])

  const handleBack = () => {
    Taro.navigateBack({ delta: 1 })
  }

  const handleRestart = () => {
    if (!rules) return
    const state = createInitialState(rules)
    setGameState(state)
    setSelectedSwapTiles([])
    setSelectedDiscard(null)
    setShowHuDialog(false)
    setHuInfo(null)
  }

  const rootClass = `${darkMode ? 'dark-mode' : ''} ${elderlyEnabled ? 'elderly-mode' : ''}`

  if (!gameState) {
    return (
      <View className={`mahjong-game ${rootClass}`}>
        <View className='loading-container'>
          <Text className='loading-text'>加载中...</Text>
        </View>
      </View>
    )
  }

  const player = gameState.players[0]
  const currentAction = getCurrentPlayerAction(gameState)
  const selfKong = checkSelfKong(gameState, 0)

  // 换三张阶段
  if (gameState.phase === 'swapping') {
    return (
      <View className={`mahjong-game ${rootClass}`}>
        <View className='phase-container'>
          <Text className='phase-title'>换三张</Text>
          <Text className='phase-desc'>请选择三张同花色的牌</Text>
          <MahjongHand
            tiles={player.hand}
            selectedIds={selectedSwapTiles.map((t) => t.id)}
            onSelect={handleSelectSwap}
            size={elderlyEnabled ? 'lg' : 'md'}
          />
          <View className='action-buttons'>
            <View
              className={`action-btn action-btn-primary ${selectedSwapTiles.length !== 3 ? 'action-btn-disabled' : ''}`}
              onClick={selectedSwapTiles.length === 3 ? handleConfirmSwap : undefined}
            >
              <Text className='action-btn-text'>确认换牌</Text>
            </View>
            <View
              className='action-btn action-btn-outline'
              onClick={() => setSelectedSwapTiles([])}
            >
              <Text className='action-btn-text'>重新选择</Text>
            </View>
          </View>
        </View>
      </View>
    )
  }

  // 定缺阶段
  if (gameState.phase === 'lacking') {
    return (
      <View className={`mahjong-game ${rootClass}`}>
        <View className='phase-container'>
          <Text className='phase-title'>定缺</Text>
          <Text className='phase-desc'>选择一门花色，必须打完该花色才能胡牌</Text>
          <View className='suit-buttons'>
            {SUITS.map((suit) => (
              <View
                key={suit}
                className={`suit-btn ${player.lack === suit ? 'suit-btn-active' : 'suit-btn-outline'}`}
                onClick={() => handleSetLack(suit)}
              >
                <Text className='suit-btn-text'>{getSuitShortName(suit)}</Text>
              </View>
            ))}
          </View>
          {player.lack && (
            <Text className='phase-info'>
              你已选择定缺：{getSuitShortName(player.lack)}
            </Text>
          )}
          <Text className='phase-wait'>等待其他玩家定缺...</Text>
        </View>
      </View>
    )
  }

  // 游戏结束
  if (gameState.phase === 'game_over') {
    return (
      <View className={`mahjong-game ${rootClass}`}>
        <View className='phase-container'>
          <Text className='phase-title'>游戏结束</Text>
          <View className='score-list'>
            {gameState.players.map((p, i) => (
              <View
                key={i}
                className={`score-item ${p.hasHu ? 'score-item-hu' : ''}`}
              >
                <View className='score-left'>
                  <Text className='score-name'>{p.name}</Text>
                  {p.hasHu && (
                    <Text className='score-badge'>
                      {p.isZimo ? '自摸' : '胡牌'}
                    </Text>
                  )}
                </View>
                <Text
                  className={`score-value ${p.score > 0 ? 'score-positive' : p.score < 0 ? 'score-negative' : 'score-zero'}`}
                >
                  {p.score > 0 ? `+${p.score}` : p.score}
                </Text>
              </View>
            ))}
          </View>
          <View className='action-buttons'>
            <View className='action-btn action-btn-primary' onClick={handleRestart}>
              <Text className='action-btn-text'>再来一局</Text>
            </View>
            <View className='action-btn action-btn-outline' onClick={handleBack}>
              <Text className='action-btn-text'>返回菜单</Text>
            </View>
          </View>
        </View>
      </View>
    )
  }

  // 正常游戏界面
  const isPlayerTurn = gameState.currentPlayer === 0 && gameState.phase === 'playing'
  const isWaitingAction = gameState.phase === 'waiting_action' && gameState.pendingAction?.player === 0

  return (
    <View className={`mahjong-game ${rootClass}`}>
      {/* 顶部信息栏 */}
      <View className='info-bar'>
        <Text className='info-text'>剩余牌: {gameState.wall.length}</Text>
        <Text className='info-message'>{gameState.message}</Text>
        <Text className='info-text'>
          得分: {player.score > 0 ? `+${player.score}` : player.score}
        </Text>
      </View>

      {/* 上方玩家 (AI南，索引2) */}
      <View className='top-player'>
        <Text className='player-label'>
          {gameState.players[2].name}
          {gameState.players[2].hasHu ? ' ✓' : ''}
          {gameState.players[2].lack ? ` [缺${getSuitShortName(gameState.players[2].lack)}]` : ''}
        </Text>
        <View className='ai-hand-row'>
          {Array.from({ length: gameState.players[2].hand.length }).map((_, i) => (
            <MahjongTile key={i} faceDown size='sm' />
          ))}
        </View>
        <MahjongExposed melds={gameState.players[2].exposed} size='sm' />
      </View>

      {/* 中间区域 */}
      <View className='middle-area'>
        {/* 左侧玩家 (AI东，索引1) */}
        <View className='side-player'>
          <Text className='player-label'>
            {gameState.players[1].name}
            {gameState.players[1].hasHu ? ' ✓' : ''}
          </Text>
          <View className='ai-hand-col'>
            {Array.from({ length: gameState.players[1].hand.length }).map((_, i) => (
              <MahjongTile key={i} faceDown size='sm' />
            ))}
          </View>
          <MahjongExposed melds={gameState.players[1].exposed} size='sm' />
        </View>

        {/* 中央：弃牌区 + 牌山 */}
        <View className='center-area'>
          <View className='discard-wrapper'>
            <MahjongDiscard discards={gameState.discardPile} size='sm' />
            {gameState.lastDiscard && (
              <View className='last-discard'>
                <MahjongTile tile={gameState.lastDiscard} size='md' />
              </View>
            )}
          </View>
          <View className='wall-info'>
            <View className='wall-count'>
              <Text className='wall-count-text'>{gameState.wall.length}</Text>
            </View>
            {isPlayerTurn && !gameState.lastDraw && (
              <View className='action-btn action-btn-primary' onClick={handleDraw}>
                <Text className='action-btn-text'>摸牌</Text>
              </View>
            )}
          </View>
        </View>

        {/* 右侧玩家 (AI西，索引3) */}
        <View className='side-player'>
          <Text className='player-label'>
            {gameState.players[3].name}
            {gameState.players[3].hasHu ? ' ✓' : ''}
          </Text>
          <View className='ai-hand-col'>
            {Array.from({ length: gameState.players[3].hand.length }).map((_, i) => (
              <MahjongTile key={i} faceDown size='sm' />
            ))}
          </View>
          <MahjongExposed melds={gameState.players[3].exposed} size='sm' />
        </View>
      </View>

      {/* 玩家区域 */}
      <View className='bottom-player'>
        {/* 碰杠牌 */}
        {player.exposed.length > 0 && (
          <MahjongExposed melds={player.exposed} size='md' />
        )}

        {/* 手牌 */}
        <MahjongHand
          tiles={player.hand}
          selectedIds={selectedDiscard ? [selectedDiscard.id] : []}
          onClickTile={(tile) => {
            if (isPlayerTurn && gameState.lastDraw) {
              setSelectedDiscard((prev) => (prev?.id === tile.id ? null : tile))
            }
          }}
          size={elderlyEnabled ? 'lg' : 'md'}
        />

        {/* 操作按钮区 */}
        <View className='action-buttons'>
          {isPlayerTurn && gameState.lastDraw && selectedDiscard && (
            <View
              className='action-btn action-btn-primary'
              onClick={() => handleDiscard(selectedDiscard)}
            >
              <Text className='action-btn-text'>出牌</Text>
            </View>
          )}

          {isWaitingAction && gameState.pendingAction?.type === 'pong' && (
            <>
              <View className='action-btn action-btn-primary' onClick={handlePong}>
                <Text className='action-btn-text'>碰</Text>
              </View>
              <View className='action-btn action-btn-outline' onClick={handlePass}>
                <Text className='action-btn-text'>过</Text>
              </View>
            </>
          )}

          {isWaitingAction && gameState.pendingAction?.type === 'kong' && (
            <>
              <View className='action-btn action-btn-primary' onClick={handleKong}>
                <Text className='action-btn-text'>杠</Text>
              </View>
              <View className='action-btn action-btn-outline' onClick={handlePass}>
                <Text className='action-btn-text'>过</Text>
              </View>
            </>
          )}

          {isWaitingAction && gameState.pendingAction?.type === 'hu' && (
            <>
              <View className='action-btn action-btn-danger' onClick={handleHu}>
                <Text className='action-btn-text'>胡牌</Text>
              </View>
              <View className='action-btn action-btn-outline' onClick={handlePass}>
                <Text className='action-btn-text'>取消</Text>
              </View>
            </>
          )}

          {isPlayerTurn && selfKong.anKong && (
            <View
              className='action-btn action-btn-primary'
              onClick={() => handleAnKong(selfKong.anKong!)}
            >
              <Text className='action-btn-text'>暗杠</Text>
            </View>
          )}

          {isPlayerTurn && selfKong.buKong && (
            <View
              className='action-btn action-btn-primary'
              onClick={() => handleBuKong(selfKong.buKong!)}
            >
              <Text className='action-btn-text'>补杠</Text>
            </View>
          )}
        </View>
      </View>

      {/* 胡牌提示弹窗 */}
      {showHuDialog && (
        <View className='modal-overlay'>
          <View className='modal-content'>
            <Text className='modal-title'>可以胡牌！</Text>
            <Text className='modal-desc'>
              {huInfo?.isZimo ? '自摸胡牌' : '点炮胡牌'}
            </Text>
            <View className='modal-tile'>
              {huInfo?.tile && <MahjongTile tile={huInfo.tile} size='lg' />}
            </View>
            <View className='modal-buttons'>
              <View className='action-btn action-btn-danger' onClick={handleHu}>
                <Text className='action-btn-text'>胡牌</Text>
              </View>
              <View className='action-btn action-btn-outline' onClick={handlePass}>
                <Text className='action-btn-text'>取消</Text>
              </View>
            </View>
          </View>
        </View>
      )}
    </View>
  )
}
