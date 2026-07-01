import { View, Text } from '@tarojs/components'
import { type Tile, type Suit, WIND_NAMES, DRAGON_NAMES } from '../lib/games/mahjong'

interface MahjongTileProps {
  tile?: Tile
  faceDown?: boolean
  selected?: boolean
  disabled?: boolean
  onClick?: () => void
  size?: 'sm' | 'md' | 'lg'
  className?: string
}

const SUIT_COLORS: Record<Suit, string> = {
  wan: '#dc2626',   // red-600
  tiao: '#16a34a',  // green-600
  tong: '#2563eb',  // blue-600
  wind: '#0f766e',  // teal-700
  dragon: '#b45309', // amber-700
}

const SUIT_BGS: Record<Suit, string> = {
  wan: '#fef2f2',
  tiao: '#f0fdf4',
  tong: '#eff6ff',
  wind: '#f0fdfa',
  dragon: '#fffbeb',
}

const SIZE_STYLES = {
  sm: { width: '60rpx', height: '84rpx', fontSize: '32rpx', borderRadius: '12rpx' },
  md: { width: '84rpx', height: '120rpx', fontSize: '48rpx', borderRadius: '16rpx' },
  lg: { width: '108rpx', height: '152rpx', fontSize: '64rpx', borderRadius: '20rpx' },
}

export function MahjongTile({
  tile,
  faceDown = false,
  selected = false,
  disabled = false,
  onClick,
  size = 'md',
  className = '',
}: MahjongTileProps) {
  const s = SIZE_STYLES[size]

  if (faceDown || !tile) {
    return (
      <View
        className={`mahjong-tile-back ${className}`}
        style={{
          width: s.width,
          height: s.height,
          borderRadius: s.borderRadius,
          border: '4rpx solid #e5e7eb',
          backgroundColor: '#f3f4f6',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          boxShadow: '0 2rpx 8rpx rgba(0,0,0,0.08)',
        }}
      >
        <View
          style={{
            width: '60%',
            height: '60%',
            borderRadius: '8rpx',
            backgroundColor: '#d1d5db',
          }}
        />
      </View>
    )
  }

  const color = SUIT_COLORS[tile.suit]
  const bg = SUIT_BGS[tile.suit]

  const displayText =
    tile.suit === 'wind'
      ? WIND_NAMES[tile.value]
      : tile.suit === 'dragon'
        ? DRAGON_NAMES[tile.value]
        : `${tile.value}`

  const suitSymbol =
    tile.suit === 'wan'
      ? '万'
      : tile.suit === 'tiao'
        ? '条'
        : tile.suit === 'tong'
          ? '筒'
          : ''

  return (
    <View
      className={`mahjong-tile ${selected ? 'mahjong-tile-selected' : ''} ${className}`}
      onClick={disabled ? undefined : onClick}
      style={{
        width: s.width,
        height: s.height,
        borderRadius: s.borderRadius,
        border: selected ? '4rpx solid #facc15' : '4rpx solid #e5e7eb',
        backgroundColor: bg,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        boxShadow: selected
          ? '0 4rpx 16rpx rgba(250,204,21,0.4)'
          : '0 2rpx 8rpx rgba(0,0,0,0.08)',
        opacity: disabled ? 0.5 : 1,
        transform: selected ? 'scale(1.05) translateY(-6rpx)' : 'none',
        position: 'relative',
      }}
    >
      {/* 顶部小字 */}
      <Text
        style={{
          position: 'absolute',
          top: '4rpx',
          left: '8rpx',
          fontSize: '20rpx',
          color,
          opacity: 0.7,
          lineHeight: 1,
        }}
      >
        {displayText}
      </Text>

      {/* 中央大字 */}
      <Text
        style={{
          fontSize: s.fontSize,
          fontWeight: 'bold',
          color,
          lineHeight: 1,
          marginTop: '4rpx',
        }}
      >
        {displayText}
      </Text>

      {/* 底部花色 */}
      {suitSymbol && (
        <Text
          style={{
            fontSize: '28rpx',
            fontWeight: '500',
            color,
            lineHeight: 1,
            marginTop: '4rpx',
          }}
        >
          {suitSymbol}
        </Text>
      )}
    </View>
  )
}

/** 横向排列的手牌组 */
export function MahjongHand({
  tiles,
  selectedIds,
  onSelect,
  onClickTile,
  disabled = false,
  size = 'lg',
  className = '',
}: {
  tiles: Tile[]
  selectedIds?: string[]
  onSelect?: (tile: Tile) => void
  onClickTile?: (tile: Tile) => void
  disabled?: boolean
  size?: 'sm' | 'md' | 'lg'
  className?: string
}) {
  return (
    <View
      className={`mahjong-hand ${className}`}
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: '8rpx',
        justifyContent: 'center',
      }}
    >
      {tiles.map((tile) => {
        const isSelected = selectedIds?.includes(tile.id)
        return (
          <MahjongTile
            key={tile.id}
            tile={tile}
            size={size}
            selected={isSelected}
            disabled={disabled}
            onClick={() => {
              onSelect?.(tile)
              onClickTile?.(tile)
            }}
          />
        )
      })}
    </View>
  )
}

/** 碰/杠的牌组显示 */
export function MahjongExposed({
  melds,
  size = 'sm',
  className = '',
}: {
  melds: Tile[][]
  size?: 'sm' | 'md' | 'lg'
  className?: string
}) {
  return (
    <View
      className={`mahjong-exposed ${className}`}
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: '12rpx',
      }}
    >
      {melds.map((meld, idx) => (
        <View
          key={idx}
          style={{
            display: 'flex',
            gap: '4rpx',
          }}
        >
          {meld.map((tile, tIdx) => (
            <MahjongTile
              key={`${idx}-${tIdx}`}
              tile={tile}
              size={size}
              className={tIdx === 3 && meld.length === 4 ? 'ml-2' : ''}
            />
          ))}
        </View>
      ))}
    </View>
  )
}

/** 弃牌区 */
export function MahjongDiscard({
  discards,
  size = 'sm',
  className = '',
}: {
  discards: { tile: Tile; player: number }[]
  size?: 'sm' | 'md' | 'lg'
  className?: string
}) {
  return (
    <View
      className={`mahjong-discard ${className}`}
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: '6rpx',
        justifyContent: 'center',
        maxWidth: '560rpx',
      }}
    >
      {discards.map((d, idx) => (
        <MahjongTile key={idx} tile={d.tile} size={size} />
      ))}
    </View>
  )
}
