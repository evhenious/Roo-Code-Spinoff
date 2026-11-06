import type OpenAI from "openai"

const UPDATE_TODO_LIST_DESCRIPTION = `Track task progress by maintaining a step-by-step checklist.

CRITICAL: Each call REPLACES the entire list. Always send the complete current state — never send only changed or new items.

Rules:
- Order items by execution sequence
- At most one item may be "in_progress" at a time
- Keep completed items in the list (do not remove them)
- Add new items as they are discovered
- Mark "completed" only when fully done

Example:
Call 1: {"todos": [{"content": "Analyze requirements", "status": "pending"}, {"content": "Design architecture", "status": "pending"}, {"content": "Implement core logic", "status": "pending"}]}
Call 2: {"todos": [{"content": "Analyze requirements", "status": "completed"}, {"content": "Design architecture", "status": "in_progress"}, {"content": "Implement core logic", "status": "pending"}]}

Use when:
- The task has 2+ actionable steps
- Progress needs tracking across turns
- New subtasks emerge during execution

Do not use when:
- Only a single atomic action is needed
- No actionable items exist`

export default {
  type: "function",
  function: {
    name: "update_todo_list",
    description: UPDATE_TODO_LIST_DESCRIPTION,
    strict: true,
    parameters: {
      type: "object",
      properties: {
        todos: {
          type: "array",
          description: `The checklist as a JSON array.`,
          items: {
            type: "object",
            properties: {
              content: { type: "string" },
              status: { type: "string", enum: ["pending", "in_progress", "completed"] },
            },
            required: ["content", "status"],
            additionalProperties: false,
          },
        },
      },
      required: ["todos"],
      additionalProperties: false,
    },
  },
} satisfies OpenAI.Chat.ChatCompletionTool
