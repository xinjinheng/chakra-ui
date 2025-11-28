import React from 'react'
import { useStateManagement } from './state-management'
import { Box, Button, Heading, Table, Thead, Tbody, Tr, Th, Td, Text, Divider, Switch, HStack, VStack } from '../components'

// 状态调试器组件
export const StateDebugger = () => {
  const { states, stateLinks, stateLog, debugMode, setDebugMode } = useStateManagement()

  // 如果调试模式未启用，不显示调试器
  if (!debugMode) {
    return (
      <Box position="fixed" bottom="4" right="4" zIndex="docked">
        <Button
          size="sm"
          variant="ghost"
          onClick={() => setDebugMode(true)}
        >
          显示状态调试器
        </Button>
      </Box>
    )
  }

  // 生成状态关系图的SVG
  const renderStateGraph = () => {
    const components = Object.keys(states)
    const width = 600
    const height = 400
    const componentRadius = 30
    const spacing = 100

    // 计算组件位置（简单的水平布局）
    const componentPositions = components.reduce((acc, component, index) => {
      acc[component] = {
        x: 50 + index * spacing,
        y: height / 2
      }
      return acc
    }, {} as Record<string, { x: number, y: number }>)

    return (
      <Box width="100%" height="400" borderWidth="1px" borderRadius="md" p="4" overflow="auto">
        <Heading size="sm" mb="4">状态关系图</Heading>
        <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`}>
          {/* 绘制联动连线 */}
          {stateLinks.map((link, index) => {
            const sourcePos = componentPositions[link.source]
            const targetPos = componentPositions[link.target]
            if (!sourcePos || !targetPos) return null

            return (
              <g key={`link-${index}`}>
                <line
                  x1={sourcePos.x + componentRadius}
                  y1={sourcePos.y}
                  x2={targetPos.x - componentRadius}
                  y2={targetPos.y}
                  stroke="#ccc"
                  strokeWidth="2"
                  markerEnd="url(#arrowhead)"
                />
                <text
                  x={(sourcePos.x + targetPos.x) / 2}
                  y={(sourcePos.y + targetPos.y) / 2 - 10}
                  textAnchor="middle"
                  fontSize="12"
                  fill="#666"
                >
                  {link.event || 'change'}
                </text>
              </g>
            )
          })}

          {/* 绘制组件节点 */}
          {components.map((component, index) => {
            const pos = componentPositions[component]
            if (!pos) return null

            return (
              <g key={`component-${index}`}>
                <circle
                  cx={pos.x}
                  cy={pos.y}
                  r={componentRadius}
                  fill="#e2e8f0"
                  stroke="#94a3b8"
                  strokeWidth="2"
                />
                <text
                  x={pos.x}
                  y={pos.y}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  fontSize="14"
                  fontWeight="medium"
                >
                  {component}
                </text>
                <text
                  x={pos.x}
                  y={pos.y + componentRadius + 20}
                  textAnchor="middle"
                  fontSize="12"
                  fill="#666"
                >
                  {JSON.stringify(states[component])}
                </text>
              </g>
            )
          })}

          {/* 箭头标记 */}
          <defs>
            <marker
              id="arrowhead"
              markerWidth="10"
              markerHeight="7"
              refX="9"
              refY="3.5"
              orient="auto"
            >
              <polygon points="0 0, 10 3.5, 0 7" fill="#94a3b8" />
            </marker>
          </defs>
        </svg>
      </Box>
    )
  }

  // 渲染状态变更日志
  const renderStateLog = () => {
    return (
      <Box width="100%" mt="4">
        <Heading size="sm" mb="4">状态变更日志</Heading>
        <Table variant="simple">
          <Thead>
            <Tr>
              <Th>时间</Th>
              <Th>组件</Th>
              <Th>旧值</Th>
              <Th>新值</Th>
              <Th>原因</Th>
            </Tr>
          </Thead>
          <Tbody>
            {stateLog.slice().reverse().map((log, index) => (
              <Tr key={`log-${index}`}>
                <Td>{log.timestamp.toLocaleTimeString()}</Td>
                <Td>{log.componentId}</Td>
                <Td>{JSON.stringify(log.previousValue)}</Td>
                <Td>{JSON.stringify(log.newValue)}</Td>
                <Td>{log.reason}</Td>
              </Tr>
            ))}
          </Tbody>
        </Table>
        {stateLog.length === 0 && (
          <Text textAlign="center" color="muted" py="4">暂无状态变更日志</Text>
        )}
      </Box>
    )
  }

  // 渲染所有组件状态
  const renderComponentStates = () => {
    return (
      <Box width="100%" mt="4">
        <Heading size="sm" mb="4">组件状态</Heading>
        <VStack spacing="2" align="start">
          {Object.entries(states).map(([id, value]) => (
            <HStack key={id} spacing="4" align="center">
              <Text fontWeight="medium">{id}:</Text>
              <Text>{JSON.stringify(value)}</Text>
            </HStack>
          ))}
        </VStack>
      </Box>
    )
  }

  return (
    <Box
      position="fixed"
      bottom="4"
      right="4"
      width="800px"
      bg="white"
      borderWidth="1px"
      borderRadius="md"
      p="4"
      boxShadow="xl"
      zIndex="docked"
      maxHeight="80vh"
      overflow="auto"
    >
      <HStack justifyContent="space-between" alignItems="center" mb="4">
        <Heading size="md">状态调试器</Heading>
        <HStack spacing="2" align="center">
          <Text>调试模式</Text>
          <Switch
            isChecked={debugMode}
            onChange={(e) => setDebugMode(e.target.checked)}
          />
        </HStack>
      </HStack>
      <Divider mb="4" />
      {renderComponentStates()}
      <Divider mb="4" />
      {renderStateGraph()}
      <Divider mb="4" />
      {renderStateLog()}
    </Box>
  )
}

export default StateDebugger