import { useState, useEffect } from 'react'
import { View, Text } from '@tarojs/components'

import {
  getTodayLeaderboard,
  getWeekLeaderboard,
  getAllTimeLeaderboard,
  type LeaderboardEntry,
} from '../lib/games/tetris'

import './tetris-leaderboard.scss'

type Period = 'today' | 'week' | 'all'

export function TetrisLeaderboard() {
  const [period, setPeriod] = useState<Period>('today')
  const [entries, setEntries] = useState<LeaderboardEntry[]>([])

  useEffect(() => {
    let data: LeaderboardEntry[]
    switch (period) {
      case 'today':
        data = getTodayLeaderboard()
        break
      case 'week':
        data = getWeekLeaderboard()
        break
      case 'all':
        data = getAllTimeLeaderboard()
        break
    }
    setEntries(data.slice(0, 10))
  }, [period])

  return (
    <View className='tetris-leaderboard'>
      {/* Tabs */}
      <View className='leaderboard-tabs'>
        <View
          className={`leaderboard-tab ${period === 'today' ? 'leaderboard-tab-active' : ''}`}
          onClick={() => setPeriod('today')}
        >
          <Text className='leaderboard-tab-text'>今日</Text>
        </View>
        <View
          className={`leaderboard-tab ${period === 'week' ? 'leaderboard-tab-active' : ''}`}
          onClick={() => setPeriod('week')}
        >
          <Text className='leaderboard-tab-text'>本周</Text>
        </View>
        <View
          className={`leaderboard-tab ${period === 'all' ? 'leaderboard-tab-active' : ''}`}
          onClick={() => setPeriod('all')}
        >
          <Text className='leaderboard-tab-text'>总榜</Text>
        </View>
      </View>

      {/* Table */}
      <View className='leaderboard-table'>
        {entries.length === 0 ? (
          <View className='leaderboard-empty'>
            <Text className='leaderboard-empty-text'>暂无记录</Text>
          </View>
        ) : (
          <>
            <View className='leaderboard-row leaderboard-header-row'>
              <Text className='leaderboard-th'>排名</Text>
              <Text className='leaderboard-th'>分数</Text>
              <Text className='leaderboard-th'>模式</Text>
              <Text className='leaderboard-th leaderboard-th-time'>时间</Text>
            </View>
            {entries.map((entry, index) => (
              <View
                key={index}
                className={`leaderboard-row ${index === 0 ? 'rank-gold' : index === 1 ? 'rank-silver' : index === 2 ? 'rank-bronze' : ''}`}
              >
                <Text className='leaderboard-td'>
                  {index === 0 ? '1' : index === 1 ? '2' : index === 2 ? '3' : `${index + 1}`}
                </Text>
                <Text className='leaderboard-td leaderboard-td-score'>{entry.score}</Text>
                <Text className='leaderboard-td'>
                  {entry.mode === 'single' ? '单机' : '双人'}
                </Text>
                <Text className='leaderboard-td leaderboard-td-time'>
                  {formatDate(entry.date)}
                </Text>
              </View>
            ))}
          </>
        )}
      </View>
    </View>
  )
}

function formatDate(dateStr: string): string {
  const d = new Date(dateStr)
  const month = d.getMonth() + 1
  const day = d.getDate()
  const hour = d.getHours().toString().padStart(2, '0')
  const minute = d.getMinutes().toString().padStart(2, '0')
  return `${month}月${day}日 ${hour}:${minute}`
}
