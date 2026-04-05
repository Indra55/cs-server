"use client"

import * as React from "react"
import {
  add,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  getDay,
  isEqual,
  isSameDay,
  isSameMonth,
  isToday,
  parse,
  startOfToday,
  startOfWeek,
} from "date-fns"
import { cn } from "@/lib/utils"
import { AnimatePresence, motion } from "framer-motion"
import Link from "next/link"

/* ─── Types ─── */
interface Event {
  id: string
  name: string
  time: string
  datetime: string
  status?: string
  customer?: string
  deity?: string
  location?: string
}

interface CalendarData {
  day: Date
  events: Event[]
}

interface FullScreenCalendarProps {
  data: CalendarData[]
}

/* ─── Panchang helpers (mock – replace with real data) ─── */
function getPanchangLabel(day: Date): string | null {
  const d = day.getDate()
  if (d === 15) return "PURNIMA"
  if (d === 30 || d === 29) return "AMAVASYA"
  if (d === 11 || d === 26) return "EKADASHI"
  if (d === 3 || d === 18) return "TRITIYA"
  return null
}

const colStartClasses = [
  "",
  "col-start-2",
  "col-start-3",
  "col-start-4",
  "col-start-5",
  "col-start-6",
  "col-start-7",
]

/* ─── Component ─── */
export function FullScreenCalendar({ data }: FullScreenCalendarProps) {
  const today = startOfToday()
  const [selectedDay, setSelectedDay] = React.useState<Date | null>(null)
  const [isMobileModalOpen, setIsMobileModalOpen] = React.useState(false)
  const [currentMonth, setCurrentMonth] = React.useState(
    format(today, "MMM-yyyy"),
  )
  const firstDayCurrentMonth = parse(currentMonth, "MMM-yyyy", new Date())
  const sidebarRef = React.useRef<HTMLDivElement>(null)

  const days = eachDayOfInterval({
    start: startOfWeek(firstDayCurrentMonth),
    end: endOfWeek(endOfMonth(firstDayCurrentMonth)),
  })

  function previousMonth() {
    const prev = add(firstDayCurrentMonth, { months: -1 })
    setCurrentMonth(format(prev, "MMM-yyyy"))
  }

  function nextMonth() {
    const next = add(firstDayCurrentMonth, { months: 1 })
    setCurrentMonth(format(next, "MMM-yyyy"))
  }

  function goToToday() {
    setCurrentMonth(format(today, "MMM-yyyy"))
    setSelectedDay(today)
  }

  /* Close sidebar on outside click */
  React.useEffect(() => {
    function handleClick(e: MouseEvent) {
      if (
        sidebarRef.current &&
        !sidebarRef.current.contains(e.target as Node)
      ) {
        /* Don't close if clicking a calendar cell – the cell handler will re-set */
        const target = e.target as HTMLElement
        if (target.closest("[data-calendar-cell]")) return
        setSelectedDay(null)
      }
    }
    if (selectedDay) {
      document.addEventListener("mousedown", handleClick)
    }
    return () => document.removeEventListener("mousedown", handleClick)
  }, [selectedDay])

  const selectedDayEvents =
    selectedDay
      ? data.find((d) => isSameDay(d.day, selectedDay))?.events || []
      : []

  const panchangLabelSelected = selectedDay
    ? getPanchangLabel(selectedDay)
    : null

  const weekDays = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

  return (
    <>
      {/* ─── Google Fonts (Playfair Display + DM Sans) ─── */}
      {/* eslint-disable-next-line @next/next/no-css-tags */}
      <style jsx global>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;500;600;700;800&family=DM+Sans:wght@300;400;500;600;700&display=swap');
      `}</style>

      <div
        style={{
          fontFamily: "'DM Sans', sans-serif",
          background: "#FDFAF5",
          minHeight: "100%",
          position: "relative",
        }}
      >
        {/* ─── Header ─── */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            padding: "28px 32px 20px",
          }}
        >
          <div>
            <h2
              style={{
                fontFamily: "'Playfair Display', serif",
                fontSize: "2.25rem",
                fontWeight: 700,
                color: "#2B2220",
                letterSpacing: "-0.02em",
                lineHeight: 1.15,
                margin: 0,
              }}
            >
              {format(firstDayCurrentMonth, "MMMM yyyy")}
            </h2>
            <p
              style={{
                fontSize: "0.75rem",
                fontWeight: 600,
                letterSpacing: "0.18em",
                textTransform: "uppercase",
                color: "#A3887A",
                marginTop: 6,
              }}
            >
              Panchang &middot; Ritual Calendar
            </p>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <button
              onClick={previousMonth}
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                border: "1px solid rgba(200,89,10,0.18)",
                background: "rgba(200,89,10,0.04)",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#C8590A",
                fontSize: 20,
                transition: "all 0.2s",
              }}
              onMouseEnter={(e) =>
                (e.currentTarget.style.background = "rgba(200,89,10,0.12)")
              }
              onMouseLeave={(e) =>
                (e.currentTarget.style.background = "rgba(200,89,10,0.04)")
              }
            >
              ‹
            </button>
            <button
              onClick={goToToday}
              style={{
                height: 40,
                padding: "0 22px",
                borderRadius: 12,
                border: "1px solid rgba(200,89,10,0.18)",
                background: "rgba(200,89,10,0.04)",
                cursor: "pointer",
                fontFamily: "'DM Sans', sans-serif",
                fontSize: "0.8125rem",
                fontWeight: 700,
                letterSpacing: "0.04em",
                color: "#C8590A",
                transition: "all 0.2s",
              }}
              onMouseEnter={(e) =>
                (e.currentTarget.style.background = "rgba(200,89,10,0.12)")
              }
              onMouseLeave={(e) =>
                (e.currentTarget.style.background = "rgba(200,89,10,0.04)")
              }
            >
              Today
            </button>
            <button
              onClick={nextMonth}
              style={{
                width: 40,
                height: 40,
                borderRadius: 12,
                border: "1px solid rgba(200,89,10,0.18)",
                background: "rgba(200,89,10,0.04)",
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#C8590A",
                fontSize: 20,
                transition: "all 0.2s",
              }}
              onMouseEnter={(e) =>
                (e.currentTarget.style.background = "rgba(200,89,10,0.12)")
              }
              onMouseLeave={(e) =>
                (e.currentTarget.style.background = "rgba(200,89,10,0.04)")
              }
            >
              ›
            </button>
          </div>
        </div>

        {/* ─── Day-of-Week Headers ─── */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(7, 1fr)",
            padding: "0 32px",
          }}
        >
          {weekDays.map((d) => (
            <div
              key={d}
              style={{
                textAlign: "center",
                padding: "10px 0",
                fontSize: "0.6875rem",
                fontWeight: 700,
                letterSpacing: "0.14em",
                textTransform: "uppercase",
                color: "#A3887A",
              }}
            >
              {d}
            </div>
          ))}
        </div>

        {/* ─── Calendar Grid ─── */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(7, 1fr)",
            margin: "0 32px 32px",
            border: "1px solid #EDE5DA",
            borderRadius: 16,
            overflow: "hidden",
            background: "#FFFFFF",
            boxShadow: "0 2px 12px rgba(43,34,32,0.04)",
          }}
        >
          {days.map((day, dayIdx) => {
            const dayData = data.find((d) => isSameDay(d.day, day))
            const events = dayData?.events || []
            const hasEvents = events.length > 0
            const isSelected = selectedDay ? isEqual(day, selectedDay) : false
            const inMonth = isSameMonth(day, firstDayCurrentMonth)
            const panchangLabel = getPanchangLabel(day)
            const todayFlag = isToday(day)
            const maxVisibleEvents = 2

            return (
              <div
                key={day.toString()}
                data-calendar-cell
                onClick={() => {
                  setSelectedDay(day)
                  if (window.innerWidth < 1024) {
                    setIsMobileModalOpen(true)
                  }
                }}
                className={cn(dayIdx === 0 && colStartClasses[getDay(day)])}
                style={{
                  minHeight: 110,
                  padding: "10px 10px 8px",
                  cursor: "pointer",
                  borderRight: "1px solid #EDE5DA",
                  borderBottom: "1px solid #EDE5DA",
                  background: isSelected
                    ? "rgba(200,89,10,0.05)"
                    : !inMonth
                      ? "#FAF7F2"
                      : "#FFFFFF",
                  transition: "background 0.25s, box-shadow 0.25s",
                  position: "relative",
                  ...(isSelected
                    ? {
                        boxShadow: "inset 0 0 0 1.5px rgba(200,89,10,0.25)",
                      }
                    : {}),
                }}
                onMouseEnter={(e) => {
                  if (!isSelected)
                    e.currentTarget.style.background = "#FBF6EF"
                }}
                onMouseLeave={(e) => {
                  if (!isSelected)
                    e.currentTarget.style.background = !inMonth
                      ? "#FAF7F2"
                      : "#FFFFFF"
                }}
              >
                {/* Date Number */}
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "flex-start",
                    marginBottom: 4,
                  }}
                >
                  <span
                    style={{
                      display: "inline-flex",
                      alignItems: "center",
                      justifyContent: "center",
                      width: 32,
                      height: 32,
                      borderRadius: "50%",
                      fontSize: "0.875rem",
                      fontWeight: todayFlag ? 800 : 600,
                      fontFamily: "'DM Sans', sans-serif",
                      background: todayFlag ? "#C8590A" : "transparent",
                      color: todayFlag
                        ? "#FFFFFF"
                        : !inMonth
                          ? "#C8BCAE"
                          : "#2B2220",
                      transition: "all 0.2s",
                    }}
                  >
                    {format(day, "d")}
                  </span>
                </div>

                {/* Panchang Tag */}
                {panchangLabel && inMonth && (
                  <div
                    style={{
                      fontSize: "0.5625rem",
                      fontWeight: 800,
                      letterSpacing: "0.1em",
                      textTransform: "uppercase",
                      color:
                        panchangLabel === "PURNIMA"
                          ? "#B8860B"
                          : panchangLabel === "AMAVASYA"
                            ? "#6D4C41"
                            : "#C8590A",
                      background:
                        panchangLabel === "PURNIMA"
                          ? "rgba(184,134,11,0.08)"
                          : panchangLabel === "AMAVASYA"
                            ? "rgba(109,76,65,0.08)"
                            : "rgba(200,89,10,0.07)",
                      padding: "2px 7px",
                      borderRadius: 4,
                      marginBottom: 4,
                      width: "fit-content",
                    }}
                  >
                    {panchangLabel === "PURNIMA"
                      ? "○ Purnima"
                      : panchangLabel === "AMAVASYA"
                        ? "● Amavasya"
                        : panchangLabel === "EKADASHI"
                          ? "◈ Ekadashi"
                          : "△ Tritiya"}
                  </div>
                )}

                {/* Event Pills */}
                {hasEvents && inMonth && (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 3,
                    }}
                  >
                    {events.slice(0, maxVisibleEvents).map((event) => (
                      <div
                        key={event.id}
                        style={{
                          display: "flex",
                          alignItems: "center",
                          gap: 0,
                          fontSize: "0.625rem",
                          fontWeight: 600,
                          color: "#4A3728",
                          background: "rgba(200,89,10,0.04)",
                          borderRadius: 6,
                          padding: "3px 8px 3px 0",
                          borderLeft: "3px solid #C8590A",
                          overflow: "hidden",
                          lineHeight: 1.3,
                        }}
                      >
                        <span
                          style={{
                            paddingLeft: 6,
                            whiteSpace: "nowrap",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                          }}
                        >
                          {event.name}
                        </span>
                      </div>
                    ))}
                    {events.length > maxVisibleEvents && (
                      <span
                        style={{
                          fontSize: "0.5625rem",
                          fontWeight: 800,
                          color: "#C8590A",
                          letterSpacing: "0.02em",
                          paddingLeft: 3,
                        }}
                      >
                        +{events.length - maxVisibleEvents} more
                      </span>
                    )}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      </div>

      {/* ─── Floating Sidebar ─── */}
      <AnimatePresence>
        {selectedDay && (
          <>
            {/* Backdrop (transparent but captures outside click on mobile) */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              style={{
                position: "fixed",
                inset: 0,
                zIndex: 90,
                pointerEvents: "auto",
                /* invisible backdrop – click captured by useEffect */
              }}
              onClick={() => setSelectedDay(null)}
            />

            <motion.div
              ref={sidebarRef}
              key={selectedDay.toString()}
              initial={{ opacity: 0, x: 30 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 30 }}
              transition={{ duration: 0.35, ease: [0.4, 0, 0.2, 1] }}
              style={{
                position: "fixed",
                top: 24,
                right: 24,
                bottom: 24,
                width: 400,
                maxWidth: "calc(100vw - 48px)",
                zIndex: 100,
                background: "#FDFAF5",
                borderRadius: 20,
                border: "1px solid #EDE5DA",
                boxShadow:
                  "0 24px 64px rgba(43,34,32,0.14), 0 8px 20px rgba(43,34,32,0.06)",
                display: "flex",
                flexDirection: "column",
                overflow: "hidden",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Sidebar Header */}
              <div
                style={{
                  padding: "28px 28px 22px",
                  borderBottom: "1px solid #EDE5DA",
                  background:
                    "linear-gradient(180deg, rgba(200,89,10,0.04) 0%, transparent 100%)",
                }}
              >
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "flex-start",
                  }}
                >
                  <div>
                    <div
                      style={{
                        fontFamily: "'Playfair Display', serif",
                        fontSize: "3.5rem",
                        fontWeight: 800,
                        color: "#2B2220",
                        lineHeight: 1,
                      }}
                    >
                      {format(selectedDay, "d")}
                    </div>
                    <div
                      style={{
                        fontFamily: "'DM Sans', sans-serif",
                        fontSize: "0.9375rem",
                        fontWeight: 500,
                        color: "#7D6B5D",
                        marginTop: 4,
                      }}
                    >
                      {format(selectedDay, "MMMM yyyy")}
                    </div>
                    <div
                      style={{
                        fontFamily: "'DM Sans', sans-serif",
                        fontSize: "0.8125rem",
                        fontWeight: 500,
                        color: "#A3887A",
                        marginTop: 2,
                      }}
                    >
                      {format(selectedDay, "EEEE")}
                    </div>
                  </div>
                  <button
                    onClick={() => setSelectedDay(null)}
                    style={{
                      width: 36,
                      height: 36,
                      borderRadius: 10,
                      border: "1px solid #EDE5DA",
                      background: "#FFFFFF",
                      cursor: "pointer",
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 18,
                      color: "#7D6B5D",
                      transition: "all 0.2s",
                    }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.background = "#F5EFE7"
                      e.currentTarget.style.color = "#2B2220"
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.background = "#FFFFFF"
                      e.currentTarget.style.color = "#7D6B5D"
                    }}
                  >
                    ✕
                  </button>
                </div>

                {/* Panchang Badge */}
                {panchangLabelSelected && (
                  <div
                    style={{
                      marginTop: 14,
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 6,
                      fontSize: "0.6875rem",
                      fontWeight: 700,
                      letterSpacing: "0.08em",
                      textTransform: "uppercase",
                      color: "#C8590A",
                      background: "rgba(200,89,10,0.08)",
                      padding: "5px 14px",
                      borderRadius: 8,
                      border: "1px solid rgba(200,89,10,0.12)",
                    }}
                  >
                    <span
                      style={{
                        width: 6,
                        height: 6,
                        borderRadius: "50%",
                        background: "#C8590A",
                      }}
                    />
                    {panchangLabelSelected}
                  </div>
                )}
              </div>

              {/* Events List */}
              <div
                style={{
                  flex: 1,
                  overflowY: "auto",
                  padding: "20px 28px 28px",
                }}
              >
                {selectedDayEvents.length === 0 ? (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      height: "100%",
                      minHeight: 240,
                      color: "#C8BCAE",
                      textAlign: "center",
                    }}
                  >
                    <span
                      className="material-icons-outlined"
                      style={{ fontSize: "3.5rem", opacity: 0.4 }}
                    >
                      self_improvement
                    </span>
                    <p
                      style={{
                        fontFamily: "'Playfair Display', serif",
                        fontSize: "1.125rem",
                        fontWeight: 500,
                        marginTop: 16,
                        color: "#A3887A",
                      }}
                    >
                      No rituals scheduled
                    </p>
                    <p
                      style={{
                        fontSize: "0.8125rem",
                        color: "#C8BCAE",
                        marginTop: 6,
                      }}
                    >
                      This day awaits your devotion
                    </p>
                  </div>
                ) : (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      gap: 14,
                    }}
                  >
                    <div
                      style={{
                        fontSize: "0.6875rem",
                        fontWeight: 700,
                        letterSpacing: "0.14em",
                        textTransform: "uppercase",
                        color: "#A3887A",
                        marginBottom: 2,
                      }}
                    >
                      {selectedDayEvents.length} Ritual
                      {selectedDayEvents.length !== 1 && "s"} Scheduled
                    </div>

                    {selectedDayEvents.map((event, index) => (
                      <motion.div
                        key={event.id}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{
                          delay: index * 0.08,
                          duration: 0.3,
                          ease: [0.4, 0, 0.2, 1],
                        }}
                      >
                        <Link href={`/order-detail?id=${event.id}`} style={{ textDecoration: 'none' }}>
                          <div
                            style={{
                              background: "#FFFFFF",
                              borderRadius: 14,
                              border: "1px solid #EDE5DA",
                              padding: "18px 20px",
                              position: "relative",
                              overflow: "hidden",
                              transition: "box-shadow 0.25s, border-color 0.25s",
                              cursor: "pointer",
                            }}
                            onMouseEnter={(e) => {
                              e.currentTarget.style.boxShadow =
                                "0 6px 20px rgba(200,89,10,0.08)"
                              e.currentTarget.style.borderColor =
                                "rgba(200,89,10,0.2)"
                            }}
                            onMouseLeave={(e) => {
                              e.currentTarget.style.boxShadow = "none"
                              e.currentTarget.style.borderColor = "#EDE5DA"
                            }}
                          >
                            {/* Left accent bar */}
                            <div
                              style={{
                                position: "absolute",
                                top: 0,
                                left: 0,
                                width: 4,
                                height: "100%",
                                background:
                                  "linear-gradient(180deg, #C8590A, #E8930A)",
                                borderRadius: "4px 0 0 4px",
                              }}
                            />

                            <h4
                              style={{
                                fontFamily: "'Playfair Display', serif",
                                fontSize: "1.0625rem",
                                fontWeight: 700,
                                color: "#2B2220",
                                margin: 0,
                                lineHeight: 1.3,
                              }}
                            >
                              {event.name}
                            </h4>

                            {event.customer && (
                              <p
                                style={{
                                  fontSize: "0.75rem",
                                  fontWeight: 600,
                                  color: "#A3887A",
                                  textTransform: "uppercase",
                                  letterSpacing: "0.06em",
                                  margin: 0,
                                  marginTop: 4,
                                }}
                              >
                                Devotee: {event.customer}
                              </p>
                            )}

                            <div
                              style={{
                                display: "flex",
                                alignItems: "center",
                                gap: 14,
                                marginTop: 12,
                                flexWrap: "wrap",
                              }}
                            >
                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: 5,
                                  fontSize: "0.75rem",
                                  fontWeight: 600,
                                  color: "#C8590A",
                                  background: "rgba(200,89,10,0.06)",
                                  padding: "4px 12px",
                                  borderRadius: 8,
                                }}
                              >
                                <span
                                  className="material-icons-outlined"
                                  style={{ fontSize: 15 }}
                                >
                                  schedule
                                </span>
                                {event.time}
                              </div>
                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: 4,
                                  fontSize: "0.7rem",
                                  fontWeight: 500,
                                  color: "#7D6B5D",
                                }}
                              >
                                <span
                                  className="material-icons-outlined"
                                  style={{ fontSize: 15 }}
                                >
                                  location_on
                                </span>
                                {event.location || "Main Sanctuary"}
                              </div>
                            </div>

                            {/* CTA Button */}
                            <div
                              style={{
                                width: "100%",
                                marginTop: 16,
                                padding: "11px 0",
                                borderRadius: 10,
                                border: "1.5px solid #C8590A",
                                background:
                                  "linear-gradient(135deg, #C8590A 0%, #E07620 100%)",
                                color: "#FFFFFF",
                                fontFamily: "'DM Sans', sans-serif",
                                fontSize: "0.8125rem",
                                fontWeight: 700,
                                letterSpacing: "0.06em",
                                cursor: "pointer",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                gap: 8,
                                transition: "all 0.3s",
                              }}
                            >
                              <span
                                className="material-icons-outlined"
                                style={{ fontSize: 18 }}
                              >
                                play_circle
                              </span>
                              Commence Ritual
                            </div>
                          </div>
                        </Link>
                      </motion.div>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>

      {/* ─── Mobile Drawer Modal ─── */}
      <AnimatePresence>
        {isMobileModalOpen && selectedDay && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            style={{
              position: "fixed",
              inset: 0,
              zIndex: 200,
              background: "rgba(0,0,0,0.55)",
              backdropFilter: "blur(4px)",
            }}
            onClick={() => setIsMobileModalOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: "100%" }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: "100%" }}
              transition={{ type: "spring", damping: 25, stiffness: 200 }}
              style={{
                position: "fixed",
                bottom: 0,
                left: 0,
                right: 0,
                height: "75vh",
                background: "#FDFAF5",
                borderRadius: "28px 28px 0 0",
                borderTop: "1px solid #EDE5DA",
                boxShadow: "0 -8px 40px rgba(43,34,32,0.15)",
                display: "flex",
                flexDirection: "column",
                overflow: "hidden",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              {/* Handle */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "center",
                  padding: "12px 0 6px",
                  cursor: "pointer",
                }}
                onClick={() => setIsMobileModalOpen(false)}
              >
                <div
                  style={{
                    width: 48,
                    height: 5,
                    borderRadius: 999,
                    background: "#D3C4B4",
                  }}
                />
              </div>

              {/* Mobile Header */}
              <div
                style={{
                  padding: "16px 24px 14px",
                  borderBottom: "1px solid #EDE5DA",
                }}
              >
                <h3
                  style={{
                    fontFamily: "'Playfair Display', serif",
                    fontSize: "1.375rem",
                    fontWeight: 700,
                    color: "#2B2220",
                    margin: 0,
                  }}
                >
                  {format(selectedDay, "MMMM d, yyyy")}
                </h3>
                <p
                  style={{
                    fontSize: "0.8125rem",
                    color: "#A3887A",
                    marginTop: 4,
                  }}
                >
                  {selectedDayEvents.length}{" "}
                  {selectedDayEvents.length === 1 ? "Ritual" : "Rituals"}{" "}
                  Scheduled
                </p>
              </div>

              {/* Mobile Events */}
              <div
                style={{
                  flex: 1,
                  overflowY: "auto",
                  padding: "16px 24px 100px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 12,
                }}
              >
                {selectedDayEvents.length === 0 ? (
                  <div
                    style={{
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                      height: 200,
                      color: "#C8BCAE",
                    }}
                  >
                    <span
                      className="material-icons-outlined"
                      style={{ fontSize: "3rem", opacity: 0.3 }}
                    >
                      self_improvement
                    </span>
                    <p
                      style={{
                        fontFamily: "'Playfair Display', serif",
                        marginTop: 12,
                        color: "#A3887A",
                      }}
                    >
                      No rituals scheduled
                    </p>
                  </div>
                ) : (
                  selectedDayEvents.map((event, index) => (
                    <motion.div
                      key={event.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: index * 0.08 }}
                    >
                      <Link
                        href={`/order-detail?id=${event.id}`}
                        style={{ textDecoration: "none" }}
                      >
                        <div
                          style={{
                            background: "#FFFFFF",
                            borderRadius: 14,
                            border: "1px solid #EDE5DA",
                            padding: "16px 18px",
                            position: "relative",
                            overflow: "hidden",
                          }}
                        >
                          <div
                            style={{
                              position: "absolute",
                              top: 0,
                              left: 0,
                              width: 4,
                              height: "100%",
                              background: "#C8590A",
                            }}
                          />
                          <h4
                            style={{
                              fontFamily: "'Playfair Display', serif",
                              fontSize: "1rem",
                              fontWeight: 700,
                              color: "#2B2220",
                              margin: 0,
                            }}
                          >
                            {event.name}
                          </h4>
                          <div
                            style={{
                              display: "flex",
                              alignItems: "center",
                              gap: 8,
                              marginTop: 8,
                              fontSize: "0.75rem",
                              fontWeight: 600,
                              color: "#C8590A",
                            }}
                          >
                            <span
                              className="material-icons-outlined"
                              style={{ fontSize: 15 }}
                            >
                              schedule
                            </span>
                            {event.time}
                          </div>
                          <div
                            style={{
                              width: "100%",
                              marginTop: 14,
                              padding: "10px 0",
                              borderRadius: 10,
                              background:
                                "linear-gradient(135deg, #C8590A 0%, #E07620 100%)",
                              color: "#FFFFFF",
                              fontFamily: "'DM Sans', sans-serif",
                              fontSize: "0.8125rem",
                              fontWeight: 700,
                              textAlign: "center" as const,
                              letterSpacing: "0.06em",
                            }}
                          >
                            Commence Ritual
                          </div>
                        </div>
                      </Link>
                    </motion.div>
                  ))
                )}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  )
}
