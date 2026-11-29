import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  Activity,
  ArrowDownRight,
  AudioLines,
  BellRing,
  Check,
  CheckCircle2,
  ChefHat,
  ChevronRight,
  CircleDot,
  Clock3,
  Coffee,
  CreditCard,
  IndianRupee,
  Mic,
  MicOff,
  Minus,
  Plus,
  ReceiptText,
  RotateCcw,
  ShoppingBag,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from 'lucide-react'
import { DEMO_COMMANDS, MENU, formatINR } from './data/menu.js'
import { getParserHelp, parseVoiceCommand } from './utils/voiceParser.js'

const ACTIVE_STATUSES = ['COOKING', 'READY']
const LLM_KEY = import.meta.env.VITE_LLM_API_KEY

function makeId(prefix = 'kot') {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`
}

function createSeedTickets() {
  const now = Date.now()
  return [
    {
      id: 'kot-seed-01',
      tableNumber: 1,
      status: 'COOKING',
      createdAt: now - 6 * 60 * 1000 - 18000,
      items: [
        { menuItemId: 'butter-naan', name: 'Butter Naan', qty: 2, price: 50, notes: ['Extra butter'] },
        { menuItemId: 'dal-makhani', name: 'Dal Makhani', qty: 1, price: 220, notes: ['Less spicy'] },
      ],
    },
    {
      id: 'kot-seed-03',
      tableNumber: 3,
      status: 'COOKING',
      createdAt: now - 3 * 60 * 1000 - 42000,
      items: [
        { menuItemId: 'chicken-biryani', name: 'Chicken Biryani', qty: 1, price: 280, notes: [] },
        { menuItemId: 'masala-chaas', name: 'Masala Chaas', qty: 2, price: 45, notes: [] },
      ],
    },
  ]
}

function getTicketTotal(ticket) {
  return ticket.items.reduce((sum, item) => sum + item.qty * item.price, 0)
}

function getTableSnapshot(tickets, tableNumber) {
  const active = tickets.filter((ticket) => ticket.tableNumber === tableNumber && ACTIVE_STATUSES.includes(ticket.status))
  const items = active.flatMap((ticket) => ticket.items)
  return {
    active,
    items,
    itemCount: items.reduce((sum, item) => sum + item.qty, 0),
    total: active.reduce((sum, ticket) => sum + getTicketTotal(ticket), 0),
    status: active.length === 0 ? 'AVAILABLE' : active.some((ticket) => ticket.status === 'COOKING') ? 'COOKING' : 'READY',
  }
}

function makeBill(tickets, tableNumber) {
  const tableTickets = tickets.filter((ticket) => ticket.tableNumber === tableNumber && ACTIVE_STATUSES.includes(ticket.status))
  const lineMap = new Map()
  tableTickets.flatMap((ticket) => ticket.items).forEach((item) => {
    const key = `${item.menuItemId}:${(item.notes || []).join(',')}`
    const existing = lineMap.get(key)
    if (existing) existing.qty += item.qty
    else lineMap.set(key, { ...item })
  })
  const lines = [...lineMap.values()]
  const subtotal = lines.reduce((sum, line) => sum + line.qty * line.price, 0)
  const gst = Math.round(subtotal * 0.05)
  return {
    id: makeId('bill'),
    tableNumber,
    lines,
    subtotal,
    gst,
    gstRate: 5,
    grandTotal: subtotal + gst,
    createdAt: new Date(),
  }
}

function formatElapsed(createdAt, now) {
  const seconds = Math.max(0, Math.floor((now - createdAt) / 1000))
  const minutes = Math.floor(seconds / 60)
  const remainingSeconds = seconds % 60
  return `${String(minutes).padStart(2, '0')}:${String(remainingSeconds).padStart(2, '0')}`
}

function timeLabel(date = new Date()) {
  return new Intl.DateTimeFormat('en-IN', { hour: '2-digit', minute: '2-digit' }).format(date)
}

function TableTile({ tableNumber, tickets, pendingClear, selected, onSelect, onClear }) {
  const snapshot = getTableSnapshot(tickets, tableNumber)
  const isPendingClear = pendingClear.includes(tableNumber) && snapshot.status === 'AVAILABLE'
  const status = isPendingClear ? 'CLEAR' : snapshot.status
  const label = status === 'AVAILABLE' ? 'Available' : status === 'COOKING' ? 'Occupied / Cooking' : status === 'READY' ? 'Ready to serve / bill' : 'Ready to clear'
  return (
    <button
      type="button"
      onClick={() => onSelect(tableNumber)}
      className={`table-tile ${selected ? 'table-tile-selected' : ''} ${status === 'AVAILABLE' ? 'table-available' : status === 'COOKING' ? 'table-cooking' : 'table-ready'}`}
      aria-label={`Table ${tableNumber}, ${label}`}
    >
      <div className="flex items-start justify-between gap-2">
        <div>
          <div className="table-number">{String(tableNumber).padStart(2, '0')}</div>
          <div className="table-caption">TABLE</div>
        </div>
        <span className={`status-dot status-${status.toLowerCase()}`} />
      </div>
      <div className="mt-3 min-h-[32px]">
        <div className="table-status-label">{label}</div>
        {status === 'CLEAR' && (
          <span
            className="clear-action"
            onClick={(event) => {
              event.stopPropagation()
              onClear(tableNumber)
            }}
          >
            Clear table <ChevronRight size={12} />
          </span>
        )}
      </div>
      <div className="mt-3 flex items-end justify-between gap-2">
        <span className="table-items">{snapshot.itemCount} items</span>
        <strong className="table-total">{formatINR(snapshot.total)}</strong>
      </div>
    </button>
  )
}

function TicketCard({ ticket, now, onMarkReady }) {
  const ready = ticket.status === 'READY'
  return (
    <article className={`ticket-card ${ready ? 'ticket-ready' : ''}`}>
      <div className="ticket-topline">
        <div className="flex items-center gap-3">
          <div className="ticket-table-mark">T{ticket.tableNumber}</div>
          <div>
            <div className="ticket-title">Table {ticket.tableNumber}</div>
            <div className="ticket-subtitle">KOT · {ticket.id.replace('kot-', '').slice(-7).toUpperCase()}</div>
          </div>
        </div>
        <div className="ticket-time">
          <Clock3 size={13} />
          <span>{formatElapsed(ticket.createdAt, now)}</span>
        </div>
      </div>
      <div className="ticket-items">
        {ticket.items.map((item, index) => (
          <div key={`${ticket.id}-${item.menuItemId}-${index}`} className="ticket-item-row">
            <span className="ticket-qty">{item.qty}×</span>
            <div className="min-w-0 flex-1">
              <div className="ticket-item-name">{item.name}</div>
              {!!(item.notes || []).length && (
                <div className="ticket-notes">
                  {(item.notes || []).map((note) => <span key={note}>{note}</span>)}
                </div>
              )}
            </div>
            <span className="ticket-item-price">{formatINR(item.qty * item.price)}</span>
          </div>
        ))}
      </div>
      <div className="ticket-footer">
        <div className={`ticket-status ${ready ? 'ticket-status-ready' : ''}`}>
          <span className="status-dot" />
          {ready ? 'Ready to serve' : 'Preparing'}
        </div>
        {ready ? (
          <span className="ticket-done"><Check size={14} /> Ready</span>
        ) : (
          <button type="button" className="mark-ready-button" onClick={() => onMarkReady(ticket.id)}>
            Mark Ready <ChevronRight size={14} />
          </button>
        )}
      </div>
    </article>
  )
}

function SummaryStat({ icon: Icon, label, value, foot, className = '' }) {
  return (
    <div className={`summary-stat ${className}`}>
      <div className="summary-stat-icon"><Icon size={16} /></div>
      <div className="summary-stat-label">{label}</div>
      <div className="summary-stat-value">{value}</div>
      {foot && <div className="summary-stat-foot">{foot}</div>}
    </div>
  )
}

function BillLineList({ bill, compact = false }) {
  if (!bill) return null
  return (
    <div className={`bill-lines ${compact ? 'bill-lines-compact' : ''}`}>
      {bill.lines.map((line, index) => (
        <div className="bill-line" key={`${line.menuItemId}-${index}`}>
          <div className="min-w-0">
            <div className="bill-line-name">{line.name}</div>
            {!!(line.notes || []).length && <div className="bill-line-note">{line.notes.join(' · ')}</div>}
          </div>
          <div className="bill-line-math">{line.qty} × {formatINR(line.price)}</div>
          <strong className="bill-line-total">{formatINR(line.qty * line.price)}</strong>
        </div>
      ))}
    </div>
  )
}

function ReceiptModal({ bill, onClose }) {
  if (!bill) return null
  return (
    <div className="modal-backdrop" role="presentation" onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <section className="receipt-modal" role="dialog" aria-modal="true" aria-labelledby="receipt-title">
        <div className="receipt-modal-head">
          <div>
            <div className="eyebrow">PAYMENT SUMMARY</div>
            <h2 id="receipt-title">GST Receipt</h2>
          </div>
          <button type="button" onClick={onClose} className="icon-button" aria-label="Close receipt"><X size={18} /></button>
        </div>
        <div className="receipt-paper">
          <div className="receipt-brand">
            <div className="brand-mark brand-mark-small"><AudioLines size={19} strokeWidth={2.4} /></div>
            <div>
              <div className="receipt-brand-name">TAAL KITCHEN</div>
              <div className="receipt-brand-sub">Freshly made. Happily served.</div>
            </div>
          </div>
          <div className="receipt-meta">
            <span>Receipt #{bill.id.slice(-7).toUpperCase()}</span>
            <span>{bill.createdAt.toLocaleString('en-IN')}</span>
            <span>Table {bill.tableNumber}</span>
          </div>
          <div className="receipt-dashed" />
          <div className="receipt-columns"><span>ITEM</span><span>QTY × RATE</span><span>AMOUNT</span></div>
          <BillLineList bill={bill} compact />
          <div className="receipt-dashed" />
          <div className="receipt-total-row"><span>Subtotal</span><strong>{formatINR(bill.subtotal)}</strong></div>
          <div className="receipt-total-row"><span>GST ({bill.gstRate}%)</span><strong>{formatINR(bill.gst)}</strong></div>
          <div className="receipt-grand-total"><span>GRAND TOTAL</span><strong>{formatINR(bill.grandTotal)}</strong></div>
          <div className="receipt-thanks">Thank you for dining with us! <span>♥</span></div>
        </div>
        <div className="receipt-modal-footer">
          <div className="receipt-success"><CheckCircle2 size={16} /> Table {bill.tableNumber} is ready to clear</div>
          <button type="button" className="print-button" onClick={() => window.print()}><ReceiptText size={15} /> Print receipt</button>
        </div>
      </section>
    </div>
  )
}

function App() {
  const [tickets, setTickets] = useState(createSeedTickets)
  const [commandInput, setCommandInput] = useState('')
  const [liveTranscript, setLiveTranscript] = useState('')
  const [listening, setListening] = useState(false)
  const [isMuted, setIsMuted] = useState(false)
  const [now, setNow] = useState(Date.now())
  const [selectedTable, setSelectedTable] = useState(4)
  const [pendingClear, setPendingClear] = useState([])
  const [latestBill, setLatestBill] = useState(null)
  const [billModal, setBillModal] = useState(null)
  const [todayRevenue, setTodayRevenue] = useState(4860)
  const [toast, setToast] = useState(null)
  const [readyAlert, setReadyAlert] = useState(null)
  const [lastCommand, setLastCommand] = useState('')
  const recognitionRef = useRef(null)
  const toastTimerRef = useRef(null)

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => () => {
    if (recognitionRef.current) recognitionRef.current.stop()
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
  }, [])

  const activeTickets = useMemo(() => tickets.filter((ticket) => ACTIVE_STATUSES.includes(ticket.status)), [tickets])
  const tableSnapshots = useMemo(() => Array.from({ length: 8 }, (_, index) => getTableSnapshot(tickets, index + 1)), [tickets])
  const activeOrderCount = activeTickets.length
  const topSeller = useMemo(() => {
    const tally = new Map([
      ['Butter Naan', 18], ['Paneer Tikka', 12], ['Dal Makhani', 9], ['Masala Dosa', 14],
      ['Filter Coffee', 16], ['Masala Chaas', 8], ['Chicken Biryani', 11], ['Gulab Jamun', 7],
    ])
    tickets.forEach((ticket) => ticket.items.forEach((item) => tally.set(item.name, (tally.get(item.name) || 0) + item.qty)))
    return [...tally.entries()].sort((a, b) => b[1] - a[1])[0]
  }, [tickets])

  const notify = useCallback((message, tone = 'success') => {
    setToast({ message, tone })
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current)
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3800)
  }, [])

  const speak = useCallback((message) => {
    if (isMuted || !('speechSynthesis' in window)) return
    window.speechSynthesis.cancel()
    const utterance = new SpeechSynthesisUtterance(message)
    utterance.lang = 'en-IN'
    utterance.rate = 0.96
    const voices = window.speechSynthesis.getVoices()
    const indianVoice = voices.find((voice) => voice.lang?.toLowerCase() === 'en-in')
    if (indianVoice) utterance.voice = indianVoice
    window.speechSynthesis.speak(utterance)
  }, [isMuted])

  const markTableReady = useCallback((tableNumber) => {
    const changed = tickets.some((ticket) => ticket.tableNumber === tableNumber && ticket.status === 'COOKING')
    if (changed) {
      setTickets((current) => current.map((ticket) =>
        ticket.tableNumber === tableNumber && ticket.status === 'COOKING'
          ? { ...ticket, status: 'READY' }
          : ticket,
      ))
      setReadyAlert(tableNumber)
      window.setTimeout(() => setReadyAlert((current) => current === tableNumber ? null : current), 6500)
      notify(`Table ${tableNumber} is ready. Waiter has been notified.`)
      speak(`Table ${tableNumber} is ready to serve.`)
    } else {
      notify(`No cooking ticket found for Table ${tableNumber}.`, 'warning')
    }
  }, [notify, speak, tickets])

  const executeCommand = useCallback((rawCommand) => {
    const source = String(rawCommand || '').trim()
    if (!source) {
      notify('Speak or type a command first.', 'warning')
      return
    }
    const parsed = parseVoiceCommand(source)
    setLastCommand(source)
    setCommandInput(source)

    if (!parsed.tableNumber || parsed.tableNumber < 1 || parsed.tableNumber > 8) {
      notify('Please mention a table number from 1 to 8.', 'warning')
      return
    }
    const tableNumber = parsed.tableNumber
    setSelectedTable(tableNumber)

    if (parsed.intent === 'NEW_ORDER') {
      const newTicket = {
        id: makeId(),
        tableNumber,
        status: 'COOKING',
        createdAt: Date.now(),
        items: parsed.items,
      }
      setTickets((current) => [...current, newTicket])
      setPendingClear((current) => current.filter((number) => number !== tableNumber))
      const summary = parsed.items.map((item) => `${item.qty} ${item.name}`).join(', ')
      notify(`KOT sent · Table ${tableNumber}: ${summary}`)
      speak(`Order added for Table ${tableNumber} and sent to kitchen.`)
      setCommandInput('')
      setLiveTranscript('')
      return
    }

    if (parsed.intent === 'ORDER_READY') {
      markTableReady(tableNumber)
      setCommandInput('')
      setLiveTranscript('')
      return
    }

    if (parsed.intent === 'GENERATE_BILL') {
      const bill = makeBill(tickets, tableNumber)
      if (bill.lines.length === 0) {
        notify(`There is no active order to bill at Table ${tableNumber}.`, 'warning')
        return
      }
      setTickets((current) => current.map((ticket) =>
        ticket.tableNumber === tableNumber && ACTIVE_STATUSES.includes(ticket.status)
          ? { ...ticket, status: 'BILLED' }
          : ticket,
      ))
      setPendingClear((current) => current.includes(tableNumber) ? current : [...current, tableNumber])
      setTodayRevenue((current) => current + bill.grandTotal)
      setLatestBill(bill)
      setBillModal(bill)
      notify(`Bill generated for Table ${tableNumber} · ${formatINR(bill.grandTotal)}`)
      speak(`Bill generated for Table ${tableNumber}. Total is ${bill.grandTotal} rupees.`)
      setCommandInput('')
      setLiveTranscript('')
      return
    }

    notify(getParserHelp(), 'warning')
  }, [markTableReady, notify, speak, tickets])

  const startListening = () => {
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop()
      return
    }
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition
    if (!SpeechRecognition) {
      notify('Speech recognition is not supported in this browser. Type a command instead.', 'warning')
      return
    }
    try {
      const recognition = new SpeechRecognition()
      recognition.lang = 'en-IN'
      recognition.interimResults = true
      recognition.continuous = false
      recognition.maxAlternatives = 1
      recognition.onstart = () => {
        setListening(true)
        setLiveTranscript('Listening…')
      }
      recognition.onresult = (event) => {
        let finalText = ''
        let interimText = ''
        for (let index = event.resultIndex; index < event.results.length; index += 1) {
          const transcript = event.results[index][0].transcript
          if (event.results[index].isFinal) finalText += transcript
          else interimText += transcript
        }
        const completeText = `${finalText} ${interimText}`.trim()
        setLiveTranscript(completeText)
        if (finalText.trim()) setCommandInput((current) => `${current ? `${current} ` : ''}${finalText.trim()}`.trim())
      }
      recognition.onerror = (event) => {
        setListening(false)
        if (event.error !== 'no-speech' && event.error !== 'aborted') notify(`Mic error: ${event.error}. You can type the command instead.`, 'warning')
      }
      recognition.onend = () => {
        setListening(false)
        setLiveTranscript('')
      }
      recognitionRef.current = recognition
      recognition.start()
    } catch {
      setListening(false)
      notify('Could not start the microphone. Check browser permissions.', 'warning')
    }
  }

  const clearTable = (tableNumber) => {
    setPendingClear((current) => current.filter((number) => number !== tableNumber))
    setSelectedTable(tableNumber)
    notify(`Table ${tableNumber} is clear and available.`)
  }

  const runDemo = (command) => {
    setCommandInput(command)
    executeCommand(command)
  }

  const selectedSnapshot = tableSnapshots[selectedTable - 1]
  const currentStatusText = listening ? 'Listening for your command' : lastCommand ? `Last command · ${lastCommand}` : 'Ready for your next command'

  return (
    <main className="app-shell min-h-screen text-white">
      <div className="app-container">
        <header className="topbar">
          <div className="flex items-center gap-3">
            <div className="brand-mark"><AudioLines size={23} strokeWidth={2.4} /></div>
            <div>
              <div className="brand-name">TAAL<span>®</span></div>
              <div className="brand-tagline">VOICE-FIRST RESTAURANT OPS</div>
            </div>
          </div>
          <div className="topbar-right">
            <div className="live-pill"><span className="live-pulse" /> LIVE SYSTEM</div>
            <div className="topbar-divider" />
            <div className="today-label">
              <span>YOUR FLOOR, IN SYNC</span>
              <strong>{new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: '2-digit', month: 'short' }).format(new Date())}</strong>
            </div>
            <button type="button" className="icon-button mute-button" onClick={() => setIsMuted((value) => !value)} aria-label={isMuted ? 'Unmute voice confirmations' : 'Mute voice confirmations'} title={isMuted ? 'Unmute voice' : 'Mute voice'}>
              {isMuted ? <VolumeX size={17} /> : <Volume2 size={17} />}
            </button>
          </div>
        </header>

        <section className="hero-card">
          <div className="hero-copy">
            <div className="eyebrow"><Sparkles size={13} /> THE RESTAURANT COMMAND CENTER</div>
            <h1>Speak orders.<br /><span>We’ll handle the rush.</span></h1>
            <p>One voice command connects your floor, kitchen and billing desk. Hindi, Hinglish or English — your call.</p>
            <div className="parser-badge">
              <span className="parser-pulse" />
              {LLM_KEY ? 'AI Parser Active' : 'API Key: Not Set (Running Built-in Smart Hinglish Parser)'}
            </div>
          </div>
          <div className="voice-console">
            <div className="voice-console-top">
              <div className="voice-console-label"><span className="tiny-live-dot" /> VOICE INPUT</div>
              <span className="voice-lang">EN-IN <span>·</span> HI / HINGLISH READY</span>
            </div>
            <div className="voice-actions">
              <button type="button" className={`mic-button ${listening ? 'mic-listening' : ''}`} onClick={startListening} aria-label={listening ? 'Stop listening' : 'Tap to speak'}>
                {listening ? <AudioLines size={25} /> : <Mic size={25} />}
                <span className="mic-ripple" />
              </button>
              <div className="voice-action-copy">
                <strong>{listening ? 'I’m listening…' : 'Tap to Speak'}</strong>
                <span>Hindi / Hinglish / English</span>
              </div>
              <div className="voice-divider" />
              <div className="text-command-wrap">
                <label htmlFor="command-input">OR DICTATE HERE WITH WISPR FLOW</label>
                <div className="command-input-row">
                  <input
                    id="command-input"
                    type="text"
                    value={commandInput}
                    onChange={(event) => setCommandInput(event.target.value)}
                    onKeyDown={(event) => event.key === 'Enter' && executeCommand(commandInput)}
                    placeholder="e.g. Table 4 pe do butter naan…"
                    autoComplete="off"
                  />
                  <button type="button" className="execute-button" onClick={() => executeCommand(commandInput)}>Execute <ChevronRight size={16} /></button>
                </div>
              </div>
            </div>
            <div className={`transcript-line ${listening ? 'transcript-active' : ''}`}>
              <span className="transcript-label">LIVE TRANSCRIPT</span>
              <span className="transcript-value">{liveTranscript || currentStatusText}</span>
              {listening && <span className="transcript-cursor" />}
            </div>
            <div className="demo-commands">
              <span className="demo-label">TRY A COMMAND</span>
              {DEMO_COMMANDS.map((command, index) => (
                <button type="button" className="demo-pill" key={command} onClick={() => runDemo(command)}>
                  <span>{index + 1}</span>{command}
                </button>
              ))}
            </div>
          </div>
          <div className="hero-orbit hero-orbit-one" />
          <div className="hero-orbit hero-orbit-two" />
        </section>

        <div className="section-heading-row">
          <div>
            <div className="eyebrow">AT A GLANCE</div>
            <h2>Your operations, <span>live.</span></h2>
          </div>
          <div className="sync-indicator"><Activity size={14} /> All 3 panels synced <span>·</span> Updated just now</div>
        </div>

        <section className="dashboard-grid">
          <section className="panel floor-panel">
            <div className="panel-heading">
              <div className="panel-heading-icon floor-icon"><CircleDot size={17} /></div>
              <div className="min-w-0 flex-1">
                <h3>Floor & Tables</h3>
                <p>Live seating overview</p>
              </div>
              <span className="panel-count">08 TABLES</span>
            </div>
            <div className="floor-legend">
              <span><i className="legend-dot legend-green" /> Available</span>
              <span><i className="legend-dot legend-amber" /> Cooking</span>
              <span><i className="legend-dot legend-blue" /> Ready / Bill</span>
            </div>
            <div className="table-grid">
              {Array.from({ length: 8 }, (_, index) => index + 1).map((tableNumber) => (
                <TableTile
                  key={tableNumber}
                  tableNumber={tableNumber}
                  tickets={tickets}
                  pendingClear={pendingClear}
                  selected={selectedTable === tableNumber}
                  onSelect={setSelectedTable}
                  onClear={clearTable}
                />
              ))}
            </div>
            <div className="floor-footer">
              <div><strong>{tableSnapshots.filter((table) => table.status !== 'AVAILABLE').length}</strong><span> tables in service</span></div>
              <button type="button" onClick={() => setSelectedTable(4)} className="text-link">View floor map <ArrowDownRight size={13} /></button>
            </div>
          </section>

          <section className="panel kitchen-panel">
            <div className="panel-heading">
              <div className="panel-heading-icon kitchen-icon"><ChefHat size={18} /></div>
              <div className="min-w-0 flex-1">
                <h3>Kitchen Display</h3>
                <p>Live KOT · Incoming orders</p>
              </div>
              <span className="kds-live"><span className="live-pulse" /> LIVE KDS</span>
            </div>
            <div className="kds-summary-row">
              <div><strong>{activeTickets.length.toString().padStart(2, '0')}</strong><span> active tickets</span></div>
              <div><strong>{activeTickets.filter((ticket) => ticket.status === 'READY').length.toString().padStart(2, '0')}</strong><span> ready to serve</span></div>
              <div className="kds-sort">OLDEST FIRST <ChevronRight size={12} /></div>
            </div>
            {readyAlert && (
              <div className="ready-alert"><BellRing size={16} /><div><strong>Table {readyAlert} is ready!</strong><span>Waiter callout sent to the floor.</span></div><button type="button" onClick={() => setReadyAlert(null)} aria-label="Dismiss alert"><X size={15} /></button></div>
            )}
            <div className="ticket-list">
              {activeTickets.length ? [...activeTickets].sort((a, b) => a.createdAt - b.createdAt).map((ticket) => (
                <TicketCard key={ticket.id} ticket={ticket} now={now} onMarkReady={() => markTableReady(ticket.tableNumber)} />
              )) : (
                <div className="empty-state">
                  <div className="empty-icon"><ChefHat size={25} /></div>
                  <strong>Kitchen is all caught up</strong>
                  <span>New voice orders will appear here instantly.</span>
                </div>
              )}
            </div>
            <div className="kitchen-footer"><span><span className="kitchen-footer-dot" /> Auto-refreshing every second</span><span>New KOTs appear at the top</span></div>
          </section>

          <aside className="panel owner-panel">
            <div className="panel-heading">
              <div className="panel-heading-icon owner-icon"><Activity size={17} /></div>
              <div className="min-w-0 flex-1">
                <h3>Owner’s Desk</h3>
                <p>Business pulse · Today</p>
              </div>
              <span className="owner-live-label">LIVE</span>
            </div>
            <div className="revenue-card">
              <div className="revenue-topline"><span>TODAY’S REVENUE</span><span className="revenue-trend"><ArrowDownRight size={13} /> LIVE</span></div>
              <div className="revenue-amount">{formatINR(todayRevenue)}</div>
              <div className="revenue-foot"><span className="revenue-mini-bars"><i /><i /><i /><i /><i /><i /><i /><i /><i /><i /></span><span>Including today’s billed orders</span></div>
            </div>
            <div className="owner-stats-grid">
              <SummaryStat icon={ShoppingBag} label="ACTIVE ORDERS" value={String(activeOrderCount).padStart(2, '0')} foot="Across all tables" />
              <SummaryStat icon={Coffee} label="TOP SELLING DISH" value={topSeller[0]} foot={`${topSeller[1]} sold today`} className="top-dish-stat" />
            </div>
            <div className="bill-preview-section">
              <div className="bill-preview-heading">
                <div><h4>Digital bill preview</h4><p>{latestBill ? `Latest · Table ${latestBill.tableNumber}` : `Selected · Table ${selectedTable}`}</p></div>
                {latestBill && <span className="bill-generated-tag"><Check size={11} /> GENERATED</span>}
              </div>
              {latestBill ? (
                <>
                  <div className="bill-preview-meta"><span>{latestBill.lines.reduce((sum, line) => sum + line.qty, 0)} items</span><span>{timeLabel(latestBill.createdAt)}</span></div>
                  <BillLineList bill={latestBill} compact />
                  <div className="bill-preview-total"><span>Grand total <small>incl. 5% GST</small></span><strong>{formatINR(latestBill.grandTotal)}</strong></div>
                  <button type="button" className="view-receipt-button" onClick={() => setBillModal(latestBill)}>View GST receipt <ChevronRight size={14} /></button>
                </>
              ) : (
                <>
                  <div className="bill-placeholder">
                    <div className="bill-placeholder-icon"><ReceiptText size={17} /></div>
                    <span>Generate a bill by voice to see an itemized GST receipt here.</span>
                  </div>
                  <div className="selected-table-total"><span>Table {selectedTable} running total</span><strong>{formatINR(selectedSnapshot.total)}</strong></div>
                  <button type="button" className="generate-bill-shortcut" disabled={selectedSnapshot.total === 0} onClick={() => executeCommand(`Table ${selectedTable} ka bill bana do`)}><CreditCard size={14} /> Generate bill for Table {selectedTable}</button>
                </>
              )}
            </div>
            <div className="owner-footer"><span><IndianRupee size={12} /> All figures in INR</span><span>GST calculated @ 5%</span></div>
          </aside>
        </section>

        <footer className="app-footer">
          <div className="footer-brand"><span className="footer-brand-dot" /> TAAL <span>·</span> MADE FOR THE BHARAT HOSPITALITY FLOOR</div>
          <div className="footer-right"><span>LOCAL MODE ACTIVE</span><span className="footer-separator" /> <span>NO API KEY REQUIRED</span></div>
        </footer>
      </div>

      {toast && <div className={`toast toast-${toast.tone}`} role="status"><span className="toast-icon">{toast.tone === 'warning' ? <BellRing size={16} /> : <CheckCircle2 size={16} />}</span>{toast.message}<button type="button" onClick={() => setToast(null)} aria-label="Dismiss notification"><X size={15} /></button></div>}
      <ReceiptModal bill={billModal} onClose={() => setBillModal(null)} />
    </main>
  )
}

export default App
