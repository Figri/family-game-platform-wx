import { View, Text } from '@tarojs/components'
import { useLoad } from '@tarojs/taro'
import Taro from '@tarojs/taro'

import { useThemeStore } from '../../../stores/theme'
import { useElderlyStore } from '../../../stores/elderly'

import './index.scss'

export default function DoudizhuMenu() {
  const { darkMode } = useThemeStore()
  const { enabled: elderlyEnabled } = useElderlyStore()

  useLoad(() => {
    console.log('Doudizhu menu loaded.')
  })

  const handleNavigateToGame = () => {
    Taro.navigateTo({
      url: '/pages/doudizhu/game/index',
    })
  }

  const handleNavigateToHome = () => {
    Taro.navigateBack({ delta: 1 })
  }

  const rootClass = `${darkMode ? 'dark-mode' : ''} ${elderlyEnabled ? 'elderly-mode' : ''}`

  return (
    <View className={`doudizhu-menu ${rootClass}`}>
      <View className='menu-card'>
        <View className='menu-header'>
          <Text className='menu-icon'>扑克</Text>
          <Text className='menu-title'>选择游戏模式</Text>
          <Text className='menu-subtitle'>三人斗地主，欢乐无限</Text>
        </View>

        <View className='menu-buttons'>
          <View
            className='menu-btn menu-btn-primary'
            onClick={handleNavigateToGame}
          >
            <Text className='menu-btn-text'>单机模式（vs 2个AI）</Text>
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
          <Text className='rules-item'>1. 三人游戏，一人为地主，两人为农民</Text>
          <Text className='rules-item'>2. 每人发17张牌，留3张底牌给地主</Text>
          <Text className='rules-item'>3. 轮流出牌，后出的牌必须比前一家大</Text>
          <Text className='rules-item'>4. 炸弹可以管任何牌型（除火箭）</Text>
          <Text className='rules-item'>5. 火箭（大小王）最大</Text>
          <Text className='rules-item'>6. 谁先出完牌谁获胜</Text>
          <Text className='rules-item'>7. 春天：地主出完，农民一张未出，分数翻倍</Text>
          <Text className='rules-item'>8. 反春：农民出完，地主只出一次，分数翻倍</Text>
        </View>
      </View>
    </View>
  )
}
