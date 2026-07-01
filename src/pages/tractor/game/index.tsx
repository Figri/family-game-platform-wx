import { useState, useEffect, useCallback, useRef } from 'react'
import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'

import {
  type TractorState,
  type TractorPlayerIndex,
  type TractorPlayAction,
  type TractorBidAction,
  type TrumpSuit,
  createTractorInitialState,
  doTractorPlay,
  doTractorBid,
  aiTractorPlayDecision,
  aiTractorBidDecision,
  getTractorPlayerName,
  getTractorTeammate,
  tractorHandTypeName,
  detectTractorPattern,
  canPlayTractorBeat,
  suggestTractorPlay,
  getTrumpSuitName,
} from '../../../lib/games/tractor'
import { PokerCard as PokerCardComponent, PokerCardBack } from '../../../components/poker-card'
import { useElderlyStore } from '../../../stores/elderly'

import './index.scss'

export default function TractorGamePage() {
  const [state, setState] = useState<TractorState>(createTractorInitialState)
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
        const action = aiTractorBidDecision(state)
        setState((prev) => doTractorBid(prev, action))
        if (action.type === 'bid') {
          setMessage(
            `${getTractorPlayerName(state.currentPlayer, true)} 亮主 ${getTrumpSuitName(action.suit)}`
          )
        } else {
          setMessage(
            `${getTractorPlayerName(state.currentPlayer, true)} 不亮主`
          )
        }
      }, 1000)
    } else if (state.phase === 'playing' && state.players[state.currentPlayer].isAI) {
      timerRef.current = setTimeout(() => {
        const action = aiTractorPlayDecision(state)
        setState((prev) => {
          const newState = doTractorPlay(prev, action)
          if (action.type === 'pass') {
            setMessage(
              `${getTractorPlayerName(prev.currentPlayer, true)} 不出`
            )
          } else {
            const pattern = detectTractorPattern(action.cards, prev.trumpSuit, prev.currentLevel)
            setMessage(
              `${getTractorPlayerName(prev.currentPlayer, true)} 出了 ${pattern ? tractorHandTypeName(pattern.type) : ''}`
            )
          }
          return newState
        })
      }, elderlyMode ? 2000 : 1200)
    } else if (state.phase === 'finished' && !showResult) {
      timerRef.current = setTimeout(() => {
        setShowResult(true)
      }, 800)
    }
  }, [state, elderlyMode, showResult])

  // 游戏结束弹窗
  useEffect(() => {
    if (!showResult || state.phase !== 'finished') return

    const isWin = state.winner === 0 || state.winner === 2
    const content = `赢家: ${state.winner !== null ? getTractorPlayerName(state.winner, state.players[state.winner].isAI) : ''}\n获胜方: ${state.winningTeam === 0 ? '我方（玩家+对家）' : '对方（左方+右方）'}\n主牌: ${getTrumpSuitName(state.trumpSuit)}\n级牌: ${state.currentLevel}`

    Taro.showModal({
      title: isWin ? '恭喜我方赢了！' : '我方输了',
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
  }, [showResult, state.phase, state.winner, state.winningTeam, state.trumpSuit, state.currentLevel])

  // 玩家亮主
  const handleBid = useCallback((suit: TrumpSuit) => {
    const level = state.currentLevel
    const bidCard = state.players[0].hand.find((c) =>
      suit === 'none' ? c.rank === level : c.suit === suit && c.rank === level
    )
    if (!bidCard && suit !== 'none') {
      setMessage('手牌中没有该花色的级牌')
      return
    }
    const action: TractorBidAction = { type: 'bid', suit, cards: bidCard ? [bidCard] : [] }
    setState((prev) => doTractorBid(prev, action))
    setMessage(`您亮主 ${getTrumpSuitName(suit)}`)
  }, [state.currentLevel, state.players])

  const handlePassBid = useCallback(() => {
    const action: TractorBidAction = { type: 'pass' }
    setState((prev) => doTractorBid(prev, action))
    setMessage('您选择不亮主')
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
  const getSelectedCards = useCallback(() => {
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
    if (!canPlayTractorBeat(cards, state.currentPlay, state.trumpSuit, state.currentLevel)) {
      setMessage('出牌不符合规则或管不上')
      return
    }
    const action: TractorPlayAction = { type: 'play', cards }
    setState((prev) => doTractorPlay(prev, action))
    setSelectedCards(new Set())
    const pattern = detectTractorPattern(cards, state.trumpSuit, state.currentLevel)
    setMessage(`您出了 ${pattern ? tractorHandTypeName(pattern.type) : ''}`)
  }, [getSelectedCards, state.currentPlay, state.trumpSuit, state.currentLevel])

  // 玩家不出
  const handlePass = useCallback(() => {
    if (
      state.currentPlay === null ||
      state.currentPlayPlayer === 0
    ) {
      setMessage('您是首家，必须出牌')
      return
    }
    const action: TractorPlayAction = { type: 'pass' }
    setState((prev) => doTractorPlay(prev, action))
    setSelectedCards(new Set())
    setMessage('您选择不出')
  }, [state.currentPlay, state.currentPlayPlayer])

  // 提示
  const handleHint = useCallback(() => {
    const hand = state.players[0].hand
    const suggestion = suggestTractorPlay(hand, state.currentPlay, state.trumpSuit, state.currentLevel)
    if (!suggestion) {
      setMessage('没有牌能管上，建议不出')
      return
    }
    const ids = new Set(suggestion.map((c) => c.id))
    setSelectedCards(ids)
    setMessage('已为您推荐出牌')
  }, [state.players, state.currentPlay, state.trumpSuit, state.currentLevel])

  // 重新开始
  const handleRestart = useCallback(() => {
    setState(createTractorInitialState())
    setSelectedCards(new Set())
    setMessage('')
    setShowResult(false)
  }, [])

  // 返回菜单
  const handleBackToMenu = useCallback(() => {
    Taro.navigateBack({ delta: 1 })
  }, [])

  // 当前玩家
  const isPlayerTurn =
    state.phase === 'playing' && state.currentPlayer === 0 && !state.players[0].isAI

  // 渲染玩家头像区域
  const renderPlayerInfo = (index: TractorPlayerIndex) => {
    const player = state.players[index]
    const isCurrent = state.currentPlayer === index && state.phase === 'playing'
    const isTeammate = getTractorTeammate(0) === index
    const isOpponent = !isTeammate && index !== 0

    const avatarBg = isTeammate
      ? '#dcfce7'
      : isOpponent
        ? '#fee2e2'
        : '#dbeafe'
    const avatarColor = isTeammate
      ? '#16a34a'
      : isOpponent
        ? '#dc2626'
        : '#2563eb'
    const avatarText = index === 0 ? '我' : isTeammate ? '友' : '敌'

    return (
      <View
        style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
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
              backgroundColor: avatarBg,
              color: avatarColor,
            }}
          >
            <Text>{avatarText}</Text>
          </View>
          <View style={{ display: 'flex', flexDirection: 'column' }}>
            <Text style={{ fontWeight: 'bold', fontSize: elderlyMode ? '40rpx' : '32rpx' }}>
              {getTractorPlayerName(index, player.isAI)}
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
    <View className={`tractor-game ${rootClass}`}>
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
              拖拉机
            </Text>
            <Text style={{ fontSize: elderlyMode ? '32rpx' : '24rpx', color: '#9ca3af' }}>
              {state.phase === 'bidding'
                ? '亮主阶段'
                : state.phase === 'playing'
                  ? `主牌: ${getTrumpSuitName(state.trumpSuit)} | 级牌: ${state.currentLevel}`
                  : '游戏结束'}
            </Text>
          </View>
        </View>
        <View style={{ display: 'flex', alignItems: 'center', gap: '12rpx' }}>
          <View
            style={{
              padding: '8rpx 16rpx',
              borderRadius: '12rpx',
              backgroundColor: '#dbeafe',
            }}
          >
            <Text style={{ fontSize: elderlyMode ? '32rpx' : '24rpx', color: '#2563eb' }}>
              我方:玩家+{getTractorPlayerName(2, true)}
            </Text>
          </View>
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
        {/* 上方：对家 */}
        <View style={{ display: 'flex', justifyContent: 'center', alignItems: 'flex-start' }}>
          <View style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12rpx' }}>
            {renderPlayerInfo(2)}
            <View style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '8rpx', maxWidth: '200rpx' }}>
              {Array.from({ length: Math.min(state.players[2].hand.length, 10) }).map(
                (_, i) => (
                  <PokerCardBack key={i} size='sm' />
                )
              )}
              {state.players[2].hand.length > 10 && (
                <Text style={{ fontSize: '24rpx', color: '#9ca3af' }}>
                  +{state.players[2].hand.length - 10}
                </Text>
              )}
            </View>
          </View>
        </View>

        {/* 中间行：左对手 + 出牌区 + 右对手 */}
        <View style={{ flex: 1, display: 'flex', justifyContent: 'space-between', alignItems: 'center', minHeight: 0, padding: '0 16rpx' }}>
          {/* 左侧玩家 */}
          <View style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '12rpx' }}>
            {renderPlayerInfo(3)}
            <View style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '8rpx', maxWidth: '80rpx' }}>
              {Array.from({ length: Math.min(state.players[3].hand.length, 6) }).map(
                (_, i) => (
                  <PokerCardBack key={i} size='sm' />
                )
              )}
              {state.players[3].hand.length > 6 && (
                <Text style={{ fontSize: '24rpx', color: '#9ca3af' }}>
                  +{state.players[3].hand.length - 6}
                </Text>
              )}
            </View>
          </View>

          {/* 中间：出牌区 */}
          <View className='play-area'>
            {state.currentPlay && state.currentPlayPlayer !== null && (
              <View style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '8rpx' }}>
                <Text style={{ fontSize: elderlyMode ? '32rpx' : '24rpx', color: '#9ca3af' }}>
                  {getTractorPlayerName(state.currentPlayPlayer, state.players[state.currentPlayPlayer].isAI)} 出牌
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
                  {tractorHandTypeName(state.currentPlay.type)}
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
            <View style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '8rpx', maxWidth: '80rpx' }}>
              {Array.from({ length: Math.min(state.players[1].hand.length, 6) }).map(
                (_, i) => (
                  <PokerCardBack key={i} size='sm' />
                )
              )}
              {state.players[1].hand.length > 6 && (
                <Text style={{ fontSize: '24rpx', color: '#9ca3af' }}>
                  +{state.players[1].hand.length - 6}
                </Text>
              )}
            </View>
          </View>
        </View>

        {/* 亮主界面 */}
        {state.phase === 'bidding' && state.currentPlayer === 0 && (
          <View style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '32rpx', padding: '32rpx 0' }}>
            <Text style={{ fontSize: elderlyMode ? '48rpx' : '40rpx', fontWeight: 'bold' }}>
              轮到您亮主
            </Text>
            <View style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '16rpx' }}>
              {(['spade', 'heart', 'club', 'diamond', 'none'] as TrumpSuit[]).map((suit) => (
                <View
                  key={suit}
                  className='action-btn action-btn-primary'
                  onClick={() => handleBid(suit)}
                >
                  <Text className='action-btn-text'>{getTrumpSuitName(suit)}</Text>
                </View>
              ))}
              <View
                className='action-btn action-btn-outline'
                onClick={handlePassBid}
              >
                <Text className='action-btn-text'>不亮</Text>
              </View>
            </View>
          </View>
        )}

        {/* 底牌显示（亮主结束后短暂显示） */}
        {state.phase === 'playing' && state.bottomCards.length > 0 && !state.bottomSettled && (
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
