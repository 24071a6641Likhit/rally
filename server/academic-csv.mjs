import { check } from './attendance.mjs'

export function csvRecords(csv, columns) {
  const records = []
  let fields = [],
    value = '',
    quoted = false,
    afterQuote = false,
    line = 1,
    row = 1
  const source = csv.replace(/^\uFEFF/, '').replace(/\r\n?/g, '\n')

  function finishField() {
    fields.push(value.trim())
    value = ''
    afterQuote = false
  }

  function finishRow() {
    finishField()
    if (fields.some(Boolean)) records.push({ row, fields })
    fields = []
  }

  for (let i = 0; i < source.length; i++) {
    const char = source[i]
    if (quoted) {
      if (char === '"' && source[i + 1] === '"') {
        value += '"'
        i++
      } else if (char === '"') {
        quoted = false
        afterQuote = true
      } else {
        value += char
        if (char === '\n') line++
      }
    } else if (char === ',') {
      finishField()
    } else if (char === '\n') {
      finishRow()
      row = ++line
    } else if (char === '"') {
      check(!value && !afterQuote, 'Unexpected quote on CSV line ' + line + '.', 400)
      quoted = true
    } else {
      check(
        !afterQuote || char === ' ' || char === '\t',
        'Unexpected text after a quote on CSV line ' + line + '.',
        400,
      )
      value += char
    }
  }
  check(!quoted, 'Unclosed quote in CSV record on line ' + row + '.', 400)
  finishRow()

  const names = records.shift()?.fields.map((field) => field.toLowerCase()) ?? []
  const order = columns.map((column) => names.indexOf(column.toLowerCase()))
  check(
    names.length === columns.length && !order.includes(-1),
    'Expected the CSV columns ' + columns.join(', ') + '.',
    400,
  )
  check(records.length <= 5000, 'Import up to 5,000 records per file.', 400)
  return records.map(({ row, fields }) => ({
    row,
    values: fields.length === columns.length ? order.map((index) => fields[index]) : null,
  }))
}
