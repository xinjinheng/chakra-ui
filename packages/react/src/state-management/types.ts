import type { Dispatch, SetStateAction, ReactNode } from 'react'

// 状态联动类型定义
export interface StateLink {
  /** 源组件ID */
  source: string
  /** 目标组件ID */
  target: string
  /** 联动条件 */
  condition: (sourceValue: any, targetValue: any) => boolean
  /** 联动动作 */
  action: (sourceValue: any, targetValue: any) => any
  /** 联动事件类型 */
  event?: 'change' | 'click' | 'focus' | 'blur'
  /** 联动延迟（毫秒） */
  delay?: number
}

// 状态持久化类型
export interface StatePersistence {
  /** 存储键 */
  key: string
  /** 存储类型 */
  storage: 'localStorage' | 'sessionStorage'
  /** 过期时间（毫秒） */
  expires?: number
}

// 组件状态配置
export interface ComponentStateConfig {
  /** 组件唯一ID */
  id: string
  /** 初始状态 */
  initialState?: any
  /** 状态持久化配置 */
  persistence?: StatePersistence
  /** 状态变更前验证函数 */
  validate?: (value: any) => boolean | Promise<boolean>
  /** 状态变更中处理函数 */
  beforeChange?: (value: any) => any | Promise<any>
  /** 状态变更后回调函数 */
  afterChange?: (value: any) => void | Promise<void>
}

// 状态管理上下文类型
export interface StateManagementContextType {
  /** 所有组件状态 */
  states: Record<string, any>
  /** 设置组件状态 */
  setState: (id: string, value: any) => void
  /** 获取组件状态 */
  getState: (id: string) => any
  /** 注册组件状态 */
  registerState: (config: ComponentStateConfig) => void
  /** 注销组件状态 */
  unregisterState: (id: string) => void
  /** 添加状态联动 */
  addStateLink: (link: StateLink) => void
  /** 移除状态联动 */
  removeStateLink: (source: string, target: string) => void
  /** 状态变更日志 */
  stateLog: StateLogEntry[]
  /** 启用/禁用调试模式 */
  debugMode: boolean
  /** 设置调试模式 */
  setDebugMode: Dispatch<SetStateAction<boolean>>
}

// 状态日志条目类型
export interface StateLogEntry {
  /** 时间戳 */
  timestamp: Date
  /** 组件ID */
  componentId: string
  /** 状态变更前的值 */
  previousValue: any
  /** 状态变更后的值 */
  newValue: any
  /** 变更原因 */
  reason: string
}

// 状态管理Provider props
export interface StateManagementProviderProps {
  /** 子组件 */
  children: ReactNode
  /** 初始状态 */
  initialStates?: Record<string, any>
  /** 默认调试模式 */
  defaultDebugMode?: boolean
}