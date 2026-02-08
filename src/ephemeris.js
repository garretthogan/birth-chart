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

const degToRad = (deg) => (deg * Math.PI) / 180
const radToDeg = (rad) => (rad * 180) / Math.PI
const normalizeDeg = (deg) => ((deg % 360) + 360) % 360

const toJulianDay = (date) => {
  const year = date.getUTCFullYear()
  const month = date.getUTCMonth() + 1
  const day =
    date.getUTCDate() +
    (date.getUTCHours() +
      (date.getUTCMinutes() + date.getUTCSeconds() / 60) / 60) /
      24

  let y = year
  let m = month
  if (m <= 2) {
    y -= 1
    m += 12
  }
  const a = Math.floor(y / 100)
  const b = 2 - a + Math.floor(a / 4)
  return (
    Math.floor(365.25 * (y + 4716)) +
    Math.floor(30.6001 * (m + 1)) +
    day +
    b -
    1524.5
  )
}

const solveKepler = (m, e) => {
  let e0 = m + e * Math.sin(m) * (1.0 + e * Math.cos(m))
  let delta = 1
  while (Math.abs(delta) > 1e-6) {
    delta = (e0 - e * Math.sin(e0) - m) / (1 - e * Math.cos(e0))
    e0 -= delta
  }
  return e0
}

const computeHeliocentric = (elements, d) => {
  const N = degToRad(elements.N0 + elements.N1 * d)
  const i = degToRad(elements.i0 + elements.i1 * d)
  const w = degToRad(elements.w0 + elements.w1 * d)
  const a = elements.a0 + elements.a1 * d
  const e = elements.e0 + elements.e1 * d
  const M = degToRad(normalizeDeg(elements.M0 + elements.M1 * d))

  const E = solveKepler(M, e)
  const xv = a * (Math.cos(E) - e)
  const yv = a * (Math.sqrt(1.0 - e * e) * Math.sin(E))
  const v = Math.atan2(yv, xv)
  const r = Math.sqrt(xv * xv + yv * yv)

  const vw = v + w
  const xh =
    r * (Math.cos(N) * Math.cos(vw) - Math.sin(N) * Math.sin(vw) * Math.cos(i))
  const yh =
    r * (Math.sin(N) * Math.cos(vw) + Math.cos(N) * Math.sin(vw) * Math.cos(i))
  const zh = r * (Math.sin(vw) * Math.sin(i))

  return { xh, yh, zh, r }
}

const computeSunLongitude = (d) => {
  const earth = computeHeliocentric(ELEMENTS.earth, d)
  const lon = normalizeDeg(radToDeg(Math.atan2(earth.yh, earth.xh)))
  return lon
}

const computePlanetLongitude = (planetKey, d) => {
  const earth = computeHeliocentric(ELEMENTS.earth, d)
  const planet = computeHeliocentric(ELEMENTS[planetKey], d)

  const earthX = -earth.xh
  const earthY = -earth.yh
  const xg = planet.xh - earthX
  const yg = planet.yh - earthY
  const lon = normalizeDeg(radToDeg(Math.atan2(yg, xg)))
  return lon
}

const computeMoonLongitude = (d, sunMeanAnomaly) => {
  const N = degToRad(125.1228 - 0.0529538083 * d)
  const i = degToRad(5.1454)
  const w = degToRad(318.0634 + 0.1643573223 * d)
  const a = 60.2666
  const e = 0.0549
  const M = degToRad(normalizeDeg(115.3654 + 13.0649929509 * d))

  const E = solveKepler(M, e)
  const xv = a * (Math.cos(E) - e)
  const yv = a * (Math.sqrt(1.0 - e * e) * Math.sin(E))
  const v = Math.atan2(yv, xv)
  const r = Math.sqrt(xv * xv + yv * yv)
  const vw = v + w

  const xh =
    r * (Math.cos(N) * Math.cos(vw) - Math.sin(N) * Math.sin(vw) * Math.cos(i))
  const yh =
    r * (Math.sin(N) * Math.cos(vw) + Math.cos(N) * Math.sin(vw) * Math.cos(i))

  let lon = normalizeDeg(radToDeg(Math.atan2(yh, xh)))

  const Ls = normalizeDeg(sunMeanAnomaly + 282.9404 + 4.70935e-5 * d)
  const Lm = normalizeDeg(radToDeg(N + w + M))
  const D = normalizeDeg(Lm - Ls)
  const Mm = normalizeDeg(radToDeg(M))
  const Ms = normalizeDeg(sunMeanAnomaly)
  const F = normalizeDeg(Lm - radToDeg(N))

  const pert =
    -1.274 * Math.sin(degToRad(Mm - 2 * D)) +
    0.658 * Math.sin(degToRad(2 * D)) -
    0.186 * Math.sin(degToRad(Ms)) -
    0.059 * Math.sin(degToRad(2 * Mm - 2 * D)) -
    0.057 * Math.sin(degToRad(Mm - 2 * D + Ms)) +
    0.053 * Math.sin(degToRad(Mm + 2 * D)) +
    0.046 * Math.sin(degToRad(2 * D - Ms)) +
    0.041 * Math.sin(degToRad(Mm - Ms)) -
    0.035 * Math.sin(degToRad(D)) -
    0.031 * Math.sin(degToRad(Mm + Ms)) -
    0.015 * Math.sin(degToRad(2 * F - 2 * D)) +
    0.011 * Math.sin(degToRad(Mm - 4 * D))

  lon = normalizeDeg(lon + pert)
  return lon
}

const ELEMENTS = {
  earth: {
    N0: 0.0,
    N1: 0.0,
    i0: 0.0,
    i1: 0.0,
    w0: 282.9404,
    w1: 4.70935e-5,
    a0: 1.0,
    a1: 0.0,
    e0: 0.016709,
    e1: -1.151e-9,
    M0: 356.047,
    M1: 0.9856002585,
  },
  mercury: {
    N0: 48.3313,
    N1: 3.24587e-5,
    i0: 7.0047,
    i1: 5e-8,
    w0: 29.1241,
    w1: 1.01444e-5,
    a0: 0.387098,
    a1: 0.0,
    e0: 0.205635,
    e1: 5.59e-10,
    M0: 168.6562,
    M1: 4.0923344368,
  },
  venus: {
    N0: 76.6799,
    N1: 2.4659e-5,
    i0: 3.3946,
    i1: 2.75e-8,
    w0: 54.891,
    w1: 1.38374e-5,
    a0: 0.72333,
    a1: 0.0,
    e0: 0.006773,
    e1: -1.302e-9,
    M0: 48.0052,
    M1: 1.6021302244,
  },
  mars: {
    N0: 49.5574,
    N1: 2.11081e-5,
    i0: 1.8497,
    i1: -1.78e-8,
    w0: 286.5016,
    w1: 2.92961e-5,
    a0: 1.523688,
    a1: 0.0,
    e0: 0.093405,
    e1: 2.516e-9,
    M0: 18.6021,
    M1: 0.5240207766,
  },
  jupiter: {
    N0: 100.4542,
    N1: 2.76854e-5,
    i0: 1.303,
    i1: -1.557e-7,
    w0: 273.8777,
    w1: 1.64505e-5,
    a0: 5.20256,
    a1: 0.0,
    e0: 0.048498,
    e1: 4.469e-9,
    M0: 19.895,
    M1: 0.0830853001,
  },
  saturn: {
    N0: 113.6634,
    N1: 2.3898e-5,
    i0: 2.4886,
    i1: -1.081e-7,
    w0: 339.3939,
    w1: 2.97661e-5,
    a0: 9.55475,
    a1: 0.0,
    e0: 0.055546,
    e1: -9.499e-9,
    M0: 316.967,
    M1: 0.0334442282,
  },
  uranus: {
    N0: 74.0005,
    N1: 1.3978e-5,
    i0: 0.7733,
    i1: 1.9e-8,
    w0: 96.6612,
    w1: 3.0565e-5,
    a0: 19.18171,
    a1: -1.55e-8,
    e0: 0.047318,
    e1: 7.45e-9,
    M0: 142.5905,
    M1: 0.011725806,
  },
  neptune: {
    N0: 131.7806,
    N1: 3.0173e-5,
    i0: 1.77,
    i1: -2.55e-7,
    w0: 272.8461,
    w1: -6.027e-6,
    a0: 30.05826,
    a1: 3.313e-8,
    e0: 0.008606,
    e1: 2.15e-9,
    M0: 260.2471,
    M1: 0.005995147,
  },
  pluto: {
    N0: 110.30347,
    N1: -3.61e-6,
    i0: 17.14175,
    i1: 0.0,
    w0: 113.76329,
    w1: 0.0,
    a0: 39.48168677,
    a1: 0.0,
    e0: 0.24880766,
    e1: 0.0,
    M0: 14.53,
    M1: 0.0039757,
  },
}

export const getPlanetaryPositions = (date) => {
  const jd = toJulianDay(date)
  const d = jd - 2451543.5
  const sunMeanAnomaly = normalizeDeg(
    ELEMENTS.earth.M0 + ELEMENTS.earth.M1 * d,
  )

  const positions = [
    {
      name: 'Sun',
      degree: computeSunLongitude(d),
    },
    {
      name: 'Moon',
      degree: computeMoonLongitude(d, sunMeanAnomaly),
    },
    {
      name: 'Mercury',
      degree: computePlanetLongitude('mercury', d),
    },
    {
      name: 'Venus',
      degree: computePlanetLongitude('venus', d),
    },
    {
      name: 'Mars',
      degree: computePlanetLongitude('mars', d),
    },
    {
      name: 'Jupiter',
      degree: computePlanetLongitude('jupiter', d),
    },
    {
      name: 'Saturn',
      degree: computePlanetLongitude('saturn', d),
    },
    {
      name: 'Uranus',
      degree: computePlanetLongitude('uranus', d),
    },
    {
      name: 'Neptune',
      degree: computePlanetLongitude('neptune', d),
    },
    {
      name: 'Pluto',
      degree: computePlanetLongitude('pluto', d),
    },
  ]

  return PLANETS.map((planet) =>
    positions.find((entry) => entry.name === planet),
  ).filter(Boolean)
}
