import { View, Text, Button } from '@tarojs/components'
import { useLoad } from '@tarojs/taro'
import Taro from '@tarojs/taro'
import { useEffect } from 'react'

import { games } from '../../data/games'
import { useUserStore } from '../../stores/user'
import { useThemeStore } from '../../stores/theme'
import { useElderlyStore } from '../../stores/elderly'

import './index.scss'

export default function Index() {
  const { nickname, avatar } = useUserStore()
  const { darkMode } = useThemeStore()
  const { enabled: elderlyEnabled } = useElderlyStore()

  useLoad(() => {
    console.log('Page loaded.')
  })

  useEffect(() => {
    const pageClass = darkMode ? 'dark-mode' : ''
    if (pageClass) {
      Taro.setPageStyle?.({ style: { pageStyle: 'custom' } })
    }
  }, [darkMode])

  const handleNavigateToGame = (gameId: string) => {
    Taro.navigateTo({
      url: `/pages/${gameId}/menu/index`,
    })
  }

  const handleNavigateToSettings = () => {
    Taro.navigateTo({
      url: '/pages/settings/index',
    })
  }

  const rootClass = `${darkMode ? 'dark-mode' : ''} ${elderlyEnabled ? 'elderly-mode' : ''}`

  return (
    <View className={`index ${rootClass}`}>
      {/* 顶部用户信息 */}
      <View
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '32rpx',
          backgroundColor: darkMode ? '#1f2937' : '#ffffff',
          marginBottom: '24rpx',
          borderRadius: '0 0 24rpx 24rpx',
          boxShadow: '0 4rpx 12rpx rgba(0,0,0,0.06)',
        }}
      >
        <View style={{ display: 'flex', alignItems: 'center' }}>
          <View
            style={{
              width: '96rpx',
              height: '96rpx',
              borderRadius: '48rpx',
              backgroundColor: '#dcfce7',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '56rpx',
              marginRight: '24rpx',
            }}
          >
            <Text>{avatar}</Text>
          </View>
          <View>
            <Text
              style={{
                fontSize: elderlyEnabled ? '48rpx' : '40rpx',
                fontWeight: 700,
                color: darkMode ? '#e5e7eb' : '#1f2937',
              }}
            >
              {nickname}
            </Text>
            <Text
              style={{
                fontSize: elderlyEnabled ? '36rpx' : '28rpx',
                color: '#9ca3af',
                display: 'block',
                marginTop: '4rpx',
              }}
            >
              欢迎来到家庭棋牌
            </Text>
          </View>
        </View>
        <Button
          className='btn-primary'
          style={{ padding: '16rpx 32rpx', fontSize: elderlyEnabled ? '40rpx' : '32rpx' }}
          onClick={handleNavigateToSettings}
        >
          设置
        </Button>
      </View>

      {/* 游戏卡片网格 */}
      <View
        style={{
          display: 'grid',
          gridTemplateColumns: '1fr 1fr',
          gap: '24rpx',
          padding: '24rpx',
        }}
      >
        {games.map((game) => (
          <View
            key={game.id}
            className='game-card'
            style={{ borderTop: `8rpx solid ${game.color}` }}
            onClick={() => handleNavigateToGame(game.id)}
          >
            <Text className='game-icon'>{game.icon}</Text>
            <Text className='game-title' style={{ color: game.color }}>
              {game.name}
            </Text>
            <Text className='game-desc'>{game.desc}</Text>
            <Text className='game-players'>{game.players}人游戏</Text>
          </View>
        ))}
      </View>
    </View>
  )
}
