import { describe, it, expect } from "vitest"
import { parseTodoInput } from "../UpdateTodoListTool"
import { TodoItemInput } from "@roo-code/types"

describe("parseTodoInput", () => {
  describe("valid input", () => {
    it("should parse a valid array of todo items", () => {
      const input: TodoItemInput[] = [
        { content: "Task 1", status: "pending" },
        { content: "Task 2", status: "completed" },
      ]
      const result = parseTodoInput(input)
      expect(result).toHaveLength(2)
      expect(result[0].content).toBe("Task 1")
      expect(result[0].status).toBe("pending")
      expect(result[1].content).toBe("Task 2")
      expect(result[1].status).toBe("completed")
    })

    it("should parse all three status values", () => {
      const input: TodoItemInput[] = [
        { content: "Pending task", status: "pending" },
        { content: "Completed task", status: "completed" },
        { content: "In progress task", status: "in_progress" },
      ]
      const result = parseTodoInput(input)
      expect(result).toHaveLength(3)
      expect(result[0].status).toBe("pending")
      expect(result[1].status).toBe("completed")
      expect(result[2].status).toBe("in_progress")
    })

    it("should return empty array for empty input", () => {
      const result = parseTodoInput([])
      expect(result).toEqual([])
    })
  })

  describe("ID generation", () => {
    it("should generate consistent IDs for the same content and status", () => {
      const input1: TodoItemInput[] = [
        { content: "Task 1", status: "pending" },
        { content: "Task 2", status: "completed" },
      ]
      const input2: TodoItemInput[] = [
        { content: "Task 1", status: "pending" },
        { content: "Task 2", status: "completed" },
      ]
      const result1 = parseTodoInput(input1)
      const result2 = parseTodoInput(input2)

      expect(result1[0].id).toBe(result2[0].id)
      expect(result1[1].id).toBe(result2[1].id)
    })

    it("should generate different IDs for different content", () => {
      const input: TodoItemInput[] = [
        { content: "Task 1", status: "pending" },
        { content: "Task 2", status: "pending" },
      ]
      const result = parseTodoInput(input)
      expect(result[0].id).not.toBe(result[1].id)
    })

    it("should generate different IDs for same content but different status", () => {
      const input: TodoItemInput[] = [
        { content: "Task 1", status: "pending" },
        { content: "Task 1", status: "completed" },
      ]
      const result = parseTodoInput(input)
      expect(result[0].id).not.toBe(result[1].id)
    })

    it("should generate MD5 hash of content + status", () => {
      const input: TodoItemInput[] = [{ content: "Test", status: "pending" }]
      const result = parseTodoInput(input)
      // MD5 of "Testpending"
      expect(result[0].id).toMatch(/^[a-f0-9]{32}$/)
    })
  })

  describe("error handling", () => {
    it("should throw for non-array input", () => {
      expect(() => parseTodoInput("not an array" as any)).toThrow("todos must be an array")
    })

    it("should throw for null input", () => {
      expect(() => parseTodoInput(null as any)).toThrow("todos must be an array")
    })

    it("should throw for undefined input", () => {
      expect(() => parseTodoInput(undefined as any)).toThrow("todos must be an array")
    })

    it("should throw when item is not an object", () => {
      expect(() => parseTodoInput(["string item" as any])).toThrow("Item 1 is not an object")
    })

    it("should throw when item is null", () => {
      expect(() => parseTodoInput([null as any])).toThrow("Item 1 is not an object")
    })

    it("should throw when item is missing content", () => {
      expect(() => parseTodoInput([{ status: "pending" } as any])).toThrow("Item 1 is missing content")
    })

    it("should throw when content is not a string", () => {
      expect(() => parseTodoInput([{ content: 123, status: "pending" } as any])).toThrow("Item 1 is missing content")
    })

    it("should throw when item is missing status", () => {
      expect(() => parseTodoInput([{ content: "Task" } as any])).toThrow("Item 1 has invalid status")
    })

    it("should throw when status is invalid", () => {
      expect(() => parseTodoInput([{ content: "Task", status: "invalid" as any }])).toThrow("Item 1 has invalid status")
    })

    it("should report correct item index in error", () => {
      const input = [
        { content: "Valid", status: "pending" },
        { content: "Bad", status: "invalid" as any },
      ]
      expect(() => parseTodoInput(input)).toThrow("Item 2 has invalid status")
    })
  })
})
