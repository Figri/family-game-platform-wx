import { useState } from 'react'
import { View, Text, Switch } from '@tarojs/components'
import { useLoad } from '@tarojs/taro'
import Taro from '@tarojs/taro'

import { type GameRules, DEFAULT_RULES } from '../../../lib/games/sichuan-mahjong'
import { useThemeStore } from '../../../stores/theme'
import { useElderlyStore } from '../../../stores/elderly'

import './index.scss'

export default function MahjongMenu() {
  const { darkMode } = useThemeStore()
  const { enabled: elderlyEnabled } = useElderlyStore()

  const [rules, setRules] = useState<GameRules>(DEFAULT_RULES)
  const [showRules, setShowRules] = useState(false)

  useLoad(() => {
    console.log('Mahjong menu loaded.')
  })

  const toggleRule = (key: keyof GameRules) => {
    setRules((prev) => ({ ...prev, [key]: !prev[key] }))
  }

  const startGame = () => {
    const params = new URLSearchParams()
    ;(Object.keys(rules) as Array<keyof GameRules>).forEach((key) => {
      params.set(key, String(rules[key]))
    })
    Taro.navigateTo({
      url: `/pages/mahjong/game/index?${params.toString()}`,
    })
  }

  const handleBack = () => {
    Taro.navigateBack({ delta: 1 })
  }

  const rootClass = `${darkMode ? 'dark-mode' : ''} ${elderlyEnabled ? 'elderly-mode' : ''}`

  return (
    <View className={`mahjong-menu ${rootClass}`}>
      <View className='menu-card'>
        <View className='menu-header'>
          <Text className='menu-icon'>🀄</Text>
          <Text className='menu-title'>选择游戏模式</Text>
          <Text className='menu-subtitle'>四川麻将血战到底，四人竞技</Text>
        </View>

        <View className='menu-buttons'>
          <View className='menu-btn menu-btn-primary' onClick={startGame}>
            <Text className='menu-btn-icon'>🤖</Text>
            <Text className='menu-btn-text'>单机模式（vs 3个AI）</Text>
          </View>

          <View
            className='menu-btn menu-btn-outline'
            onClick={() => setShowRules((v) => !v)}
          >
            <Text className='menu-btn-icon'>⚙️</Text>
            <Text className='menu-btn-text'>
              {showRules ? '收起规则配置' : '规则配置'}
            </Text>
          </View>

          {showRules && (
            <View className='rules-panel'>
              <Text className='rules-title'>规则配置</Text>

              <View className='rules-list'>
                <RuleSwitch
                  label='可碰'
                  checked={rules.enablePong}
                  onChange={() => toggleRule('enablePong')}
                />
                <RuleSwitch
                  label='可明杠'
                  checked={rules.enableMingKong}
                  onChange={() => toggleRule('enableMingKong')}
                />
                <RuleSwitch
                  label='可暗杠'
                  checked={rules.enableAnKong}
                  onChange={() => toggleRule('enableAnKong')}
                />
                <RuleSwitch
                  label='可补杠'
                  checked={rules.enableBuKong}
                  onChange={() => toggleRule('enableBuKong')}
                />
                <RuleSwitch
                  label='可抢杠胡'
                  checked={rules.enableQiangGangHu}
                  onChange={() => toggleRule('enableQiangGangHu')}
                />
                <RuleSwitch
                  label='点炮胡'
                  checked={rules.enableDianPao}
                  onChange={() => toggleRule('enableDianPao')}
                />
                <RuleSwitch
                  label='自摸加番'
                  checked={rules.enableZiMoFan}
                  onChange={() => toggleRule('enableZiMoFan')}
                />
                <RuleSwitch
                  label='杠上开花'
                  checked={rules.enableGangShangKaiHua}
                  onChange={() => toggleRule('enableGangShangKaiHua')}
                />
                <RuleSwitch
                  label='海底捞月'
                  checked={rules.enableHaiDiLaoYue}
                  onChange={() => toggleRule('enableHaiDiLaoYue')}
                />
                <RuleSwitch
                  label='换三张'
                  checked={rules.enableSwapThree}
                  onChange={() => toggleRule('enableSwapThree')}
                />
                <RuleSwitch
                  label='定缺'
                  checked={rules.enableLack}
                  onChange={() => toggleRule('enableLack')}
                />
              </View>

              <View
                className='menu-btn menu-btn-ghost'
                onClick={() => setRules(DEFAULT_RULES)}
              >
                <Text className='menu-btn-text'>恢复默认规则</Text>
              </View>
            </View>
          )}

          <View className='menu-btn menu-btn-ghost' onClick={handleBack}>
            <Text className='menu-btn-text'>← 返回首页</Text>
          </View>
        </View>
      </View>

      {/* 游戏规则 */}
      <View className='rules-card'>
        <Text className='rules-card-title'>游戏规则</Text>
        <View className='rules-card-list'>
          <Text className='rules-card-item'>1. 四人游戏，使用108张牌（无花牌）</Text>
          <Text className='rules-card-item'>2. 每人发13张牌，轮流摸牌出牌</Text>
          <Text className='rules-card-item'>3. 定缺：选择一门花色必须打完才能胡牌</Text>
          <Text className='rules-card-item'>4. 换三张：与对家交换三张同花色牌</Text>
          <Text className='rules-card-item'>5. 可碰、可杠（明杠/暗杠/补杠）</Text>
          <Text className='rules-card-item'>6. 血战到底：一家胡牌后，其余继续直到三家胡</Text>
          <Text className='rules-card-item'>7. 自摸加番，杠上开花、海底捞月额外加番</Text>
          <Text className='rules-card-item'>8. 胡牌公式：4副（顺子/刻子）+ 1对将</Text>
        </View>
      </View>
    </View>
  )
}

function RuleSwitch({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: () => void
}) {
  return (
    <View className='rule-switch-row'>
      <Text className='rule-switch-label'>{label}</Text>
      <Switch
        checked={checked}
        onChange={onChange}
        color='#16a34a'
      />
    </View>
  )
}
