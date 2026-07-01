export interface GameInfo {
  id: string
  name: string
  icon: string
  desc: string
  players: number
  color: string
}

export const games: GameInfo[] = [
  {
    id: 'doudizhu',
    name: '斗地主',
    icon: '🃏',
    desc: '经典三人斗地主',
    players: 3,
    color: '#ef4444',
  },
  {
    id: 'guandan',
    name: '掼蛋',
    icon: '🥚',
    desc: '四人升级扑克',
    players: 4,
    color: '#f59e0b',
  },
  {
    id: 'tractor',
    name: '拖拉机',
    icon: '🚜',
    desc: '经典四人升级',
    players: 4,
    color: '#84cc16',
  },
  {
    id: 'mahjong',
    name: '四川麻将',
    icon: '🀄',
    desc: '血战到底',
    players: 4,
    color: '#06b6d4',
  },
  {
    id: 'gomoku',
    name: '五子棋',
    icon: '⚫',
    desc: '经典五子连珠',
    players: 2,
    color: '#8b5cf6',
  },
  {
    id: 'tetris',
    name: '俄罗斯方块',
    icon: '🟦',
    desc: '经典消行对战',
    players: 1,
    color: '#3b82f6',
  },
  {
    id: 'snake',
    name: '贪吃蛇',
    icon: '🐍',
    desc: '经典吃豆竞技',
    players: 1,
    color: '#10b981',
  },
]
