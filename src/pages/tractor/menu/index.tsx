import { View, Text } from '@tarojs/components'
import { useLoad } from '@tarojs/taro'
import Taro from '@tarojs/taro'

import { useThemeStore } from '../../../stores/theme'
import { useElderlyStore } from '../../../stores/elderly'

import './index.scss'

export default function TractorMenu() {
  const { darkMode } = useThemeStore()
  const { enabled: elderlyEnabled } = useElderlyStore()

  useLoad(() => {
    console.log('Tractor menu loaded.')
  })

  const handleNavigateToGame = () => {
    Taro.navigateTo({
      url: '/pages/tractor/game/index',
    })
  }

  const handleNavigateToHome = () => {
    Taro.navigateBack({ delta: 1 })
  }

  const rootClass = `${darkMode ? 'dark-mode' : ''} ${elderlyEnabled ? 'elderly-mode' : ''}`

  return (
    <View className={`tractor-menu ${rootClass}`}>
      <View className='menu-card'>
        <View className='menu-header'>
          <Text className='menu-icon'>扑克</Text>
          <Text className='menu-title'>选择游戏模式</Text>
          <Text className='menu-subtitle'>四人拖拉机，2v2对家配合</Text>
        </View>

        <View className='menu-buttons'>
          <View
            className='menu-btn menu-btn-primary'
            onClick={handleNavigateToGame}
          >
            <Text className='menu-btn-text'>单机模式（vs 3个AI）</Text>
          </View>

          <View
            className='menu-btn menu-btn-ghost'
            onClick={handleNavigateToHome}
          >
            <Text className='menu-btn-text'>返回首页</Text>
          </View>
        </View>
      </View>

      <View className='rules-card'>
        <View className='rules-header'>
          <Text className='rules-title'>游戏规则</Text>
        </View>
        <View className='rules-content'>
          <Text className='rules-item'>1. 四人游戏，2v2对家配合</Text>
          <Text className='rules-item'>2. 使用两副牌共108张，每人25张，8张底牌</Text>
          <Text className='rules-item'>3. 亮主：用级牌决定主牌花色</Text>
          <Text className='rules-item'>4. 主牌系统：大小王、级牌、主花色牌</Text>
          <Text className='rules-item'>5. 牌型：单张、对子、拖拉机（连对）、甩牌</Text>
          <Text className='rules-item'>6. 主牌可以管副牌</Text>
          <Text className='rules-item'>7. 哪方先出完牌，哪方获胜升级</Text>
          <Text className='rules-item'>8. 从2开始升级，先打到A的一方赢</Text>
        </View>
      </View>
    </View>
  )
}
