import type { Cell } from "@office-kit/xlsx/cell"
import {
  cellValueAsString,
  getCachedFormulaValue,
  isErrorValue,
  isFormulaValue,
  isRichTextValue,
  richTextToString,
} from "@office-kit/xlsx/cell"
import { loadWorkbook } from "@office-kit/xlsx/io"
import { fromFile } from "@office-kit/xlsx/node"
import type { Workbook } from "@office-kit/xlsx/workbook"
import type { Worksheet } from "@office-kit/xlsx/worksheet"
import { iterRows } from "@office-kit/xlsx/worksheet"

const ROW_LIMIT = 50000

function colToLetter(col: number): string {
  let result = ""
  let c = col
  while (c > 0) {
    c--
    result = String.fromCharCode(65 + (c % 26)) + result
    c = Math.floor(c / 26)
  }
  return result
}

function formatCellValue(cell: Cell | undefined, ws: Worksheet): string {
  if (!cell) return ""

  const value = cell.value
  if (value === null) return ""

  // Handle error values (#DIV/0!, #N/A, etc.)
  if (isErrorValue(value)) {
    return `[Error: ${value.code}]`
  }

  // Handle dates
  if (value instanceof Date) {
    return value.toISOString().split("T")[0]
  }

  // Handle rich text
  if (isRichTextValue(value)) {
    return richTextToString(value.runs)
  }

  // Handle formulas - get the cached result
  if (isFormulaValue(value)) {
    const cached = getCachedFormulaValue(cell)
    if (cached !== undefined && cached !== null) {
      return cached.toString()
    }
    return `[Formula: ${value.formula}]`
  }

  // Handle hyperlinks (look up worksheet-level hyperlink list by cell ref)
  const ref = `${colToLetter(cell.col)}${cell.row}`
  const hyperlink = ws.hyperlinks.find((h) => h.ref === ref)
  if (hyperlink?.target) {
    const text = cellValueAsString(value)
    return `${text} (${hyperlink.target})`
  }

  return cellValueAsString(value)
}

export async function extractTextFromXLSX(filePathOrWorkbook: string | Workbook): Promise<string> {
  let workbook: Workbook

  if (typeof filePathOrWorkbook === "string") {
    workbook = await loadWorkbook(fromFile(filePathOrWorkbook))
  } else {
    workbook = filePathOrWorkbook
  }

  let excelText = ""

  for (const sheetRef of workbook.sheets) {
    // Skip chartsheets and hidden sheets
    if (sheetRef.kind !== "worksheet") continue
    if (sheetRef.state !== "visible") continue

    const worksheet = sheetRef.sheet
    excelText += `--- Sheet: ${worksheet.title} ---\n`

    let rowNumber = 0
    for (const row of iterRows(worksheet)) {
      rowNumber++
      if (rowNumber > ROW_LIMIT) {
        excelText += `[... truncated at row ${rowNumber} ...]\n`
        break
      }

      // Skip entirely empty rows (matches ExcelJS includeEmpty: false)
      if (row.every((c) => c === undefined)) continue

      const rowTexts: string[] = []
      let hasContent = false

      for (const cell of row) {
        const cellText = formatCellValue(cell, worksheet)
        if (cellText.trim()) {
          hasContent = true
        }
        rowTexts.push(cellText)
      }

      if (hasContent) {
        excelText += rowTexts.join("\t") + "\n"
      }
    }

    excelText += "\n"
  }

  return excelText.trim()
}
