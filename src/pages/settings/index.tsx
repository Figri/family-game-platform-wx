import { useState } from 'react'
import { View, Text, Button, Input, Switch } from '@tarojs/components'
import { useLoad } from '@tarojs/taro'

import { useUserStore, AVATARS } from '../../stores/user'
import { useThemeStore } from '../../stores/theme'
import { useElderlyStore } from '../../stores/elderly'

export default function Settings() {
  const { nickname, avatar, setNickname, setAvatar } = useUserStore()
  const { darkMode, toggleDarkMode } = useThemeStore()
  const { enabled, reduceMotion, reducePopup, autoHint, setEnabled, setReduceMotion, setReducePopup, setAutoHint } =
    useElderlyStore()

  const [inputName, setInputName] = useState(nickname)

  useLoad(() => {
    console.log('Settings page loaded.')
  })

  const handleSaveNickname = () => {
    const trimmed = inputName.trim()
    if (trimmed) {
      setNickname(trimmed)
    }
  }

  const rootClass = `${darkMode ? 'dark-mode' : ''} ${enabled ? 'elderly-mode' : ''}`

  return (
    <View
      className={rootClass}
      style={{
        minHeight: '100vh',
        backgroundColor: darkMode ? '#111827' : '#f3f4f6',
        paddingBottom: '48rpx',
      }}
    >
      {/* 主题切换 */}
      <View className='setting-item' style={{ marginTop: '24rpx' }}>
        <Text className='setting-label'>深色模式</Text>
        <Switch checked={darkMode} onChange={toggleDarkMode} color='#16a34a' />
      </View>

      {/* 老人模式 */}
      <View className='setting-item'>
        <Text className='setting-label'>老人模式</Text>
        <Switch checked={enabled} onChange={setEnabled} color='#16a34a' />
      </View>

      {enabled && (
        <>
          <View className='setting-item' style={{ paddingLeft: '64rpx' }}>
            <Text className='setting-label'>减少动画</Text>
            <Switch checked={reduceMotion} onChange={setReduceMotion} color='#16a34a' />
          </View>
          <View className='setting-item' style={{ paddingLeft: '64rpx' }}>
            <Text className='setting-label'>减少弹窗</Text>
            <Switch checked={reducePopup} onChange={setReducePopup} color='#16a34a' />
          </View>
          <View className='setting-item' style={{ paddingLeft: '64rpx' }}>
            <Text className='setting-label'>自动提示</Text>
            <Switch checked={autoHint} onChange={setAutoHint} color='#16a34a' />
          </View>
        </>
      )}

      {/* 昵称修改 */}
      <View className='setting-item' style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '16rpx' }}>
        <Text className='setting-label'>昵称</Text>
        <View style={{ display: 'flex', width: '100%', gap: '16rpx' }}>
          <Input
            type='text'
            value={inputName}
            onInput={(e) => setInputName((e.detail as any).value)}
            placeholder='请输入昵称'
            style={{
              flex: 1,
              padding: '20rpx 24rpx',
              backgroundColor: darkMode ? '#374151' : '#f3f4f6',
              color: darkMode ? '#e5e7eb' : '#1f2937',
              borderRadius: '12rpx',
              fontSize: '36rpx',
            }}
          />
          <Button
            className='btn-primary'
            style={{ padding: '16rpx 32rpx', fontSize: '32rpx' }}
            onClick={handleSaveNickname}
          >
            保存
          </Button>
        </View>
      </View>

      {/* 头像选择 */}
      <View
        style={{
          backgroundColor: darkMode ? '#1f2937' : '#ffffff',
          marginTop: '24rpx',
          padding: '32rpx',
        }}
      >
        <Text
          className='setting-label'
          style={{ display: 'block', marginBottom: '24rpx' }}
        >
          选择头像
        </Text>
        <View className='avatar-grid'>
          {AVATARS.map((item) => (
            <View
              key={item}
              className={`avatar-item ${avatar === item ? 'active' : ''}`}
              onClick={() => setAvatar(item)}
            >
              <Text>{item}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  )
}
