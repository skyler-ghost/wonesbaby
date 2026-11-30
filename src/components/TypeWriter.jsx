import { useEffect, useMemo, useRef, useState } from 'react'
import { useInView } from 'framer-motion'

// Splits "plain **bold** plain" into [{ t, b }] pieces so bold text can be typed too.
const parse = (text) =>
  text.split('**').map((t, i) => ({ t, b: i % 2 === 1 })).filter((p) => p.t)

const TICK = 25 // ms between updates

// How long (ms) a text takes to type: ~25ms per character, capped so long paragraphs don't drag.
export const typeDuration = (text, max = 5000) =>
  Math.min(text.replace(/\*\*/g, '').length * TICK, max)

// Types `text` out once it scrolls into view. Wrap **word** to make it bold.
// Full text is rendered invisibly underneath, so the layout never jumps while typing.
const TypeWriter = ({ text, delay = 0, maxDuration = 5000, as: Tag = 'p', className = '' }) => {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '0px 0px -80px 0px' })
  const parts = useMemo(() => parse(text), [text])
  const total = useMemo(() => parts.reduce((n, p) => n + p.t.length, 0), [parts])
  const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
  const [count, setCount] = useState(reduced ? total : 0)

  useEffect(() => {
    if (!inView || reduced) return
    const step = Math.max(1, Math.ceil(total / (typeDuration(text, maxDuration) / TICK)))
    let timer
    const start = setTimeout(() => {
      timer = setInterval(() => {
        setCount((c) => {
          if (c + step >= total) { clearInterval(timer); return total }
          return c + step
        })
      }, TICK)
    }, delay)
    return () => { clearTimeout(start); clearInterval(timer) }
  }, [inView, reduced, total, text, delay, maxDuration])

  // Render the first `n` characters across the bold/plain pieces
  const render = (n) => {
    let left = n
    return parts.map((p, i) => {
      const slice = p.t.slice(0, Math.max(0, left))
      left -= p.t.length
      return p.b ? <b key={i}>{slice}</b> : <span key={i}>{slice}</span>
    })
  }

  const typing = inView && count < total
  return (
    <Tag ref={ref} className={`grid ${className}`} aria-label={text.replace(/\*\*/g, '')}>
      <span aria-hidden className='invisible col-start-1 row-start-1'>{render(total)}</span>
      <span aria-hidden className='col-start-1 row-start-1'>
        {render(count)}
        {typing && <span className='typing-caret'>|</span>}
      </span>
    </Tag>
  )
}

export default TypeWriter
