# Chakra UI State Management

A state management and linkage system for Chakra UI components.

## Features

- **State Management**: Centralized state management for Chakra UI components
- **State Linkage**: Define relationships between component states
- **Lifecycle Hooks**: Hook into component lifecycle events
- **Visual Debugging**: Visualize state relationships and changes
- **State Persistence**: Persist state to localStorage or sessionStorage
- **TypeScript Support**: Full TypeScript support with type definitions

## Installation

```bash
npm install @chakra-ui/state-management
# or
yarn add @chakra-ui/state-management
# or
pnpm add @chakra-ui/state-management
```

## Usage

### 1. Wrap your application with StateManagementProvider

```tsx
import { ChakraProvider } from '@chakra-ui/react'
import { StateManagementProvider } from '@chakra-ui/state-management'

function App() {
  return (
    <ChakraProvider>
      <StateManagementProvider defaultDebugMode={false}>
        {/* Your application components */}
      </StateManagementProvider>
    </ChakraProvider>
  )
}
```

### 2. Use state management in components

#### Button Component

```tsx
import { Button } from '@chakra-ui/react'

function MyButton() {
  return (
    <Button
      id="submit-button"
      disabled
      initialState=""
      links={[
        {
          source: "name-input",
          target: "submit-button",
          condition: (sourceValue, targetValue) => sourceValue.trim().length > 0,
          action: () => ({ disabled: false })
        }
      ]}
    >
      Submit
    </Button>
  )
}
```

#### Input Component

```tsx
import { Input } from '@chakra-ui/react'

function MyInput() {
  return (
    <Input
      id="name-input"
      placeholder="Enter your name"
      initialState=""
    />
  )
}
```

#### Select Component

```tsx
import { Select } from '@chakra-ui/react'

function MySelect() {
  return (
    <Select
      id="skills-select"
      placeholder="Select your skills"
      disabled
      links={[
        {
          source: "skills-checkbox",
          target: "skills-select",
          condition: (sourceValue) => sourceValue,
          action: () => ({ disabled: false })
        }
      ]}
    >
      <option value="javascript">JavaScript</option>
      <option value="typescript">TypeScript</option>
      <option value="python">Python</option>
    </Select>
  )
}
```

#### Checkbox Component

```tsx
import { Checkbox } from '@chakra-ui/react'

function MyCheckbox() {
  return (
    <Checkbox
      id="skills-checkbox"
      initialState={false}
    >
      I have programming skills
    </Checkbox>
  )
}
```

#### RadioGroup Component

```tsx
import { RadioGroup, Radio, RadioGroupLabel } from '@chakra-ui/react'

function MyRadioGroup() {
  return (
    <RadioGroup
      id="experience-radio"
      initialState="no"
    >
      <RadioGroupLabel>Do you have work experience?</RadioGroupLabel>
      <Radio value="yes">Yes</Radio>
      <Radio value="no">No</Radio>
    </RadioGroup>
  )
}
```

### 3. Use StateDebugger for debugging

```tsx
import { StateDebugger } from '@chakra-ui/state-management'

function MyApp() {
  return (
    <div>
      {/* Your application components */}
      <StateDebugger />
    </div>
  )
}
```

## API Reference

### StateManagementProvider

| Prop | Type | Description |
|------|------|-------------|
| defaultDebugMode | boolean | Default debug mode state |
| children | React.ReactNode | Application components |

### WithStateLinkProps

| Prop | Type | Description |
|------|------|-------------|
| id | string | Unique component ID |
| initialState | any | Initial state value |
| links | StateLink[] | State linkage rules |
| persistence | StatePersistence | State persistence configuration |
| validation | ValidationFunction | State validation function |
| onBeforeStateChange | BeforeStateChangeHook | Before state change hook |
| onAfterStateChange | AfterStateChangeHook | After state change hook |

### StateLink

| Prop | Type | Description |
|------|------|-------------|
| source | string | Source component ID |
| target | string | Target component ID |
| condition | (sourceValue: any, targetValue: any) => boolean | Condition for triggering the action |
| action | () => any | Action to perform when condition is met |

### StatePersistence

| Prop | Type | Description |
|------|------|-------------|
| storage | 'localStorage' | 'sessionStorage' | Storage type |
| key | string | Storage key |
| expires | number | Expiration time in milliseconds |

## Examples

### Example 1: Input and Button Linkage

```tsx
<Input
  id="name-input"
  placeholder="Enter your name"
  initialState=""
  links={[
    {
      source: "name-input",
      target: "submit-button",
      condition: (sourceValue) => sourceValue.trim().length > 0,
      action: () => ({ disabled: false })
    }
  ]}
/>

<Button
  id="submit-button"
  disabled
>
  Submit
</Button>
```

### Example 2: Checkbox and Select Linkage

```tsx
<Checkbox
  id="skills-checkbox"
  initialState={false}
>
  I have programming skills
</Checkbox>

<Select
  id="skills-select"
  placeholder="Select your skills"
  disabled
  links={[
    {
      source: "skills-checkbox",
      target: "skills-select",
      condition: (sourceValue) => sourceValue,
      action: () => ({ disabled: false })
    }
  ]}
>
  <option value="javascript">JavaScript</option>
  <option value="typescript">TypeScript</option>
</Select>
```

## Contributing

Contributions are welcome! Please see our [Contributing Guide](CONTRIBUTING.md).

## License

MIT
