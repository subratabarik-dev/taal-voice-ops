import { MENU } from '../data/menu.js'

const NUMBER_WORDS = {
  ek: 1,
  eka: 1,
  one: 1,
  do: 2,
  doh: 2,
  two: 2,
  teen: 3,
  tin: 3,
  three: 3,
  chaar: 4,
  char: 4,
  four: 4,
  paanch: 5,
  panch: 5,
  five: 5,
  che: 6,
  chhe: 6,
  six: 6,
  saat: 7,
  sat: 7,
  seven: 7,
  aath: 8,
  eight: 8,
}

export function normalizeText(value = '') {
  return String(value)
    .toLowerCase()
    .replace(/[’']/g, '')
    .replace(/[^a-z0-9\s-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

export function parseNumber(value) {
  if (!value) return null
  if (/^\d+$/.test(value)) return Number(value)
  return NUMBER_WORDS[value] ?? null
}

function extractTableNumber(text) {
  const normalized = normalizeText(text)
  const match = normalized.match(/\b(?:table|tbl|टेबल)\s*(?:number|no\.?|#)?\s*(\d+|ek|one|do|two|teen|three|chaar|char|four|paanch|panch|five|che|chhe|six|saat|sat|seven|aath|eight)\b/)
  if (!match) return null
  return parseNumber(match[1])
}

function extractNotes(text) {
  const normalized = normalizeText(text)
  const notes = []
  if (/\b(kam teekha|kam tikha|less spicy|mild|not spicy)\b/.test(normalized)) notes.push('Less spicy')
  if (/\b(extra butter|more butter|double butter)\b/.test(normalized)) notes.push('Extra butter')
  if (/\b(jain|no onion|no garlic)\b/.test(normalized)) notes.push('Jain preparation')
  return [...new Set(notes)]
}

function findQuantity(tokens, startIndex, endIndex) {
  // Most restaurant commands put the count directly before the dish; some place it after.
  const before = parseNumber(tokens[startIndex - 1])
  const previousIsTableNumber = startIndex >= 2 && ['table', 'tbl'].includes(tokens[startIndex - 2])
  if (before !== null && !previousIsTableNumber) return Math.max(1, Math.min(before, 20))
  const after = parseNumber(tokens[endIndex])
  if (after !== null) return Math.max(1, Math.min(after, 20))
  return 1
}

function extractItems(text) {
  const normalized = normalizeText(text)
  const tokens = normalized.split(' ').filter(Boolean)
  const found = []
  const occupied = new Set()
  const aliases = MENU.flatMap((menuItem) =>
    menuItem.aliases.map((alias) => ({ menuItem, alias, aliasTokens: alias.split(' ') })),
  ).sort((a, b) => b.aliasTokens.length - a.aliasTokens.length || b.alias.length - a.alias.length)

  aliases.forEach(({ menuItem, aliasTokens }) => {
    for (let start = 0; start <= tokens.length - aliasTokens.length; start += 1) {
      const end = start + aliasTokens.length
      const matches = aliasTokens.every((token, offset) => tokens[start + offset] === token)
      if (!matches) continue
      const indexes = Array.from({ length: aliasTokens.length }, (_, offset) => start + offset)
      if (indexes.some((index) => occupied.has(index))) continue
      indexes.forEach((index) => occupied.add(index))
      const quantity = findQuantity(tokens, start, end)
      found.push({
        position: start,
        menuItemId: menuItem.id,
        name: menuItem.name,
        qty: quantity,
        price: menuItem.price,
      })
      break
    }
  })

  return found
    .sort((a, b) => a.position - b.position)
    .map(({ position, ...item }) => item)
}

export function parseVoiceCommand(rawText) {
  const text = String(rawText || '').trim()
  const normalized = normalizeText(text)
  const tableNumber = extractTableNumber(text)
  const notes = extractNotes(text)

  if (/\b(bill|billing|checkout|payment|hisab|invoice|receipt)\b/.test(normalized)) {
    return { intent: 'GENERATE_BILL', tableNumber, items: [], notes, rawText: text }
  }

  if (/\b(ready|tayyar|taiyar|ho gaya|ho gya|complete|done|served)\b/.test(normalized)) {
    return { intent: 'ORDER_READY', tableNumber, items: [], notes, rawText: text }
  }

  const items = extractItems(text).map((item) => ({ ...item, notes }))
  if (items.length > 0) {
    return { intent: 'NEW_ORDER', tableNumber, items, notes, rawText: text }
  }

  return { intent: 'UNKNOWN', tableNumber, items: [], notes, rawText: text }
}

export function getParserHelp() {
  return 'Try: “Table 4 pe do butter naan aur ek paneer tikka bhej do”, “Table 4 ready hai”, or “Table 4 ka bill bana do”.'
}
