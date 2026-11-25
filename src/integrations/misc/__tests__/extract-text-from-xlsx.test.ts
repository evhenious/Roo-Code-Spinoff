import { createWorkbook, addWorksheet, setSheetState } from "@office-kit/xlsx/workbook"
import { setCell, setHyperlink } from "@office-kit/xlsx/worksheet"
import { makeErrorValue, makeFormula, makeRichText } from "@office-kit/xlsx/cell"
import { extractTextFromXLSX } from "../extract-text-from-xlsx"

describe("extractTextFromXLSX", () => {
  describe("basic functionality", () => {
    it("should extract text with proper formatting", async () => {
      const wb = createWorkbook()
      const ws = addWorksheet(wb, "Sheet1")

      setCell(ws, 1, 1, "Hello")
      setCell(ws, 1, 2, "World")
      setCell(ws, 2, 1, "Test")
      setCell(ws, 2, 2, 123)

      const result = await extractTextFromXLSX(wb)

      expect(result).toContain("--- Sheet: Sheet1 ---")
      expect(result).toContain("Hello\tWorld")
      expect(result).toContain("Test\t123")
    })

    it("should skip rows with no content", async () => {
      const wb = createWorkbook()
      const ws = addWorksheet(wb, "Sheet1")

      setCell(ws, 1, 1, "Row 1")
      // Row 2 is completely empty
      setCell(ws, 3, 1, "Row 3")

      const result = await extractTextFromXLSX(wb)

      expect(result).toContain("Row 1")
      expect(result).toContain("Row 3")
      // Should not contain empty rows
      expect(result).not.toMatch(/\n\t*\n/)
    })
  })

  describe("sheet handling", () => {
    it("should process multiple sheets", async () => {
      const wb = createWorkbook()

      const sheet1 = addWorksheet(wb, "First Sheet")
      setCell(sheet1, 1, 1, "Sheet 1 Data")

      const sheet2 = addWorksheet(wb, "Second Sheet")
      setCell(sheet2, 1, 1, "Sheet 2 Data")

      const result = await extractTextFromXLSX(wb)

      expect(result).toContain("--- Sheet: First Sheet ---")
      expect(result).toContain("Sheet 1 Data")
      expect(result).toContain("--- Sheet: Second Sheet ---")
      expect(result).toContain("Sheet 2 Data")
    })

    it("should skip hidden sheets", async () => {
      const wb = createWorkbook()

      const visibleSheet = addWorksheet(wb, "Visible Sheet")
      setCell(visibleSheet, 1, 1, "Visible Data")

      const hiddenSheet = addWorksheet(wb, "Hidden Sheet")
      setCell(hiddenSheet, 1, 1, "Hidden Data")
      setSheetState(wb, "Hidden Sheet", "hidden")

      const result = await extractTextFromXLSX(wb)

      expect(result).toContain("--- Sheet: Visible Sheet ---")
      expect(result).toContain("Visible Data")
      expect(result).not.toContain("--- Sheet: Hidden Sheet ---")
      expect(result).not.toContain("Hidden Data")
    })

    it("should skip very hidden sheets", async () => {
      const wb = createWorkbook()

      const visibleSheet = addWorksheet(wb, "Visible Sheet")
      setCell(visibleSheet, 1, 1, "Visible Data")

      const veryHiddenSheet = addWorksheet(wb, "Very Hidden Sheet")
      setCell(veryHiddenSheet, 1, 1, "Very Hidden Data")
      setSheetState(wb, "Very Hidden Sheet", "veryHidden")

      const result = await extractTextFromXLSX(wb)

      expect(result).toContain("--- Sheet: Visible Sheet ---")
      expect(result).toContain("Visible Data")
      expect(result).not.toContain("--- Sheet: Very Hidden Sheet ---")
      expect(result).not.toContain("Very Hidden Data")
    })
  })

  describe("formatCellValue logic", () => {
    it("should handle null and undefined values", async () => {
      const wb = createWorkbook()
      const ws = addWorksheet(wb, "Sheet1")

      setCell(ws, 1, 1, "Before")
      setCell(ws, 2, 1, null)
      setCell(ws, 3, 1, null)
      setCell(ws, 4, 1, "After")

      const result = await extractTextFromXLSX(wb)

      expect(result).toContain("Before")
      expect(result).toContain("After")
      // Should handle null/undefined as empty strings
      const lines = result.split("\n")
      const dataLines = lines.filter((line) => !line.startsWith("---") && line.trim())
      expect(dataLines).toHaveLength(2) // Only 'Before' and 'After' should create content
    })

    it("should format dates correctly", async () => {
      const wb = createWorkbook()
      const ws = addWorksheet(wb, "Sheet1")

      const testDate = new Date("2023-12-25")
      setCell(ws, 1, 1, testDate)

      const result = await extractTextFromXLSX(wb)

      expect(result).toContain("2023-12-25")
    })

    it("should handle error values", async () => {
      const wb = createWorkbook()
      const ws = addWorksheet(wb, "Sheet1")

      setCell(ws, 1, 1, makeErrorValue("#DIV/0!"))

      const result = await extractTextFromXLSX(wb)

      expect(result).toContain("[Error: #DIV/0!]")
    })

    it("should handle rich text", async () => {
      const wb = createWorkbook()
      const ws = addWorksheet(wb, "Sheet1")

      const richText = makeRichText([{ text: "Hello " }, { text: "World" }])
      setCell(ws, 1, 1, { kind: "rich-text", runs: richText })

      const result = await extractTextFromXLSX(wb)

      expect(result).toContain("Hello World")
    })

    it("should handle hyperlinks", async () => {
      const wb = createWorkbook()
      const ws = addWorksheet(wb, "Sheet1")

      setCell(ws, 1, 1, "Roo Code")
      setHyperlink(ws, "A1", { target: "https://roocode.com/" })

      const result = await extractTextFromXLSX(wb)

      expect(result).toContain("Roo Code (https://roocode.com/)")
    })

    it("should handle formulas with and without results", async () => {
      const wb = createWorkbook()
      const ws = addWorksheet(wb, "Sheet1")

      setCell(ws, 1, 1, makeFormula("A2+A3", { cachedValue: 30 }))
      setCell(ws, 2, 1, makeFormula("SUM(B1:B10)"))

      const result = await extractTextFromXLSX(wb)

      expect(result).toContain("30") // Formula with result
      expect(result).toContain("[Formula: SUM(B1:B10)]") // Formula without result
    })
  })

  describe("edge cases", () => {
    it("should handle empty workbook", async () => {
      const wb = createWorkbook()
      addWorksheet(wb, "Empty Sheet")

      const result = await extractTextFromXLSX(wb)

      expect(result).toContain("--- Sheet: Empty Sheet ---")
      expect(result.trim()).toBe("--- Sheet: Empty Sheet ---")
    })

    it("should handle workbook with only empty cells", async () => {
      const wb = createWorkbook()
      const ws = addWorksheet(wb, "Sheet1")

      // Set cells but leave them empty
      setCell(ws, 1, 1, "")
      setCell(ws, 1, 2, "")

      const result = await extractTextFromXLSX(wb)

      expect(result).toContain("--- Sheet: Sheet1 ---")
      // Should not contain any data rows since empty strings don't count as content
      const lines = result.split("\n").filter((line) => line.trim() && !line.startsWith("---"))
      expect(lines).toHaveLength(0)
    })
  })

  describe("function overloads", () => {
    it("should work with workbook objects", async () => {
      const wb = createWorkbook()
      const ws = addWorksheet(wb, "Test")
      setCell(ws, 1, 1, "Test Data")

      const result = await extractTextFromXLSX(wb)

      expect(result).toContain("Test Data")
    })

    it("should reject invalid file paths", async () => {
      await expect(extractTextFromXLSX("/non/existent/file.xlsx")).rejects.toThrow()
    })
  })
})
