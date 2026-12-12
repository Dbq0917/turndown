import { isBlock, isVoid, hasVoid, isMeaningfulWhenBlank, hasMeaningfulWhenBlank } from './utilities'

export default function Node (node, options) {
  node.isBlock = isBlock(node)
  node.isCode = node.nodeName === 'CODE' || node.parentNode.isCode
  node.isTableCell = node.nodeName === 'TH' || node.nodeName === 'TD' ||
    (node.parentNode && node.parentNode.isTableCell)
  node.isBlank = isBlank(node)
  node.flankingWhitespace = flankingWhitespace(node, options)
  return node
}

function isBlank (node) {
  return (
    !isVoid(node) &&
    node.nodeName !== 'PRE' &&
    !isMeaningfulWhenBlank(node) &&
    /^\s*$/i.test(node.textContent) &&
    !hasVoid(node) &&
    !hasMeaningfulWhenBlank(node)
  )
}

function flankingWhitespace (node, options) {
  const empty = { leading: '', trailing: '' }
  if (node.isBlock || (options.preformattedCode && node.isCode)) {
    return empty
  }

  const edges = edgeWhitespace(node.textContent)

  // abandon leading ASCII WS if left-flanked by ASCII WS
  if (edges.leadingAscii && isFlankedByWhitespace('left', node, options)) {
    edges.leading = edges.leadingNonAscii
  }

  // abandon trailing ASCII WS if right-flanked by ASCII WS
  if (edges.trailingAscii && isFlankedByWhitespace('right', node, options)) {
    edges.trailing = edges.trailingNonAscii
  }

  return { leading: edges.leading, trailing: edges.trailing }
}

function edgeWhitespace (string) {
  const isAsciiWhitespace = function (char) {
    return char === ' ' || char === '\t' || char === '\r' || char === '\n'
  }

  // Linear scan equivalent of the original edge-whitespace regular expression:
  // avoids allocating a match object for every non-block node in large documents.
  let leadingAscii = 0
  while (leadingAscii < string.length && isAsciiWhitespace(string.charAt(leadingAscii))) {
    leadingAscii++
  }

  let leadingEnd = leadingAscii
  while (leadingEnd < string.length && /\s/.test(string.charAt(leadingEnd))) {
    leadingEnd++
  }

  let trailingAsciiStart = string.length
  while (trailingAsciiStart > leadingEnd &&
    isAsciiWhitespace(string.charAt(trailingAsciiStart - 1))) {
    trailingAsciiStart--
  }

  let trailingStart = trailingAsciiStart
  while (trailingStart > leadingEnd && /\s/.test(string.charAt(trailingStart - 1))) {
    trailingStart--
  }

  const m = [
    string.substring(0, leadingEnd), // leading
    string.substring(0, leadingAscii), // leadingAscii
    string.substring(leadingAscii, leadingEnd), // leadingNonAscii
    string.substring(trailingStart), // trailing
    string.substring(trailingStart, trailingAsciiStart), // trailingNonAscii
    string.substring(trailingAsciiStart) // trailingAscii
  ]
  return {
    leading: m[0], // whole string for whitespace-only strings
    leadingAscii: m[1],
    leadingNonAscii: m[2],
    trailing: m[3], // empty for whitespace-only strings
    trailingNonAscii: m[4],
    trailingAscii: m[5]
  }
}

function isFlankedByWhitespace (side, node, options) {
  let sibling
  let regExp
  let isFlanked

  if (side === 'left') {
    sibling = node.previousSibling
    regExp = / $/
  } else {
    sibling = node.nextSibling
    regExp = /^ /
  }

  if (sibling) {
    if (sibling.nodeType === 3) {
      isFlanked = regExp.test(sibling.nodeValue)
    } else if (options.preformattedCode && sibling.nodeName === 'CODE') {
      isFlanked = false
    } else if (sibling.nodeType === 1 && !isBlock(sibling)) {
      isFlanked = regExp.test(sibling.textContent)
    }
  }
  return isFlanked
}
