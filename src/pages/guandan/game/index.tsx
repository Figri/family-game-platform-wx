import { useState, useEffect, useCallback, useRef } from 'react'
import { View, Text } from '@tarojs/components'
import Taro from '@tarojs/taro'

import {
  type GuandanState,
  type PlayerIndex,
  type GuandanPlayAction,
  createGuandanInitialState,
  doGuandanPlay,
  aiGuandanPlayDecision,
  getGuandanPlayerName,
  getTeammate,
  guandanHandTypeName,
  detectGuandanPattern,
  canPlayGuandanBeat,
  suggestGuandanPlay,
} from '../../../lib/games/guandan'
import { PokerCard as PokerCardComponent, PokerCardBack } from '../../../components/poker-card'
import { useElderlyStore } from '../../../stores/elderly'

import './index.scss'

export default function GuandanGamePage() {
  const [state, setState] = useState<GuandanState>(createGuandanInitialState)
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
    if (state.phase === 'playing' && state.players[state.currentPlayer].isAI) {
      timerRef.current = setTimeout(() => {
        const action = aiGuandanPlayDecision(state)
        setState((prev) => {
          const newState = doGuandanPlay(prev, action)
          if (action.type === 'pass') {
            setMessage(
              `${getGuandanPlayerName(prev.currentPlayer, true)} 不出`
            )
          } else {
            const pattern = detectGuandanPattern(action.cards, prev.currentLevel)
            setMessage(
              `${getGuandanPlayerName(prev.currentPlayer, true)} 出了 ${pattern ? guandanHandTypeName(pattern.type) : ''}`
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
    const content = `赢家: ${state.winner !== null ? getGuandanPlayerName(state.winner, state.players[state.winner].isAI) : ''}\n获胜方: ${state.winningTeam === 0 ? '我方（玩家+对家）' : '对方（左方+右方）'}\n当前级牌: ${state.currentLevel}`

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
  }, [showResult, state.phase, state.winner, state.winningTeam, state.currentLevel])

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
    if (!canPlayGuandanBeat(cards, state.currentPlay, state.currentLevel)) {
      setMessage('出牌不符合规则或管不上')
      return
    }
    const action: GuandanPlayAction = { type: 'play', cards }
    setState((prev) => doGuandanPlay(prev, action))
    setSelectedCards(new Set())
    const pattern = detectGuandanPattern(cards, state.currentLevel)
    setMessage(`您出了 ${pattern ? guandanHandTypeName(pattern.type) : ''}`)
  }, [getSelectedCards, state.currentPlay, state.currentLevel])

  // 玩家不出
  const handlePass = useCallback(() => {
    if (
      state.currentPlay === null ||
      state.currentPlayPlayer === 0
    ) {
      setMessage('您是首家，必须出牌')
      return
    }
    const action: GuandanPlayAction = { type: 'pass' }
    setState((prev) => doGuandanPlay(prev, action))
    setSelectedCards(new Set())
    setMessage('您选择不出')
  }, [state.currentPlay, state.currentPlayPlayer])

  // 提示
  const handleHint = useCallback(() => {
    const hand = state.players[0].hand
    const suggestion = suggestGuandanPlay(hand, state.currentPlay, state.currentLevel)
    if (!suggestion) {
      setMessage('没有牌能管上，建议不出')
      return
    }
    const ids = new Set(suggestion.map((c) => c.id))
    setSelectedCards(ids)
    setMessage('已为您推荐出牌')
  }, [state.players, state.currentPlay, state.currentLevel])

  // 重新开始
  const handleRestart = useCallback(() => {
    setState(createGuandanInitialState())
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
  const renderPlayerInfo = (index: PlayerIndex) => {
    const player = state.players[index]
    const isCurrent = state.currentPlayer === index && state.phase === 'playing'
    const isTeammate = getTeammate(0) === index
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
              {getGuandanPlayerName(index, player.isAI)}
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
    <View className={`guandan-game ${rootClass}`}>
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
              掼蛋
            </Text>
            <Text style={{ fontSize: elderlyMode ? '32rpx' : '24rpx', color: '#9ca3af' }}>
              {state.phase === 'playing'
                ? `级牌: ${state.currentLevel}`
                : state.phase === 'finished'
                  ? '游戏结束'
                  : '进贡阶段'}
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
              我方:玩家+{getGuandanPlayerName(2, true)}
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
                  {getGuandanPlayerName(state.currentPlayPlayer, state.players[state.currentPlayPlayer].isAI)} 出牌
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
                  {guandanHandTypeName(state.currentPlay.type)}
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
