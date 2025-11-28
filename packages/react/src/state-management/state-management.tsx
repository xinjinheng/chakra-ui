import React, { createContext, useContext, useState, useEffect, useCallback } from 'react'
import type { Dispatch, SetStateAction } from 'react'
import type {
  StateManagementContextType,
  StateManagementProviderProps,
  ComponentStateConfig,
  StateLink,
  StateLogEntry
} from './types'

// 创建状态管理上下文
const StateManagementContext = createContext<StateManagementContextType | undefined>(undefined)

// 自定义Hook，用于获取状态管理上下文
export const useStateManagement = () => {
  const context = useContext(StateManagementContext)
  if (!context) {
    throw new Error('useStateManagement must be used within a StateManagementProvider')
  }
  return context
}

// 状态管理Provider组件
export const StateManagementProvider = ({ children, initialStates = {}, defaultDebugMode = false }: StateManagementProviderProps) => {
  // 组件状态存储
  const [states, setStates] = useState<Record<string, any>>(initialStates)
  // 状态联动存储
  const [stateLinks, setStateLinks] = useState<StateLink[]>([])
  // 状态变更日志
  const [stateLog, setStateLog] = useState<StateLogEntry[]>([])
  // 调试模式
  const [debugMode, setDebugMode] = useState<boolean>(defaultDebugMode)

  // 加载持久化状态
  useEffect(() => {
    const loadPersistence = () => {
      const savedStates: Record<string, any> = {}
      // 从localStorage加载
      Object.keys(localStorage).forEach(key => {
        if (key.startsWith('chakra-state:')) {
          try {
            const saved = JSON.parse(localStorage.getItem(key) || '{}')
            // 检查是否过期
            if (!saved.expires || saved.expires > Date.now()) {
              savedStates[key.replace('chakra-state:', '')] = saved.value
            }
          } catch (e) {
            console.error('Failed to parse state from localStorage:', e)
          }
        }
      })
      // 从sessionStorage加载
      Object.keys(sessionStorage).forEach(key => {
        if (key.startsWith('chakra-state:')) {
          try {
            const saved = JSON.parse(sessionStorage.getItem(key) || '{}')
            // 检查是否过期
            if (!saved.expires || saved.expires > Date.now()) {
              savedStates[key.replace('chakra-state:', '')] = saved.value
            }
          } catch (e) {
            console.error('Failed to parse state from sessionStorage:', e)
          }
        }
      })
      setStates(prev => ({ ...prev, ...savedStates }))
    }

    loadPersistence()
  }, [])

  // 保存持久化状态
  useEffect(() => {
    const savePersistence = () => {
      Object.entries(states).forEach(([id, value]) => {
        // 这里需要获取组件的持久化配置，暂时假设所有状态都需要持久化
        // 实际实现中需要在registerState时存储持久化配置
        const storage = localStorage
        const key = `chakra-state:${id}`
        storage.setItem(key, JSON.stringify({ value, expires: Date.now() + 24 * 60 * 60 * 1000 })) // 24小时过期
      })
    }

    savePersistence()
  }, [states])

  // 添加状态变更日志
  const addStateLog = useCallback((componentId: string, previousValue: any, newValue: any, reason: string) => {
    if (debugMode) {
      setStateLog(prev => [
        ...prev,
        {
          timestamp: new Date(),
          componentId,
          previousValue,
          newValue,
          reason
        }
      ])
    }
  }, [debugMode])

  // 设置组件状态
  const setState = useCallback((id: string, value: any, reason = 'manual') => {
    setStates(prev => {
      const previousValue = prev[id]
      // 如果值没有变化，不需要更新
      if (previousValue === value) return prev
      
      // 添加状态变更日志
      addStateLog(id, previousValue, value, reason)
      
      return {
        ...prev,
        [id]: value
      }
    })
  }, [addStateLog])

  // 获取组件状态
  const getState = useCallback((id: string) => {
    return states[id]
  }, [states])

  // 注册组件状态
  const registerState = useCallback((config: ComponentStateConfig) => {
    const { id, initialState, persistence } = config
    setStates(prev => {
      // 如果状态已存在，不覆盖
      if (prev[id] !== undefined) return prev
      
      return {
        ...prev,
        [id]: initialState
      }
    })

    // 这里可以存储持久化配置，用于后续保存
  }, [])

  // 注销组件状态
  const unregisterState = useCallback((id: string) => {
    setStates(prev => {
      const newStates = { ...prev }
      delete newStates[id]
      return newStates
    })

    // 从持久化存储中移除
    localStorage.removeItem(`chakra-state:${id}`)
    sessionStorage.removeItem(`chakra-state:${id}`)
  }, [])

  // 添加状态联动
  const addStateLink = useCallback((link: StateLink) => {
    setStateLinks(prev => [...prev, link])
  }, [])

  // 移除状态联动
  const removeStateLink = useCallback((source: string, target: string) => {
    setStateLinks(prev => prev.filter(link => link.source !== source || link.target !== target))
  }, [])

  // 处理状态联动
  useEffect(() => {
    const handleStateLinks = () => {
      stateLinks.forEach(link => {
        const sourceValue = states[link.source]
        const targetValue = states[link.target]

        // 检查联动条件
        if (link.condition(sourceValue, targetValue)) {
          // 执行联动动作
          const newValue = link.action(sourceValue, targetValue)
          // 更新目标组件状态
          setState(link.target, newValue, `link:${link.source}->${link.target}`)
        }
      })
    }

    handleStateLinks()
  }, [states, stateLinks, setState])

  // 提供给上下文的值
  const contextValue = {
    states,
    setState,
    getState,
    registerState,
    unregisterState,
    addStateLink,
    removeStateLink,
    stateLog,
    debugMode,
    setDebugMode
  }

  return (
    <StateManagementContext.Provider value={contextValue}>
      {children}
    </StateManagementContext.Provider>
  )
}

export default StateManagementProvider