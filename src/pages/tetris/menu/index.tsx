import { useState } from 'react'
import { View, Text } from '@tarojs/components'
import { useLoad } from '@tarojs/taro'
import Taro from '@tarojs/taro'

import { TetrisLeaderboard } from '../../../components/tetris-leaderboard'
import { getHighScore } from '../../../lib/games/tetris'

import { useThemeStore } from '../../../stores/theme'
import { useElderlyStore } from '../../../stores/elderly'

import './index.scss'

export default function TetrisMenu() {
  const { darkMode } = useThemeStore()
  const { enabled: elderlyEnabled } = useElderlyStore()
  const [highScore, setHighScore] = useState(0)

  useLoad(() => {
    setHighScore(getHighScore())
  })

  const handleNavigateToGame = (mode: 'single' | 'duo') => {
    Taro.navigateTo({
      url: `/pages/tetris/game/index?mode=${mode}`,
    })
  }

  const handleNavigateToHome = () => {
    Taro.navigateBack({ delta: 1 })
  }

  const rootClass = `${darkMode ? 'dark-mode' : ''} ${elderlyEnabled ? 'elderly-mode' : ''}`

  return (
    <View className={`tetris-menu ${rootClass}`}>
      <View className='menu-card'>
        <View className='menu-header'>
          <Text className='menu-icon'>🟦</Text>
          <Text className='menu-title'>选择游戏模式</Text>
          {highScore > 0 && (
            <Text className='menu-highscore'>最高分: {highScore}</Text>
          )}
        </View>

        <View className='menu-buttons'>
          <View
            className='menu-btn menu-btn-primary'
            onClick={() => handleNavigateToGame('single')}
          >
            <Text className='menu-btn-icon'>🟦</Text>
            <Text className='menu-btn-text'>单机模式</Text>
          </View>

          <View
            className='menu-btn menu-btn-outline'
            onClick={() => handleNavigateToGame('duo')}
          >
            <Text className='menu-btn-icon'>👥</Text>
            <Text className='menu-btn-text'>双人对战</Text>
          </View>

          <View
            className='menu-btn menu-btn-ghost'
            onClick={handleNavigateToHome}
          >
            <Text className='menu-btn-text'>← 返回首页</Text>
          </View>
        </View>
      </View>

      <View className='leaderboard-card'>
        <View className='leaderboard-header'>
          <Text className='leaderboard-title'>🏆 排行榜</Text>
        </View>
        <TetrisLeaderboard />
      </View>
    </View>
  )
}
