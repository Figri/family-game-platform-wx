import { View, Text } from '@tarojs/components'
import { useLoad } from '@tarojs/taro'
import Taro from '@tarojs/taro'

import { useThemeStore } from '../../../stores/theme'
import { useElderlyStore } from '../../../stores/elderly'

import './index.scss'

export default function GuandanMenu() {
  const { darkMode } = useThemeStore()
  const { enabled: elderlyEnabled } = useElderlyStore()

  useLoad(() => {
    console.log('Guandan menu loaded.')
  })

  const handleNavigateToGame = () => {
    Taro.navigateTo({
      url: '/pages/guandan/game/index',
    })
  }

  const handleNavigateToHome = () => {
    Taro.navigateBack({ delta: 1 })
  }

  const rootClass = `${darkMode ? 'dark-mode' : ''} ${elderlyEnabled ? 'elderly-mode' : ''}`

  return (
    <View className={`guandan-menu ${rootClass}`}>
      <View className='menu-card'>
        <View className='menu-header'>
          <Text className='menu-icon'>扑克</Text>
          <Text className='menu-title'>选择游戏模式</Text>
          <Text className='menu-subtitle'>四人掼蛋，2v2对家配合</Text>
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
          <Text className='rules-item'>2. 使用两副牌共108张，每人27张</Text>
          <Text className='rules-item'>3. 基本牌型：单张、对子、三张、三带二、顺子、同花顺</Text>
          <Text className='rules-item'>4. 炸弹：4-10张同点数，可管任何非炸弹牌型</Text>
          <Text className='rules-item'>5. 火箭：四张王，最大牌型</Text>
          <Text className='rules-item'>6. 级牌：当前等级的牌比大王还大</Text>
          <Text className='rules-item'>7. 哪方先出完牌，哪方获胜</Text>
          <Text className='rules-item'>8. 从2开始升级，先打到A的一方赢</Text>
        </View>
      </View>
    </View>
  )
}
