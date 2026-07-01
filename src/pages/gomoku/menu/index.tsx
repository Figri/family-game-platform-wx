import { View, Text } from '@tarojs/components'
import { useLoad } from '@tarojs/taro'
import Taro from '@tarojs/taro'

import { useThemeStore } from '../../../stores/theme'
import { useElderlyStore } from '../../../stores/elderly'

import './index.scss'

export default function GomokuMenu() {
  const { darkMode } = useThemeStore()
  const { enabled: elderlyEnabled } = useElderlyStore()

  useLoad(() => {
    console.log('Gomoku menu loaded.')
  })

  const handleNavigateToGame = (mode: 'pve' | 'pvp') => {
    Taro.navigateTo({
      url: `/pages/gomoku/game/index?mode=${mode}`,
    })
  }

  const handleNavigateToHome = () => {
    Taro.navigateBack({ delta: 1 })
  }

  const rootClass = `${darkMode ? 'dark-mode' : ''} ${elderlyEnabled ? 'elderly-mode' : ''}`

  return (
    <View className={`gomoku-menu ${rootClass}`}>
      <View className='menu-card'>
        <View className='menu-header'>
          <Text className='menu-icon'>⚫⚪</Text>
          <Text className='menu-title'>选择游戏模式</Text>
        </View>

        <View className='menu-buttons'>
          <View
            className='menu-btn menu-btn-primary'
            onClick={() => handleNavigateToGame('pve')}
          >
            <Text className='menu-btn-icon'>🤖</Text>
            <Text className='menu-btn-text'>人机对战</Text>
          </View>

          <View
            className='menu-btn menu-btn-outline'
            onClick={() => handleNavigateToGame('pvp')}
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
    </View>
  )
}
