"use client"

import { Field as ArkField } from "@ark-ui/react/field"
import {
  type HTMLChakraProps,
  type RecipeProps,
  type UnstyledProp,
  createRecipeContext,
} from "../../styled-system"
import { withStateLink, type WithStateLinkProps } from "../../state-management/with-state-link"

const { withContext, PropsProvider } = createRecipeContext({
  key: "input",
})

export interface InputBaseProps extends RecipeProps<"input">, UnstyledProp {}

export interface InputProps extends HTMLChakraProps<"input", InputBaseProps>, WithStateLinkProps {}

const BaseInput = withContext<HTMLInputElement, InputProps>(ArkField.Input)

export const Input = withStateLink(BaseInput)

export const InputPropsProvider = PropsProvider as React.Provider<InputProps>
