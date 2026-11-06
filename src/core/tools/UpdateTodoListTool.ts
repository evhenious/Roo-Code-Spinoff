import type { Task } from "../task/Task"
import { formatResponse } from "../prompts/responses"
import { BaseTool, ToolCallbacks } from "./BaseTool"
import type { ToolUse } from "../../shared/tools"
import crypto from "crypto"
import { TodoItem, TodoItemInput, TodoStatus, todoStatusSchema } from "@roo-code/types"
import { getLatestTodo } from "../../shared/todo"

interface UpdateTodoListParams {
  todos: TodoItemInput[]
}

let approvedTodoList: TodoItem[] | undefined = undefined

export class UpdateTodoListTool extends BaseTool<"update_todo_list"> {
  readonly name = "update_todo_list" as const

  async execute(params: UpdateTodoListParams, task: Task, callbacks: ToolCallbacks): Promise<void> {
    const { pushToolResult, handleError, askApproval } = callbacks

    try {
      const todosRaw = params.todos

      let todos: TodoItem[]
      try {
        todos = parseTodoInput(todosRaw)
      } catch (e: any) {
        task.consecutiveMistakeCount++
        task.recordToolError("update_todo_list")
        task.didToolFailInCurrentTurn = true
        pushToolResult(formatResponse.toolError(e.message || "The todos parameter is not a valid array of todo items"))
        return
      }

      let normalizedTodos: TodoItem[] = todos.map((t) => ({
        id: t.id,
        content: t.content,
        status: t.status,
      }))

      const approvalMsg = JSON.stringify({
        tool: "updateTodoList",
        todos: normalizedTodos,
      })

      approvedTodoList = structuredClone(normalizedTodos)
      const didApprove = await askApproval("tool", approvalMsg)
      if (!didApprove) {
        pushToolResult("User declined to update the todoList.")
        return
      }

      const isTodoListChanged =
        approvedTodoList !== undefined && JSON.stringify(normalizedTodos) !== JSON.stringify(approvedTodoList)
      if (isTodoListChanged) {
        normalizedTodos = approvedTodoList ?? []
        task.renderUIMessage(
          "user_edit_todos",
          JSON.stringify({
            tool: "updateTodoList",
            todos: normalizedTodos,
          }),
        )
      }

      await setTodoListForTask(task, normalizedTodos)

      if (isTodoListChanged) {
        pushToolResult(formatResponse.toolResult("User edits todo:\n\n" + JSON.stringify(normalizedTodos, null, 2)))
      } else {
        pushToolResult(formatResponse.toolResult("Todo list updated successfully."))
      }
    } catch (error) {
      await handleError("update todo list", error as Error)
    }
  }

  override async handlePartial(task: Task, block: ToolUse<"update_todo_list">): Promise<void> {
    const todosRaw = block.nativeArgs?.todos

    // Parse the todo input to maintain consistent format with execute()
    let todos: TodoItem[]
    try {
      todos = parseTodoInput(todosRaw ?? [])
    } catch {
      // If parsing fails during partial, send empty array
      todos = []
    }

    const approvalMsg = JSON.stringify({
      tool: "updateTodoList",
      todos: todos,
    })
    await task.ask("tool", approvalMsg, block.partial).catch(() => {})
  }
}

export function addTodoToTask(cline: Task, content: string, status: TodoStatus = "pending", id?: string): TodoItem {
  const todo: TodoItem = {
    id: id ?? crypto.randomUUID(),
    content,
    status,
  }
  if (!cline.todoList) cline.todoList = []
  cline.todoList.push(todo)
  return todo
}

export function updateTodoStatusForTask(cline: Task, id: string, nextStatus: TodoStatus): boolean {
  if (!cline.todoList) return false
  const idx = cline.todoList.findIndex((t) => t.id === id)
  if (idx === -1) return false
  const current = cline.todoList[idx]
  if (
    (current.status === "pending" && nextStatus === "in_progress") ||
    (current.status === "in_progress" && nextStatus === "completed") ||
    current.status === nextStatus
  ) {
    cline.todoList[idx] = { ...current, status: nextStatus }
    return true
  }
  return false
}

export function removeTodoFromTask(cline: Task, id: string): boolean {
  if (!cline.todoList) return false
  const idx = cline.todoList.findIndex((t) => t.id === id)
  if (idx === -1) return false
  cline.todoList.splice(idx, 1)
  return true
}

export function getTodoListForTask(cline: Task): TodoItem[] | undefined {
  return cline.todoList?.slice()
}

export async function setTodoListForTask(cline?: Task, todos?: TodoItem[]) {
  if (cline === undefined) return
  cline.todoList = Array.isArray(todos) ? todos : []
}

export function restoreTodoListForTask(cline: Task, todoList?: TodoItem[]) {
  if (todoList) {
    cline.todoList = Array.isArray(todoList) ? todoList : []
    return
  }
  cline.todoList = getLatestTodo(cline.clineMessages)
}

export function parseTodoInput(todos: TodoItemInput[]): TodoItem[] {
  if (!Array.isArray(todos)) {
    throw new Error("todos must be an array")
  }

  return todos.map((t, i) => {
    if (!t || typeof t !== "object") {
      throw new Error(`Item ${i + 1} is not an object`)
    }
    if (!t.content || typeof t.content !== "string") {
      throw new Error(`Item ${i + 1} is missing content`)
    }
    if (!t.status || !todoStatusSchema.options.includes(t.status as TodoStatus)) {
      throw new Error(`Item ${i + 1} has invalid status`)
    }
    const id = crypto
      .createHash("md5")
      .update(t.content + t.status)
      .digest("hex")
    return {
      id,
      content: t.content,
      status: t.status,
    }
  })
}

export function setPendingTodoList(todos: TodoItem[]) {
  approvedTodoList = todos
}

export const updateTodoListTool = new UpdateTodoListTool()
