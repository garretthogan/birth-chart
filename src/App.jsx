import { useMemo, useState } from 'react'
import './App.css'
import { getPlanetaryPositions } from './ephemeris'
import { CITY_TIMEZONES } from './timezones'

const ZODIAC = [
  'Aries',
  'Taurus',
  'Gemini',
  'Cancer',
  'Leo',
  'Virgo',
  'Libra',
  'Scorpio',
  'Sagittarius',
  'Capricorn',
  'Aquarius',
  'Pisces',
]

const PLANETS = [
  'Sun',
  'Moon',
  'Mercury',
  'Venus',
  'Mars',
  'Jupiter',
  'Saturn',
  'Uranus',
  'Neptune',
  'Pluto',
]

const formatDegree = (deg) => {
  const normalized = ((deg % 360) + 360) % 360
  const signIndex = Math.floor(normalized / 30)
  const signDegree = Math.round((normalized % 30) * 10) / 10
  return { signIndex, signDegree }
}

const getTimeZoneOffsetMinutes = (timeZone, date) => {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
  const parts = formatter.formatToParts(date)
  const map = Object.fromEntries(
    parts
      .filter((part) => part.type !== 'literal')
      .map((part) => [part.type, part.value]),
  )
  const asUtc = Date.UTC(
    Number(map.year),
    Number(map.month) - 1,
    Number(map.day),
    Number(map.hour),
    Number(map.minute),
    Number(map.second),
  )
  return (asUtc - date.getTime()) / 60000
}

const getUtcMillisFromZonedTime = (dateString, timeString, timeZone) => {
  const [year, month, day] = dateString.split('-').map(Number)
  const [hour, minute] = timeString.split(':').map(Number)
  const assumedUtc = new Date(Date.UTC(year, month - 1, day, hour, minute))
  const offsetMinutes = getTimeZoneOffsetMinutes(timeZone, assumedUtc)
  return Date.UTC(year, month - 1, day, hour, minute) - offsetMinutes * 60000
}

const PLANET_THEMES = {
  Sun: {
    title: 'Core energy',
    focus: 'identity, confidence, purpose',
  },
  Moon: {
    title: 'Emotional needs',
    focus: 'security, habits, self-care',
  },
  Mercury: {
    title: 'Mind + voice',
    focus: 'thinking patterns, communication',
  },
  Venus: {
    title: 'Connection',
    focus: 'values, affection, beauty',
  },
  Mars: {
    title: 'Drive',
    focus: 'motivation, boundaries, action',
  },
}

const SIGN_TRAITS = {
  Aries: {
    strength: 'direct, bold, fast-moving',
    stretch: 'pausing before reacting',
    action: 'pick one brave move and do it within 24 hours',
  },
  Taurus: {
    strength: 'steady, grounded, loyal',
    stretch: 'loosening control when change is needed',
    action: 'make a small, enjoyable routine you can keep',
  },
  Gemini: {
    strength: 'curious, flexible, social',
    stretch: 'finishing what you start',
    action: 'choose one idea and commit to a short sprint',
  },
  Cancer: {
    strength: 'nurturing, intuitive, protective',
    stretch: 'saying what you need clearly',
    action: 'name your need out loud and ask for support',
  },
  Leo: {
    strength: 'creative, confident, warm',
    stretch: 'sharing the spotlight',
    action: 'lead with generosity on a project or relationship',
  },
  Virgo: {
    strength: 'analytical, helpful, precise',
    stretch: 'accepting “good enough”',
    action: 'ship one thing at 80% and refine later',
  },
  Libra: {
    strength: 'diplomatic, fair, balanced',
    stretch: 'making a clear decision',
    action: 'set one boundary and keep it',
  },
  Scorpio: {
    strength: 'deep, focused, resilient',
    stretch: 'letting others in sooner',
    action: 'share one honest feeling without over-explaining',
  },
  Sagittarius: {
    strength: 'optimistic, adventurous, open-minded',
    stretch: 'sticking with the mundane',
    action: 'turn a big goal into a weekly ritual',
  },
  Capricorn: {
    strength: 'disciplined, responsible, strategic',
    stretch: 'resting without guilt',
    action: 'block time for recovery like it is a meeting',
  },
  Aquarius: {
    strength: 'innovative, independent, humanitarian',
    stretch: 'staying emotionally present',
    action: 'ask one personal question and listen deeply',
  },
  Pisces: {
    strength: 'empathetic, imaginative, spiritual',
    stretch: 'grounding in boundaries',
    action: 'set a gentle limit to protect your energy',
  },
}

const getPlanetInsight = (planet, signIndex) => {
  const sign = ZODIAC[signIndex]
  const traits = SIGN_TRAITS[sign]
  const theme = PLANET_THEMES[planet]

  if (!traits || !theme) return null

  return {
    planet,
    sign,
    title: `${planet} in ${sign}: ${theme.title}`,
    focus: theme.focus,
    strength: traits.strength,
    stretch: traits.stretch,
    action: traits.action,
  }
}

function App() {
  const now = new Date()
  const [date, setDate] = useState(now.toISOString().slice(0, 10))
  const [time, setTime] = useState(now.toTimeString().slice(0, 5))
  const defaultTimeZone =
    Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
  const [selectedTimeZone, setSelectedTimeZone] = useState(defaultTimeZone)

  const chart = useMemo(() => {
    if (!date || !time) return null
    const utcMillis = getUtcMillisFromZonedTime(date, time, selectedTimeZone)
    if (Number.isNaN(utcMillis)) return null
    const positions = getPlanetaryPositions(new Date(utcMillis))
    const planets = positions.map((planet) => {
      const { signIndex, signDegree } = formatDegree(planet.degree)
      return {
        ...planet,
        signIndex,
        signDegree,
      }
    })
    return { planets }
  }, [date, time, selectedTimeZone])

  const sunSignLabel = useMemo(() => {
    if (!chart?.planets?.length) return '—'
    const sun = chart.planets.find((planet) => planet.name === 'Sun')
    if (!sun) return '—'
    return ZODIAC[sun.signIndex] ?? '—'
  }, [chart])

  const insights = useMemo(() => {
    if (!chart?.planets?.length) return []
    return ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars']
      .map((planetName) => {
        const planet = chart.planets.find(
          (entry) => entry.name === planetName,
        )
        if (!planet) return null
        return getPlanetInsight(planetName, planet.signIndex)
      })
      .filter(Boolean)
  }, [chart])

  const utcOffsetLabel = useMemo(() => {
    const sampleDate = new Date(
      getUtcMillisFromZonedTime(date, time, selectedTimeZone),
    )
    const offsetMinutes = getTimeZoneOffsetMinutes(
      selectedTimeZone,
      sampleDate,
    )
    const offsetHours = Math.round((offsetMinutes / 60) * 10) / 10
    const sign = offsetHours >= 0 ? '+' : ''
    return `UTC ${sign}${offsetHours}`
  }, [date, time, selectedTimeZone])

  return (
    <div className="app">
      <header className="app__header">
        <div>
          <p className="app__eyebrow">Oracle Signal</p>
          <h1>Delphi</h1>
          <p className="app__sub">
            Decode your celestial blueprint with mythic flair and modern
            clarity.
          </p>
        </div>
        <div className="app__badge">v0.3 / local ephemeris</div>
      </header>

      <section className="panel">
        <div className="panel__grid">
          <label className="field">
            <span>Birth date</span>
            <input
              type="date"
              value={date}
              onClick={(event) => event.target.showPicker?.()}
              onFocus={(event) => event.target.showPicker?.()}
              onChange={(event) => setDate(event.target.value)}
            />
          </label>
          <label className="field">
            <span>Birth time</span>
            <input
              type="time"
              value={time}
              onChange={(event) => setTime(event.target.value)}
            />
          </label>
          <label className="field field--wide">
            <span>Birthplace timezone</span>
            <select
              value={selectedTimeZone}
              onChange={(event) => setSelectedTimeZone(event.target.value)}
            >
              {CITY_TIMEZONES.map((entry) => (
                <option key={entry.timeZone} value={entry.timeZone}>
                  {entry.city}, {entry.country} · {entry.timeZone}
                </option>
              ))}
              {!CITY_TIMEZONES.find(
                (entry) => entry.timeZone === selectedTimeZone,
              ) && <option value={selectedTimeZone}>{selectedTimeZone}</option>}
            </select>
          </label>
          <div className="field field--readonly">
            <span>UTC offset</span>
            <strong>{utcOffsetLabel}</strong>
          </div>
          <div className="field field--readonly">
            <span>Sun sign</span>
            <strong>{sunSignLabel}</strong>
          </div>
        </div>
        <p className="panel__note">
          The local ephemeris module uses classic orbital-element formulas for
          quick, offline planetary positions.
        </p>
      </section>

      <section className="layout">
        <div className="panel">
          <div className="chart__title">Practical Insights</div>
          <p className="panel__lead">
            Personalized, practical takeaways based on your core placements.
          </p>
          <div className="insights">
            {insights.map((insight) => (
              <div key={insight.planet} className="insight">
                <div className="insight__title">{insight.title}</div>
                <div className="insight__meta">
                  Focus: {insight.focus}
                </div>
                <div className="insight__body">
                  <span>Strength:</span> {insight.strength}
                </div>
                <div className="insight__body">
                  <span>Stretch:</span> {insight.stretch}
                </div>
                <div className="insight__body">
                  <span>Try this:</span> {insight.action}
                </div>
              </div>
            ))}
          </div>
        </div>
        <div className="chart panel">
          <div className="chart__title">Chart Wheel</div>
          <div className="chart__wrap">
            <svg viewBox="0 0 400 400" className="chart__svg">
              <circle cx="200" cy="200" r="160" className="ring ring--outer" />
              <circle cx="200" cy="200" r="110" className="ring ring--inner" />
              {ZODIAC.map((sign, index) => {
                const angle = (index * 30 - 90) * (Math.PI / 180)
                const x = 200 + Math.cos(angle) * 175
                const y = 200 + Math.sin(angle) * 175
                const lineX = 200 + Math.cos(angle) * 160
                const lineY = 200 + Math.sin(angle) * 160
                return (
                  <g key={sign}>
                    <line
                      x1="200"
                      y1="200"
                      x2={lineX}
                      y2={lineY}
                      className="ray"
                    />
                    <text x={x} y={y} className="zodiac">
                      {sign.slice(0, 3).toUpperCase()}
                    </text>
                  </g>
                )
              })}
              {chart?.planets.map((planet) => {
                const angle = (planet.degree - 90) * (Math.PI / 180)
                const x = 200 + Math.cos(angle) * 130
                const y = 200 + Math.sin(angle) * 130
                return (
                  <g key={planet.name}>
                    <circle cx={x} cy={y} r="6" className="planet" />
                    <text x={x + 10} y={y + 4} className="planet__label">
                      {planet.name.slice(0, 2).toUpperCase()}
                    </text>
                  </g>
                )
              })}
            </svg>
          </div>
        </div>

        <div className="panel">
          <div className="chart__title">Planet Positions</div>
          <div className="table">
            {chart?.planets.map((planet) => (
              <div key={planet.name} className="table__row">
                <span>{planet.name}</span>
                <span className="table__value">
                  {ZODIAC[planet.signIndex]} {planet.signDegree}°
                </span>
              </div>
            ))}
          </div>
          <p className="panel__note">
            Positions are approximations based on simplified orbital elements.
          </p>
        </div>
      </section>
    </div>
  )
}

export default App
