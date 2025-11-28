import React, { useEffect } from 'react'
import { useStateManagement } from './state-management'
import type { ComponentStateConfig, StateLink } from './types'

export interface WithStateLinkProps extends ComponentStateConfig {
  /** 组件状态变更事件 */
  onChange?: (value: any) => void
  /** 组件当前值 */
  value?: any
  /** 状态联动配置 */
  links?: StateLink[]
}

// 高阶组件：为组件添加状态联动支持
export function withStateLink<P extends object>(Component: React.ComponentType<P>) {
  const WithStateLinkComponent: React.FC<P & WithStateLinkProps> = (props) => {
    const { id, initialState, persistence, validate, beforeChange, afterChange, onChange, value, links, ...rest } = props
    const { states, setState, registerState, unregisterState, addStateLink, removeStateLink } = useStateManagement()

    // 注册组件状态
    useEffect(() => {
      if (id) {
        registerState({ id, initialState, persistence, validate, beforeChange, afterChange })
        // 添加状态联动
        if (links) {
          links.forEach(link => addStateLink(link))
        }
        
        return () => {
          // 注销组件状态
          unregisterState(id)
          // 移除状态联动
          if (links) {
            links.forEach(link => removeStateLink(link.source, link.target))
          }
        }
      }
    }, [id, initialState, persistence, validate, beforeChange, afterChange, links, registerState, unregisterState, addStateLink, removeStateLink])

    // 处理组件状态变更
    const handleChange = async (newValue: any) => {
      try {
        // 状态变更前验证
        if (validate && !(await validate(newValue))) {
          console.warn(`Validation failed for component ${id}:`, newValue)
          return
        }

        // 状态变更中处理
        const processedValue = beforeChange ? await beforeChange(newValue) : newValue

        // 更新状态
        setState(id, processedValue, 'component-change')

        // 状态变更后回调
        if (afterChange) {
          await afterChange(processedValue)
        }

        // 调用原始onChange回调
        if (onChange) {
          onChange(processedValue)
        }
      } catch (e) {
        console.error(`Error handling state change for component ${id}:`, e)
      }
    }

    // 确定组件的当前值
    const currentValue = value !== undefined ? value : states[id]

    // 将状态管理相关属性传递给组件
    return (
      <Component
        {...rest as P}
        value={currentValue}
        onChange={(e: any) => {
          // 根据组件类型获取值
          const newValue = e.target ? e.target.value : e
          handleChange(newValue)
        }}
      />
    )
  }

  WithStateLinkComponent.displayName = `WithStateLink(${Component.displayName || Component.name})`

  return WithStateLinkComponent
}