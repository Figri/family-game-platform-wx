import { create } from 'zustand'
import Taro from '@tarojs/taro'

const STORAGE_KEY = 'family_game_elderly'

interface ElderlyState {
  enabled: boolean
  reduceMotion: boolean
  reducePopup: boolean
  autoHint: boolean
  setEnabled: (v: boolean) => void
  setReduceMotion: (v: boolean) => void
  setReducePopup: (v: boolean) => void
  setAutoHint: (v: boolean) => void
}

function getInitialState(): { enabled: boolean; reduceMotion: boolean; reducePopup: boolean; autoHint: boolean } {
  try {
    const raw = Taro.getStorageSync<string>(STORAGE_KEY)
    if (raw) {
      const data = JSON.parse(raw)
      if (typeof data.enabled === 'boolean') {
        return {
          enabled: data.enabled,
          reduceMotion: data.reduceMotion ?? false,
          reducePopup: data.reducePopup ?? false,
          autoHint: data.autoHint ?? false,
        }
      }
    }
  } catch {
    // ignore parse error
  }
  return {
    enabled: false,
    reduceMotion: false,
    reducePopup: false,
    autoHint: false,
  }
}

const initial = getInitialState()

function persist(state: Partial<ElderlyState>) {
  try {
    const current = useElderlyStore.getState()
    Taro.setStorageSync(
      STORAGE_KEY,
      JSON.stringify({
        enabled: state.enabled ?? current.enabled,
        reduceMotion: state.reduceMotion ?? current.reduceMotion,
        reducePopup: state.reducePopup ?? current.reducePopup,
        autoHint: state.autoHint ?? current.autoHint,
      })
    )
  } catch {
    // ignore storage error
  }
}

export const useElderlyStore = create<ElderlyState>((set) => ({
  enabled: initial.enabled,
  reduceMotion: initial.reduceMotion,
  reducePopup: initial.reducePopup,
  autoHint: initial.autoHint,
  setEnabled: (v: boolean) => {
    set({ enabled: v })
    persist({ enabled: v })
  },
  setReduceMotion: (v: boolean) => {
    set({ reduceMotion: v })
    persist({ reduceMotion: v })
  },
  setReducePopup: (v: boolean) => {
    set({ reducePopup: v })
    persist({ reducePopup: v })
  },
  setAutoHint: (v: boolean) => {
    set({ autoHint: v })
    persist({ autoHint: v })
  },
}))
