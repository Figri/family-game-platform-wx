import { View, Text } from '@tarojs/components'
import {
  type PokerCard as PokerCardType,
  isRedSuit,
  SUIT_SYMBOLS,
  RANK_DISPLAY,
} from '../lib/games/poker'

interface PokerCardProps {
  card?: PokerCardType
  faceDown?: boolean
  selected?: boolean
  onClick?: () => void
  size?: 'sm' | 'md' | 'lg'
  disabled?: boolean
}

const SIZE_STYLES = {
  sm: {
    width: '80rpx',
    height: '112rpx',
    fontSize: '28rpx',
    centerSize: '36rpx',
    cornerSize: '24rpx',
    borderRadius: '12rpx',
  },
  md: {
    width: '120rpx',
    height: '168rpx',
    fontSize: '36rpx',
    centerSize: '52rpx',
    cornerSize: '32rpx',
    borderRadius: '16rpx',
  },
  lg: {
    width: '160rpx',
    height: '224rpx',
    fontSize: '44rpx',
    centerSize: '72rpx',
    cornerSize: '40rpx',
    borderRadius: '20rpx',
  },
}

export function PokerCard({
  card,
  faceDown = false,
  selected = false,
  onClick,
  size = 'md',
  disabled = false,
}: PokerCardProps) {
  const s = SIZE_STYLES[size]

  if (faceDown || !card) {
    return (
      <View
        style={{
          width: s.width,
          height: s.height,
          borderRadius: s.borderRadius,
          border: '4rpx solid #374151',
          backgroundColor: '#16a34a',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <View
          style={{
            width: '70%',
            height: '70%',
            borderRadius: '8rpx',
            border: '2rpx solid rgba(255,255,255,0.2)',
            backgroundColor: 'rgba(255,255,255,0.1)',
          }}
        />
      </View>
    )
  }

  const isRed = isRedSuit(card.suit)
  const isJoker = card.rank === 'small-joker' || card.rank === 'big-joker'
  const color = isRed ? '#dc2626' : '#1f2937'

  return (
    <View
      onClick={disabled ? undefined : onClick}
      style={{
        width: s.width,
        height: s.height,
        borderRadius: s.borderRadius,
        border: selected ? '6rpx solid #f59e0b' : '4rpx solid #d1d5db',
        backgroundColor: '#ffffff',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        position: 'relative',
        transform: selected ? 'translateY(-16rpx)' : 'translateY(0)',
        transition: 'transform 0.15s',
        opacity: disabled ? 0.6 : 1,
        boxShadow: selected
          ? '0 8rpx 24rpx rgba(0,0,0,0.2)'
          : '0 4rpx 12rpx rgba(0,0,0,0.1)',
      }}
    >
      {/* 左上角点数 */}
      <Text
        style={{
          position: 'absolute',
          top: '6rpx',
          left: '8rpx',
          fontSize: s.cornerSize,
          fontWeight: 'bold',
          lineHeight: 1,
          color,
        }}
      >
        {RANK_DISPLAY[card.rank]}
      </Text>

      {/* 中间花色/图案 */}
      <Text
        style={{
          fontSize: s.centerSize,
          fontWeight: 'bold',
          color,
        }}
      >
        {isJoker
          ? card.rank === 'big-joker'
            ? '大王'
            : '小王'
          : SUIT_SYMBOLS[card.suit]}
      </Text>

      {/* 右下角点数（旋转） */}
      <Text
        style={{
          position: 'absolute',
          bottom: '6rpx',
          right: '8rpx',
          fontSize: s.cornerSize,
          fontWeight: 'bold',
          lineHeight: 1,
          color,
          transform: 'rotate(180deg)',
        }}
      >
        {RANK_DISPLAY[card.rank]}
      </Text>
    </View>
  )
}

/** 扑克牌背面组件（用于显示其他玩家的牌） */
export function PokerCardBack({
  count,
  size = 'md',
}: {
  count?: number
  size?: 'sm' | 'md' | 'lg'
}) {
  const s = SIZE_STYLES[size]

  return (
    <View
      style={{
        width: s.width,
        height: s.height,
        borderRadius: s.borderRadius,
        border: '4rpx solid #374151',
        backgroundColor: '#16a34a',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: '0 4rpx 12rpx rgba(0,0,0,0.1)',
      }}
    >
      <View
        style={{
          width: '70%',
          height: '70%',
          borderRadius: '8rpx',
          border: '2rpx solid rgba(255,255,255,0.2)',
          backgroundColor: 'rgba(255,255,255,0.1)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {count !== undefined && (
          <Text
            style={{
              color: '#ffffff',
              fontWeight: 'bold',
              fontSize: s.fontSize,
            }}
          >
            {count}
          </Text>
        )}
      </View>
    </View>
  )
}
