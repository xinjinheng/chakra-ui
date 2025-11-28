import React from 'react'
import {
  ChakraProvider,
  Box,
  VStack,
  HStack,
  FormControl,
  FormLabel,
  FormHelperText,
  Heading,
  Text
} from '@chakra-ui/react'
import { StateManagementProvider, StateDebugger } from '@chakra-ui/react/state-management'
import {
  Button,
  Input,
  Select,
  Checkbox,
  RadioGroup,
  Radio,
  RadioGroupLabel
} from '@chakra-ui/react'

const App: React.FC = () => {
  return (
    <ChakraProvider>
      <StateManagementProvider defaultDebugMode={true}>
        <Box maxWidth="800px" margin="auto" padding="4">
          <Heading as="h1" size="xl" mb="6">状态联动演示</Heading>
          
          <Text mb="6">这个表单演示了Chakra UI组件之间的状态联动功能：</Text>
          
          <VStack spacing="6" align="stretch">
            {/* 示例1：输入框内容变化时自动启用按钮 */}
            <Box p="4" borderWidth="1px" borderRadius="md">
              <Heading as="h2" size="md" mb="4">示例1：输入框内容变化时自动启用按钮</Heading>
              <FormControl>
                <FormLabel>姓名</FormLabel>
                <Input
                  id="name-input"
                  placeholder="请输入姓名"
                  initialState=""
                  links={[
                    {
                      source: "name-input",
                      target: "submit-button",
                      condition: (sourceValue, targetValue) => sourceValue.trim().length > 0,
                      action: () => ({ disabled: false })
                    },
                    {
                      source: "name-input",
                      target: "submit-button",
                      condition: (sourceValue, targetValue) => sourceValue.trim().length === 0,
                      action: () => ({ disabled: true })
                    }
                  ]}
                />
                <FormHelperText>输入姓名后提交按钮将被启用</FormHelperText>
              </FormControl>
              <Button id="submit-button" mt="4" disabled>提交</Button>
            </Box>

            {/* 示例2：选择框选中时显示对应输入项 */}
            <Box p="4" borderWidth="1px" borderRadius="md">
              <Heading as="h2" size="md" mb="4">示例2：选择框选中时显示对应输入项</Heading>
              <FormControl>
                <FormLabel>是否有工作经验？</FormLabel>
                <RadioGroup id="experience-radio">
                  <RadioGroupLabel>是否有工作经验？</RadioGroupLabel>
                  <HStack spacing="4">
                    <Radio value="yes">是</Radio>
                    <Radio value="no">否</Radio>
                  </HStack>
                </RadioGroup>
                <FormHelperText>选择“是”后将显示工作经验输入框</FormHelperText>
              </FormControl>
              
              <Input
                id="experience-input"
                placeholder="请输入工作经验年限"
                type="number"
                min="0"
                initialState=""
                links={[
                  {
                    source: "experience-radio",
                    target: "experience-input",
                    condition: (sourceValue) => sourceValue === "yes",
                    action: () => ({ display: "block" })
                  },
                  {
                    source: "experience-radio",
                    target: "experience-input",
                    condition: (sourceValue) => sourceValue === "no",
                    action: () => ({ display: "none" })
                  }
                ]}
                style={{ display: "none" }}
              />
            </Box>

            {/* 示例3：复选框选中时启用相关选择器 */}
            <Box p="4" borderWidth="1px" borderRadius="md">
              <Heading as="h2" size="md" mb="4">示例3：复选框选中时启用相关选择器</Heading>
              <FormControl>
                <Checkbox id="skills-checkbox">我有编程技能</Checkbox>
              </FormControl>
              
              <Select
                id="skills-select"
                placeholder="请选择您的技能"
                disabled
                links={[
                  {
                    source: "skills-checkbox",
                    target: "skills-select",
                    condition: (sourceValue) => sourceValue,
                    action: () => ({ disabled: false })
                  },
                  {
                    source: "skills-checkbox",
                    target: "skills-select",
                    condition: (sourceValue) => !sourceValue,
                    action: () => ({ disabled: true })
                  }
                ]}
              >
                <option value="javascript">JavaScript</option>
                <option value="typescript">TypeScript</option>
                <option value="python">Python</option>
                <option value="java">Java</option>
              </Select>
            </Box>

            {/* 示例4：多个条件组合 */}
            <Box p="4" borderWidth="1px" borderRadius="md">
              <Heading as="h2" size="md" mb="4">示例4：多个条件组合</Heading>
              <FormControl>
                <FormLabel>邮箱</FormLabel>
                <Input
                  id="email-input"
                  placeholder="请输入邮箱"
                  initialState=""
                />
                <FormHelperText>需要同时满足姓名、邮箱和工作经验的条件</FormHelperText>
              </FormControl>
              
              <Button
                id="multi-condition-button"
                mt="4"
                disabled
                links={[
                  {
                    source: "name-input",
                    target: "multi-condition-button",
                    condition: (sourceValue, targetValue) => {
                      const nameValid = sourceValue.trim().length > 0
                      const emailValid = states["email-input"]?.includes("@") ?? false
                      const experienceValid = states["experience-radio"]?.length > 0 ?? false
                      return nameValid && emailValid && experienceValid
                    },
                    action: () => ({ disabled: false })
                  },
                  {
                    source: "name-input",
                    target: "multi-condition-button",
                    condition: (sourceValue, targetValue) => {
                      const nameValid = sourceValue.trim().length > 0
                      const emailValid = states["email-input"]?.includes("@") ?? false
                      const experienceValid = states["experience-radio"]?.length > 0 ?? false
                      return !(nameValid && emailValid && experienceValid)
                    },
                    action: () => ({ disabled: true })
                  }
                ]}
              >
                完成所有条件
              </Button>
            </Box>
          </VStack>
        </Box>
        <StateDebugger />
      </StateManagementProvider>
    </ChakraProvider>
  )
}

export default App