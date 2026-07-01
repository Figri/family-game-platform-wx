import { create } from 'zustand'
import Taro from '@tarojs/taro'

const STORAGE_KEY = 'family_game_theme'

interface ThemeState {
  darkMode: boolean
  setDarkMode: (v: boolean) => void
  toggleDarkMode: () => void
}

function getInitialState(): { darkMode: boolean } {
  try {
    const raw = Taro.getStorageSync<string>(STORAGE_KEY)
    if (raw) {
      const data = JSON.parse(raw)
      if (typeof data.darkMode === 'boolean') {
        return { darkMode: data.darkMode }
      }
    }
  } catch {
    // ignore parse error
  }
  return { darkMode: false }
}

const initial = getInitialState()

export const useThemeStore = create<ThemeState>((set) => ({
  darkMode: initial.darkMode,
  setDarkMode: (v: boolean) => {
    set({ darkMode: v })
    try {
      Taro.setStorageSync(STORAGE_KEY, JSON.stringify({ darkMode: v }))
    } catch {
      // ignore storage error
    }
  },
  toggleDarkMode: () => {
    set((state) => {
      const next = !state.darkMode
      try {
        Taro.setStorageSync(STORAGE_KEY, JSON.stringify({ darkMode: next }))
      } catch {
        // ignore storage error
      }
      return { darkMode: next }
    })
  },
}))
