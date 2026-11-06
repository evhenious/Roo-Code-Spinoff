import { z } from "zod"

/**
 * TodoStatus
 */
export const todoStatusSchema = z.enum(["pending", "in_progress", "completed"] as const)

export type TodoStatus = z.infer<typeof todoStatusSchema>

/**
 * TodoItem
 */
export const todoItemSchema = z.object({
  id: z.string(),
  content: z.string(),
  status: todoStatusSchema,
})

export type TodoItem = z.infer<typeof todoItemSchema>

/**
 * TodoItemInput — what the LLM sends (no id; server generates it)
 */
export const todoItemInputSchema = z.object({
  content: z.string(),
  status: todoStatusSchema,
})

export type TodoItemInput = z.infer<typeof todoItemInputSchema>
