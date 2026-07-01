import { useState, useEffect, useCallback, useRef } from 'react'
import { View, Text } from '@tarojs/components'
import { useLoad } from '@tarojs/taro'
import Taro from '@tarojs/taro'

import {
  type PokerCard,
  type HandPattern,
  detectHandPattern,
  canPlayBeat,
  suggestPlay,
} from '../../../lib/games/poker'
import {
  type DoudizhuState,
  type PlayerIndex,
  type BidAction,
  type PlayAction,
  createInitialState,
  doBid,
  doPlay,
  aiBidDecision,
  aiPlayDecision,
  getRoleName,
  getPlayerName,
} from '../../../lib/games/doudizhu'
import { PokerCard as PokerCardComponent, PokerCardBack } from '../../../components/poker-card'
import { useElderlyStore } from '../../../stores/elderly'

import './index.scss'

export default function DoudizhuGamePage() {
  const [state, setState] = useState<DoudizhuState>(createInitialState)
  const [selectedCards, setSelectedCards] = useState<Set<string>>(new Set())
  const [message, setMessage] = useState<string>('')
  const [showResult, setShowResult] = useState(false)
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const { enabled: elderlyMode } = useElderlyStore()

  // 清除定时器
  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current)
    }
  }, [])

  // AI 回合处理
  useEffect(() => {
    if (state.phase === 'bidding' && state.players[state.currentPlayer].isAI) {
      timerRef.current = setTimeout(() => {
        const action = aiBidDecision(state)
        setState((prev) => doBid(prev, action))
        setMessage(
          `${getPlayerName(state.currentPlayer, true)} ${action === 'call' ? '叫地主' : '不叫'}`
        )
      }, 500)
    } else if (
      state.phase === 'playing' &&
      state.players[state.currentPlayer].isAI
    ) {
      timerRef.current = setTimeout(() => {
        const action = aiPlayDecision(state)
        setState((prev) => {
          const newState = doPlay(prev, action)
          if (action.type === 'pass') {
            setMessage(
              `${getPlayerName(prev.currentPlayer, true)} 不出`
            )
          } else {
            const pattern = detectHandPattern(action.cards)
            setMessage(
              `${getPlayerName(prev.currentPlayer, true)} 出了 ${pattern ? handTypeName(pattern.type) : ''}`
            )
          }
          return newState
        })
      }, elderlyMode ? 1500 : 800)
    } else if (state.phase === 'finished' && !showResult) {
      timerRef.current = setTimeout(() => {
        setShowResult(true)
      }, 500)
    }
  }, [state, elderlyMode, showResult])

  // 游戏结束弹窗
  useEffect(() => {
    if (!showResult || state.phase !== 'finished') return

    const landlordWon = state.winner === state.landlord
    let content = `赢家: ${state.winner !== null ? getPlayerName(state.winner, state.players[state.winner].isAI) : ''}\n`
    if (state.spring) content += '春天！分数翻倍\n'
    if (state.antiSpring) content += '反春！分数翻倍\n'
    if (state.scores) {
      content += `地主: ${state.scores.landlord > 0 ? '+' : ''}${state.scores.landlord}\n`
      content += `农民1: ${state.scores.peasant1 > 0 ? '+' : ''}${state.scores.peasant1}\n`
      content += `农民2: ${state.scores.peasant2 > 0 ? '+' : ''}${state.scores.peasant2}`
    }

    Taro.showModal({
      title: state.winner === 0 ? '恭喜您赢了！' : '游戏结束',
      content,
      showCancel: true,
      confirmText: '再来一局',
      cancelText: '返回菜单',
      success: (res) => {
        if (res.confirm) {
          handleRestart()
        } else {
          Taro.navigateBack({ delta: 1 })
        }
      },
    })
  }, [showResult, state.phase, state.winner, state.scores, state.spring, state.antiSpring, state.landlord])

  // 玩家叫地主
  const handleBid = useCallback((action: BidAction) => {
    setState((prev) => doBid(prev, action))
    setMessage(action === 'call' ? '您叫了地主' : '您选择不叫')
  }, [])

  // 玩家选择/取消选择牌
  const toggleCard = useCallback((cardId: string) => {
    setSelectedCards((prev) => {
      const next = new Set(prev)
      if (next.has(cardId)) {
        next.delete(cardId)
      } else {
        next.add(cardId)
      }
      return next
    })
  }, [])

  // 获取当前选中的牌
  const getSelectedCards = useCallback((): PokerCard[] => {
    const hand = state.players[0].hand
    return hand.filter((c) => selectedCards.has(c.id))
  }, [state.players, selectedCards])

  // 玩家出牌
  const handlePlay = useCallback(() => {
    const cards = getSelectedCards()
    if (cards.length === 0) {
      setMessage('请先选择要出的牌')
      return
    }
    if (!canPlayBeat(cards, state.currentPlay)) {
      setMessage('出牌不符合规则或管不上')
      return
    }
    const action: PlayAction = { type: 'play', cards }
    setState((prev) => doPlay(prev, action))
    setSelectedCards(new Set())
    const pattern = detectHandPattern(cards)
    setMessage(`您出了 ${pattern ? handTypeName(pattern.type) : ''}`)
  }, [getSelectedCards, state.currentPlay])

  // 玩家不出
  const handlePass = useCallback(() => {
    if (
      state.currentPlay === null ||
      state.currentPlayPlayer === 0
    ) {
      setMessage('您是首家，必须出牌')
      return
    }
    const action: PlayAction = { type: 'pass' }
    setState((prev) => doPlay(prev, action))
    setSelectedCards(new Set())
    setMessage('您选择不出')
  }, [state.currentPlay, state.currentPlayPlayer])

  // 提示
  const handleHint = useCallback(() => {
    const hand = state.players[0].hand
    const suggestion = suggestPlay(hand, state.currentPlay)
    if (!suggestion) {
      setMessage('没有牌能管上，建议不出')
      return
    }
    const ids = new Set(suggestion.map((c) => c.id))
    setSelectedCards(ids)
    setMessage('已为您推荐出牌')
  }, [state.players, state.currentPlay])

  // 重新开始
  const handleRestart = useCallback(() => {
    setState(createInitialState())
    setSelectedCards(new Set())
    setMessage('')
    setShowResult(false)
  }, [])

  // 返回菜单
  const handleBackToMenu = useCallback(() => {
    Taro.navigateBack({ delta: 1 })
  }, [])

  // 当前玩家回合
  const isPlayerTurn =
    state.phase === 'playing' && state.currentPlayer === 0 && !state.players[0].isAI

  // 渲染玩家信息
  const renderPlayerInfo = (index: PlayerIndex) => {
    const player = state.players[index]
    const isCurrent = state.currentPlayer === index && state.phase === 'playing'
    const isLandlord = state.landlord === index

    return (
      <View
        className={`player-info player-info-${index}`}
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: index === 0 ? 'center' : index === 1 ? 'flex-end' : 'flex-start',
          gap: '8rpx',
        }}
      >
        <View
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '12rpx',
            borderRadius: '20rpx',
            padding: '16rpx 24rpx',
            border: isCurrent ? '4rpx solid #f59e0b' : '2rpx solid #e5e7eb',
            backgroundColor: isCurrent ? '#fffbeb' : '#ffffff',
            flexDirection: index === 1 ? 'row-reverse' : 'row',
          }}
        >
          <View
            style={{
              width: elderlyMode ? '96rpx' : '72rpx',
              height: elderlyMode ? '96rpx' : '72rpx',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: elderlyMode ? '44rpx' : '36rpx',
              fontWeight: 'bold',
              backgroundColor: isLandlord ? '#fee2e2' : '#f3f4f6',
              color: isLandlord ? '#dc2626' : '#6b7280',
            }}
          >
            <Text>{isLandlord ? '地' : '农'}</Text>
          </View>
          <View style={{ display: 'flex', flexDirection: 'column' }}>
            <Text style={{ fontWeight: 'bold', fontSize: elderlyMode ? '40rpx' : '32rpx' }}>
              {getPlayerName(index, player.isAI)}
            </Text>
            <Text style={{ fontSize: elderlyMode ? '32rpx' : '24rpx', color: '#9ca3af' }}>
              {player.hand.length}张
            </Text>
          </View>
        </View>
        {isCurrent && (
          <Text
            style={{
              fontSize: elderlyMode ? '32rpx' : '24rpx',
              fontWeight: 'bold',
              color: '#d97706',
            }}
          >
            回合中...
          </Text>
        )}
      </View>
    )
  }

  const rootClass = `${elderlyMode ? 'elderly-mode' : ''}`

  return (
    <View className={`doudizhu-game ${rootClass}`}>
      {/* 顶部信息栏 */}
      <View className='header'>
        <View style={{ display: 'flex', alignItems: 'center', gap: '20rpx' }}>
          <View
            className='back-btn'
            onClick={handleBackToMenu}
          >
            <Text style={{ fontSize: elderlyMode ? '48rpx' : '40rpx' }}>{'<'}</Text>
          </View>
          <View>
            <Text style={{ fontSize: elderlyMode ? '44rpx' : '36rpx', fontWeight: 'bold', display: 'block' }}>
              斗地主
            </Text>
            <Text style={{ fontSize: elderlyMode ? '32rpx' : '24rpx', color: '#9ca3af' }}>
              {state.phase === 'bidding'
                ? '叫地主阶段'
                : state.phase === 'playing'
                  ? state.landlord !== null
                    ? `${getPlayerName(state.landlord, state.players[state.landlord].isAI)} 是地主`
                    : '出牌中'
                  : '游戏结束'}
            </Text>
          </View>
        </View>
        <View style={{ display: 'flex', alignItems: 'center', gap: '12rpx' }}>
          {state.bombCount > 0 && (
            <View
              style={{
                padding: '8rpx 16rpx',
                borderRadius: '12rpx',
                backgroundColor: '#fee2e2',
              }}
            >
              <Text style={{ fontSize: elderlyMode ? '32rpx' : '24rpx', color: '#dc2626' }}>
                炸弹x{state.bombCount}
              </Text>
            </View>
          )}
          {state.rocketCount > 0 && (
            <View
              style={{
                padding: '8rpx 16rpx',
                borderRadius: '12rpx',
                backgroundColor: '#f3e8ff',
              }}
            >
              <Text style={{ fontSize: elderlyMode ? '32rpx' : '24rpx', color: '#9333ea' }}>
                火箭x{state.rocketCount}
              </Text>
            </View>
          )}
        </View>
      </View>

      {/* 消息提示 */}
      {message && (
        <View style={{ padding: '16rpx 32rpx', display: 'flex', justifyContent: 'center' }}>
          <Text
            style={{
              padding: '12rpx 32rpx',
              borderRadius: '32rpx',
              backgroundColor: '#f3f4f6',
              fontSize: elderlyMode ? '36rpx' : '28rpx',
              fontWeight: '500',
            }}
          >
            {message}
          </Text>
        </View>
      )}

      {/* 游戏主区域 */}
      <View className='game-main'>
        {/* 上方：其他玩家 */}
        <View className='top-players'>
          {/* 左侧玩家 */}
          <View style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12rpx' }}>
            {renderPlayerInfo(2)}
            <View style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '8rpx', maxWidth: '200rpx' }}>
              {Array.from({ length: Math.min(state.players[2].hand.length, 8) }).map(
                (_, i) => (
                  <PokerCardBack key={i} size='sm' />
                )
              )}
              {state.players[2].hand.length > 8 && (
                <Text style={{ fontSize: '24rpx', color: '#9ca3af' }}>
                  +{state.players[2].hand.length - 8}
                </Text>
              )}
            </View>
          </View>

          {/* 中间：出牌区 */}
          <View className='play-area'>
            {state.currentPlay && state.currentPlayPlayer !== null && (
              <View style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8rpx' }}>
                <Text style={{ fontSize: elderlyMode ? '32rpx' : '24rpx', color: '#9ca3af' }}>
                  {getPlayerName(state.currentPlayPlayer, state.players[state.currentPlayPlayer].isAI)} 出牌
                </Text>
                <View style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '8rpx' }}>
                  {state.currentPlay.cards.map((card) => (
                    <PokerCardComponent
                      key={card.id}
                      card={card}
                      size='md'
                      disabled
                    />
                  ))}
                </View>
                <Text style={{ fontSize: elderlyMode ? '32rpx' : '28rpx', fontWeight: '500', color: '#6b7280' }}>
                  {handTypeName(state.currentPlay.type)}
                </Text>
              </View>
            )}
            {!state.currentPlay && state.phase === 'playing' && (
              <Text style={{ fontSize: elderlyMode ? '36rpx' : '28rpx', color: '#9ca3af', marginTop: '32rpx' }}>
                新一轮开始，请出牌
              </Text>
            )}
          </View>

          {/* 右侧玩家 */}
          <View style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12rpx' }}>
            {renderPlayerInfo(1)}
            <View style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '8rpx', maxWidth: '200rpx' }}>
              {Array.from({ length: Math.min(state.players[1].hand.length, 8) }).map(
                (_, i) => (
                  <PokerCardBack key={i} size='sm' />
                )
              )}
              {state.players[1].hand.length > 8 && (
                <Text style={{ fontSize: '24rpx', color: '#9ca3af' }}>
                  +{state.players[1].hand.length - 8}
                </Text>
              )}
            </View>
          </View>
        </View>

        {/* 叫地主界面 */}
        {state.phase === 'bidding' && state.currentPlayer === 0 && (
          <View style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '32rpx', padding: '32rpx 0' }}>
            <Text style={{ fontSize: elderlyMode ? '48rpx' : '40rpx', fontWeight: 'bold' }}>
              轮到您叫地主
            </Text>
            <View style={{ display: 'flex', gap: '32rpx' }}>
              <View
                className='action-btn action-btn-primary'
                onClick={() => handleBid('call')}
              >
                <Text className='action-btn-text'>叫地主</Text>
              </View>
              <View
                className='action-btn action-btn-outline'
                onClick={() => handleBid('pass')}
              >
                <Text className='action-btn-text'>不叫</Text>
              </View>
            </View>
          </View>
        )}

        {/* 底牌显示（叫地主结束后短暂显示） */}
        {state.phase === 'playing' && state.landlord !== null && state.bottomCards.length > 0 && (
          <View style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', gap: '16rpx', padding: '16rpx 0' }}>
            <Text style={{ fontSize: elderlyMode ? '32rpx' : '24rpx', color: '#9ca3af' }}>底牌:</Text>
            {state.bottomCards.map((card) => (
              <PokerCardComponent key={card.id} card={card} size='sm' disabled />
            ))}
          </View>
        )}

        {/* 玩家手牌区 */}
        <View className='player-hand-area'>
          {renderPlayerInfo(0)}

          {/* 手牌 */}
          <View className='hand-cards'>
            {state.players[0].hand.map((card, idx) => {
              const isSelected = selectedCards.has(card.id)
              return (
                <View
                  key={card.id}
                  style={{
                    marginLeft: idx > 0 ? '-40rpx' : '0',
                    zIndex: idx,
                  }}
                >
                  <PokerCardComponent
                    card={card}
                    selected={isSelected}
                    onClick={() => {
                      if (isPlayerTurn) toggleCard(card.id)
                    }}
                    size='lg'
                    disabled={!isPlayerTurn}
                  />
                </View>
              )
            })}
          </View>

          {/* 操作按钮 */}
          {state.phase === 'playing' && isPlayerTurn && (
            <View className='action-buttons'>
              <View
                className={`action-btn action-btn-primary ${selectedCards.size === 0 ? 'action-btn-disabled' : ''}`}
                onClick={selectedCards.size > 0 ? handlePlay : undefined}
              >
                <Text className='action-btn-text'>出牌</Text>
              </View>
              <View
                className={`action-btn action-btn-outline ${
                  state.currentPlay === null || state.currentPlayPlayer === 0 ? 'action-btn-disabled' : ''
                }`}
                onClick={
                  state.currentPlay !== null && state.currentPlayPlayer !== 0
                    ? handlePass
                    : undefined
                }
              >
                <Text className='action-btn-text'>不出</Text>
              </View>
              <View
                className='action-btn action-btn-secondary'
                onClick={handleHint}
              >
                <Text className='action-btn-text'>提示</Text>
              </View>
            </View>
          )}
        </View>
      </View>
    </View>
  )
}

/** 牌型中文名称 */
function handTypeName(type: HandPattern['type']): string {
  const names: Record<string, string> = {
    single: '单张',
    pair: '对子',
    triple: '三张',
    'triple-with-single': '三带一',
    'triple-with-pair': '三带二',
    straight: '顺子',
    'straight-pair': '连对',
    airplane: '飞机',
    'airplane-with-wings': '飞机带翅膀',
    bomb: '炸弹',
    rocket: '火箭',
    'quad-with-two': '四带二',
    'quad-with-two-pairs': '四带两对',
  }
  return names[type] || type
}
