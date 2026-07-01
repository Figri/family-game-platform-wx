import { create } from 'zustand'
import Taro from '@tarojs/taro'

const STORAGE_KEY = 'family_game_user'

const AVATARS = [
  '🐶', '🐱', '🐭', '🐹', '🐰', '🦊',
  '🐻', '🐼', '🐨', '🐯', '🦁', '🐮',
]

function generateGuestId(): string {
  const num = Math.floor(1000 + Math.random() * 9000)
  return `玩家${num}`
}

interface UserState {
  nickname: string
  avatar: string
  setNickname: (name: string) => void
  setAvatar: (avatar: string) => void
}

function getInitialState(): { nickname: string; avatar: string } {
  try {
    const raw = Taro.getStorageSync<string>(STORAGE_KEY)
    if (raw) {
      const data = JSON.parse(raw)
      if (data.nickname && data.avatar) {
        return data
      }
    }
  } catch {
    // ignore parse error
  }
  return {
    nickname: generateGuestId(),
    avatar: AVATARS[Math.floor(Math.random() * AVATARS.length)],
  }
}

const initial = getInitialState()

export const useUserStore = create<UserState>((set) => ({
  nickname: initial.nickname,
  avatar: initial.avatar,
  setNickname: (name: string) => {
    set({ nickname: name })
    try {
      const current = useUserStore.getState()
      Taro.setStorageSync(STORAGE_KEY, JSON.stringify({ nickname: name, avatar: current.avatar }))
    } catch {
      // ignore storage error
    }
  },
  setAvatar: (avatar: string) => {
    set({ avatar })
    try {
      const current = useUserStore.getState()
      Taro.setStorageSync(STORAGE_KEY, JSON.stringify({ nickname: current.nickname, avatar }))
    } catch {
      // ignore storage error
    }
  },
}))

export { AVATARS }
