const rules = {}

function cell (content, node) {
  const siblings = rowCells(node.parentNode)
  const index = Array.prototype.indexOf.call(siblings, node)
  const prefix = index === 0 ? '| ' : ' '
  return prefix + content + ' |'
}

function cellContent (content) {
  // Block-level children contribute blank lines ("\n\n"); table cells cannot
  // hold paragraphs, so collapse every run of newlines into a single <br>.
  return content
    .replace(/\s*\n+\s*/g, '<br>')
    .replace(/^(<br>)+/, '')
    .replace(/(<br>)+$/, '')
    .trim()
    .replace(/\|/g, '\\|')
}

rules.tableCell = {
  filter: ['th', 'td'],

  replacement: function (content, node) {
    return cell(cellContent(content), node)
  }
}

rules.tableRow = {
  filter: 'tr',

  replacement: function (content, node) {
    const table = findTable(node)
    const isFirstRow = isFirstTableRow(node, table)

    let borderCells = ''
    if (isFirstRow) {
      const alignMap = { left: ':--', right: '--:', center: ':-:' }
      const cellNodes = rowCells(node)
      for (let i = 0; i < cellNodes.length; i++) {
        const cellNode = cellNodes[i]
        const align = cellNode.getAttribute && cellNode.getAttribute('align')
        const border = (align && alignMap[align]) || '---'
        borderCells += cell(border, cellNode)
      }
    }

    return '\n' + content + (borderCells ? '\n' + borderCells : '')
  }
}

function rowCells (rowNode) {
  return Array.prototype.filter.call(rowNode && rowNode.childNodes, function (child) {
    return child.nodeName === 'TH' || child.nodeName === 'TD'
  })
}

function findTable (node) {
  let current = node
  while (current && current.nodeName !== 'TABLE') {
    current = current.parentNode
  }
  return current
}

function isFirstTableRow (rowNode, table) {
  if (!table) return false
  if (!table.firstTableRow) {
    table.firstTableRow = findFirstTableRow(table)
  }
  return table.firstTableRow === rowNode
}

function findFirstTableRow (table) {
  let current = table.firstElementChild
  while (current) {
    if (current.nodeName === 'TR') return current
    const nested = findFirstTableRow(current)
    if (nested) return nested
    current = current.nextElementSibling
  }
  return null
}

rules.table = {
  filter: 'table',

  replacement: function (content) {
    return '\n\n' + content.trim() + '\n\n'
  }
}

rules.tableSection = {
  filter: ['thead', 'tbody', 'tfoot'],

  replacement: function (content) {
    return content
  }
}

export default rules
