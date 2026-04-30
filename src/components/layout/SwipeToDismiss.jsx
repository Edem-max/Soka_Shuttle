import { useState } from 'react'

const THRESHOLD = 80 // px of leftward drag needed to trigger dismiss

export default function SwipeToDismiss({ onDismiss, children }) {
  const [startX, setStartX] = useState(0)
  const [offset, setOffset] = useState(0)
  const [dragging, setDragging] = useState(false)
  const [dismissing, setDismissing] = useState(false)

  const handlePointerDown = (e) => {
    // Ignore right-click
    if (e.button !== undefined && e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    setStartX(e.clientX)
    setDragging(true)
    setOffset(0)
  }

  const handlePointerMove = (e) => {
    if (!dragging) return
    const dx = e.clientX - startX
    // Only track leftward movement
    setOffset(dx < 0 ? dx : 0)
  }

  const handlePointerUp = () => {
    if (!dragging) return
    setDragging(false)
    if (offset < -THRESHOLD) {
      setDismissing(true)
      setTimeout(onDismiss, 280)
    } else {
      setOffset(0)
    }
  }

  return (
    <div
      style={{
        transform: dismissing ? 'translateX(-110%)' : `translateX(${offset}px)`,
        opacity: dismissing ? 0 : Math.max(0, 1 + offset / 160),
        transition: dragging ? 'none' : 'transform 0.28s ease, opacity 0.28s ease',
        touchAction: 'pan-y',
        userSelect: 'none',
        cursor: dragging ? 'grabbing' : 'default',
        willChange: 'transform',
        overflow: 'hidden',
      }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      {children}
    </div>
  )
}
