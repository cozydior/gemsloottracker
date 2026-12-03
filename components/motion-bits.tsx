"use client"

import { useEffect } from "react"
import { animate, motion, useMotionValue, useTransform } from "motion/react"
import { formatCents, formatSignedCents } from "@/lib/money"

export function Reveal({
  children,
  delay = 0,
  className,
}: {
  children: React.ReactNode
  delay?: number
  className?: string
}) {
  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: "spring", stiffness: 110, damping: 20, delay }}
    >
      {children}
    </motion.div>
  )
}

export function AnimatedMoney({
  cents,
  signed = false,
  from,
  className,
}: {
  cents: number
  signed?: boolean
  from?: number
  className?: string
}) {
  const value = useMotionValue(from ?? cents)
  const text = useTransform(value, (v) => (signed ? formatSignedCents(Math.round(v)) : formatCents(Math.round(v))))

  useEffect(() => {
    const controls = animate(value, cents, { duration: 0.9, ease: [0.22, 1, 0.36, 1] })
    return () => controls.stop()
  }, [cents, value])

  return <motion.span className={className}>{text}</motion.span>
}
