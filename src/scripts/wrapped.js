// Player for the sealed 2026 wrapped. All personal content is encrypted in
// public/sealed/ (see scripts/seal.mjs); nothing readable belongs in this file.
import gsap from "gsap"

const SEALED = "/sealed/chidinma-wrapped-2026.json"
const STORE = "cw26"
const NAME = { F: "Favour", A: "Chidinma" }
const COLOR = { F: "#ff8466", A: "#c9a4ff" }
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches
const $ = (selector, root = document) => root.querySelector(selector)
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)]
const rand = (min, max) => min + Math.random() * (max - min)
const num = (n) => n.toLocaleString("en-GB")

const store = {
  read() {
    try {
      return JSON.parse(localStorage.getItem(STORE)) || {}
    } catch {
      return {}
    }
  },
  write(patch) {
    try {
      localStorage.setItem(STORE, JSON.stringify({ ...store.read(), ...patch }))
    } catch {}
  },
  clear() {
    try {
      localStorage.removeItem(STORE)
    } catch {}
  },
}

function el(tag, props = {}, ...kids) {
  const node = document.createElement(tag)
  for (const [key, value] of Object.entries(props)) {
    if (key === "class") node.className = value
    else if (key === "style") node.style.cssText = value
    else if (key.startsWith("on")) node.addEventListener(key.slice(2), value)
    else if (value !== undefined) node.setAttribute(key, value)
  }
  node.append(...kids.flat().filter((kid) => kid !== undefined && kid !== null && kid !== ""))
  return node
}
function svg(markup) {
  const holder = document.createElement("div")
  holder.innerHTML = markup
  return holder.firstElementChild
}

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"]
const dayName = (iso) => `${+iso.slice(8, 10)} ${MONTHS[+iso.slice(5, 7) - 1]} ${iso.slice(0, 4)}`
const stamp = (m) => `${NAME[m.s]}, ${dayName(m.t)}, ${m.t.slice(11, 16)}`

/* ---------- Sky ---------- */
const sky = (() => {
  const canvas = $("#stars")
  const ctx = canvas.getContext("2d")
  const stars = Array.from({ length: 150 }, () => ({ x: Math.random(), y: Math.random() ** 1.3 * 0.86, r: rand(0.5, 1.7), p: rand(0, 6.3), v: rand(0.5, 1.7) }))
  let sparks = []
  let shooting = null
  let width = 0
  let height = 0
  const state = { stars: 1 }
  function size() {
    const ratio = Math.min(devicePixelRatio || 1, 2)
    width = innerWidth
    height = innerHeight
    canvas.width = width * ratio
    canvas.height = height * ratio
    ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
    if (calm) draw(0)
  }
  function draw(time) {
    ctx.clearRect(0, 0, width, height)
    ctx.fillStyle = "#fff0e2"
    for (const s of stars) {
      ctx.globalAlpha = state.stars * (0.35 + 0.5 * Math.abs(Math.sin(s.p + (time / 1000) * s.v)))
      ctx.beginPath()
      ctx.arc(s.x * width, s.y * height, s.r, 0, 6.3)
      ctx.fill()
    }
    if (shooting) {
      shooting.t += 0.022
      const x = shooting.x + shooting.t * 420
      const y = shooting.y + shooting.t * 150
      const tail = ctx.createLinearGradient(x - 130, y - 46, x, y)
      tail.addColorStop(0, "#fff0e200")
      tail.addColorStop(1, "#fff0e2")
      ctx.globalAlpha = state.stars * Math.sin(Math.min(shooting.t, 1) * Math.PI)
      ctx.strokeStyle = tail
      ctx.lineWidth = 2
      ctx.beginPath()
      ctx.moveTo(x - 130, y - 46)
      ctx.lineTo(x, y)
      ctx.stroke()
      if (shooting.t >= 1) shooting = null
    }
    sparks = sparks.filter((s) => s.life > 0)
    for (const s of sparks) {
      s.x += s.vx
      s.y += s.vy
      s.vx *= 0.975
      s.vy = s.vy * 0.975 + 0.045
      s.life -= 0.012
      ctx.globalAlpha = Math.max(0, s.life)
      ctx.fillStyle = s.c
      ctx.beginPath()
      ctx.arc(s.x, s.y, 2.4, 0, 6.3)
      ctx.fill()
    }
    ctx.globalAlpha = 1
  }
  addEventListener("resize", size)
  size()
  if (!calm) gsap.ticker.add((t) => draw(t * 1000))

  const night = { "--top": "#12061f", "--mid": "#2a0f45", "--low": "#4a1a66" }
  const predawn = { "--top": "#1e0b38", "--mid": "#4a1a5e", "--low": "#7a2a5e" }
  const dawn = { "--top": "#ffc3a0", "--mid": "#ffb08a", "--low": "#ffd9a0" }
  const mix = (a, b, t) => Object.fromEntries(Object.keys(a).map((k) => [k, gsap.utils.interpolate(a[k], b[k], t)]))
  return {
    shoot() {
      if (!calm) shooting = { x: rand(0, width * 0.6), y: rand(20, height * 0.3), t: 0 }
    },
    burst(x, y, colors = ["#ff8466", "#c9a4ff", "#ffd9a0"], count = 70) {
      if (calm) return
      for (let i = 0; i < count; i++) {
        const angle = Math.random() * 6.3
        const speed = rand(1, 7)
        sparks.push({ x, y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed, life: rand(0.6, 1), c: colors[i % colors.length] })
      }
    },
    // The cities drift towards each other as the year goes on, and meet at sunrise.
    set(progress, sunrise) {
      const duration = calm ? 0 : sunrise ? 3.4 : 1.2
      gsap.to(document.documentElement, { ...(sunrise ? dawn : mix(night, predawn, progress)), duration, overwrite: "auto" })
      gsap.to(state, { stars: sunrise ? 0 : 1, duration, onUpdate: calm ? () => draw(0) : undefined, onComplete: calm ? () => draw(0) : undefined })
      gsap.to(".sun", { yPercent: 0, y: sunrise ? "-6%" : "130%", duration, ease: "power2.out", overwrite: true })
      const reach = Math.max(0, innerWidth / 2 - $(".lagos").getBoundingClientRect().width * 0.72 + (innerWidth <= 520 ? 40 : 0))
      const x = reach * (sunrise ? 1 : progress * 0.55)
      gsap.to(".lagos", { x, duration, ease: "power2.inOut", overwrite: true })
      gsap.to(".philly", { x: -x, duration, ease: "power2.inOut", overwrite: true })
    },
  }
})()

/* ---------- Music: a slow synthesised pad, off until asked for ---------- */
const music = (() => {
  let ctx
  let gain
  let timer
  let step = 0
  const chords = [
    [220, 277.18, 329.63, 415.3],
    [185, 220, 277.18, 329.63],
    [146.83, 220, 277.18, 369.99],
    [164.81, 207.65, 246.94, 369.99],
  ]
  function note(freq, at, length, level, type) {
    const osc = ctx.createOscillator()
    const amp = ctx.createGain()
    osc.type = type
    osc.frequency.value = freq
    amp.gain.setValueAtTime(0, at)
    amp.gain.linearRampToValueAtTime(level, at + (type === "sine" ? 1.6 : 0.02))
    amp.gain.exponentialRampToValueAtTime(0.0001, at + length)
    osc.connect(amp).connect(gain)
    osc.start(at)
    osc.stop(at + length)
  }
  function bar() {
    const now = ctx.currentTime + 0.05
    const chord = chords[step++ % chords.length]
    chord.forEach((f) => note(f, now, 6.4, 0.05, "sine"))
    note(chord[0] / 2, now, 6, 0.07, "sine")
    ;[0, 2, 1, 3, 2, 3].forEach((k, i) => note(chord[k] * 2, now + i * 0.8, 2.2, 0.035, "triangle"))
  }
  return {
    toggle() {
      if (timer) {
        clearInterval(timer)
        timer = null
        gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 0.6)
        return false
      }
      ctx = ctx || new (window.AudioContext || window.webkitAudioContext)()
      ctx.resume()
      gain = ctx.createGain()
      gain.gain.value = 0.8
      gain.connect(ctx.destination)
      bar()
      timer = setInterval(bar, 4800)
      return true
    },
  }
})()

/* ---------- Pieces ---------- */
let MSG = {}
let slides = []
let answers = {}
let index = -1
let current = null
let timeline = null
let cleanup = []

function heading(text) {
  const h1 = el("h1", { "aria-label": text, tabindex: "-1" })
  text.split(" ").forEach((word, i, all) => {
    h1.append(el("span", { class: "w", "aria-hidden": "true" }, [...word].map((c) => el("span", { class: "ch" }, c))))
    if (i < all.length - 1) h1.append(" ")
  })
  return h1
}
const body = (text) => (text ? el("p", { class: "body" }, text) : null)
const copy = (s, ...more) => el("div", { class: "copy" }, heading(s.title), body(s.body), ...more)
const riseIn = (tl, root, at = 0.1) =>
  tl
    .from($$("h1 .ch", root), { yPercent: 90, rotation: () => rand(-14, 14), opacity: 0, duration: 0.7, stagger: 0.018, ease: "back.out(1.7)" }, at)
    .from($$(".copy .body, .sub, :scope > .body", root), { opacity: 0, y: 18, duration: 0.6, stagger: 0.12 }, at + 0.45)
const countUp = (tl, node, to, at, duration = 1.6, suffix = "") => {
  const box = { v: 0 }
  tl.to(box, { v: to, duration, ease: "power2.out", onUpdate: () => (node.textContent = num(Math.round(box.v)) + suffix) }, at)
}
const bubble = (m) => el("p", { class: `bub ${m.s}` }, m.b)

const build = {
  hero(s) {
    const root = el("section", { class: "slide hero" }, heading(s.title), s.sub ? el("p", { class: "sub" }, s.sub) : null, body(s.body))
    return [root, (tl) => riseIn(tl, root, 0.3)]
  },

  chat(s) {
    const list = el("div", { class: "bubbles show" })
    // Bubble side and colour carry who is speaking, so each name shows once per day.
    let day = ""
    let named = new Set()
    s.thread.forEach((m) => {
      if (m.t.slice(0, 10) !== day) {
        day = m.t.slice(0, 10)
        named = new Set()
        list.append(el("span", { class: "when" }, dayName(m.t)))
      }
      if (!named.has(m.s)) list.append(el("span", { class: `who ${m.s}` }, NAME[m.s]))
      named.add(m.s)
      list.append(bubble(m))
    })
    const root = el("section", { class: "slide split" }, copy(s), list)
    return [
      root,
      (tl) => {
        riseIn(tl, root)
        ;[...list.children].forEach((node, i) => {
          const mine = node.classList.contains("F")
          tl.from(node, { opacity: 0, x: mine ? 70 : -70, scale: 0.7, transformOrigin: mine ? "100% 100%" : "0% 100%", duration: 0.5, ease: "back.out(1.5)" }, 0.9 + i * 0.27)
          // Follow the conversation down when it is taller than the screen.
          if (!calm) tl.call(() => {
            const over = node.offsetTop + node.offsetHeight + 40 - root.clientHeight - root.scrollTop
            if (over > 0) root.scrollBy({ top: over, behavior: "smooth" })
          }, null, 0.9 + i * 0.27)
        })
      },
    ]
  },

  quiz(s) {
    const after = el("p", { class: "after", "aria-live": "polite" })
    const buttons = s.options.map((text, i) => el("button", { type: "button", onclick: () => pick(i) }, text))
    const root = el("section", { class: "slide quiz" }, heading(s.q), el("div", { class: "opts" }, buttons), after)
    function show(i, animate) {
      const right = i === s.answer
      buttons.forEach((b, k) => {
        b.disabled = true
        if (k === s.answer) b.classList.add("right")
        else if (k === i) b.classList.add("wrong")
      })
      after.replaceChildren(el("strong", {}, right ? "Correct." : "Not this time."), s.after)
      if (!animate || calm) return
      const box = buttons[s.answer].getBoundingClientRect()
      gsap.fromTo(buttons[s.answer], { scale: 0.92 }, { scale: 1, duration: 0.7, ease: "elastic.out(1,.4)" })
      gsap.from(after, { opacity: 0, y: 14, duration: 0.5 })
      if (right) sky.burst(box.x + box.width / 2, box.y + box.height / 2)
      else gsap.fromTo(buttons[i], { x: -9 }, { x: 0, duration: 0.6, ease: "elastic.out(1.4,.2)" })
    }
    function pick(i) {
      timeline?.progress(1)
      answers[s.id] = i === s.answer
      answers[`${s.id}:pick`] = i
      store.write({ answers })
      show(i, true)
      refreshBar()
    }
    if (s.id in answers) show(answers[`${s.id}:pick`], false)
    return [
      root,
      (tl) => {
        tl.from($$("h1 .w", root), { opacity: 0, y: 26, duration: 0.5, stagger: 0.035 }, 0.1)
        tl.from(buttons, { opacity: 0, y: 160, rotation: () => rand(-16, 16), duration: 0.7, stagger: 0.1, ease: "back.out(1.3)" }, 0.6)
      },
    ]
  },

  rain(s) {
    const canvas = el("canvas", { class: "rain", "aria-hidden": "true" })
    const total = el("div", { class: "num" }, num(s.n))
    const f = el("span", { class: "f", style: `width:${(100 * s.F) / s.n}%` }, `Favour ${num(s.F)}`)
    const a = el("span", { class: "a" }, `Chidinma ${num(s.A)}`)
    const root = el("section", { class: "slide" }, canvas, el("h1", { class: "sr", tabindex: "-1" }, `${num(s.n)} messages`), total, el("p", { class: "sub" }, "messages in one year"), el("div", { class: "half" }, f, a), body(s.body))
    return [
      root,
      (tl) => {
        countUp(tl, total, s.n, 0.1, 2.6)
        tl.from(f, { width: "0%", duration: 1.6, ease: "power3.inOut" }, 1.2)
        tl.from($$(".sub, .body", root), { opacity: 0, y: 20, duration: 0.6, stagger: 0.5 }, 1)
        if (calm) return
        const ratio = Math.min(devicePixelRatio || 1, 2)
        const w = root.clientWidth
        const h = root.clientHeight
        canvas.width = w * ratio
        canvas.height = h * ratio
        const ctx = canvas.getContext("2d")
        ctx.scale(ratio, ratio)
        const drops = Array.from({ length: 170 }, (_, i) => ({ x: rand(0, w), y: rand(-h * 1.3, -30), v: rand(4, 9), w: rand(18, 54), c: i % 2 ? COLOR.F : COLOR.A }))
        const tick = () => {
          ctx.clearRect(0, 0, w, h)
          for (const d of drops) {
            d.y += d.v
            ctx.globalAlpha = 0.5 * Math.max(0, 1 - Math.max(0, d.y) / h)
            ctx.fillStyle = d.c
            ctx.beginPath()
            ctx.roundRect ? ctx.roundRect(d.x, d.y, d.w, 15, 7.5) : ctx.rect(d.x, d.y, d.w, 15)
            ctx.fill()
          }
          if (drops.every((d) => d.y > h)) gsap.ticker.remove(tick)
        }
        gsap.ticker.add(tick)
        cleanup.push(() => gsap.ticker.remove(tick))
      },
    ]
  },

  year(s) {
    const max = Math.max(...s.days)
    const start = new Date(`${s.start}T12:00:00Z`)
    const grid = el("div", { class: "days show", role: "img", "aria-label": s.title })
    s.days.forEach((count, i) => {
      const t = Math.sqrt(count / max)
      const color = gsap.utils.interpolate(["#8a5bd0", "#ff8466", "#ffe0b0"], t)
      const date = dayName(new Date(+start + i * 864e5).toISOString())
      grid.append(el("i", { class: count === 0 ? "none" : count === max ? "top" : "", style: `--z:${count ? 28 + 72 * t : 40}%;--c:${color}`, title: `${date}: ${count} messages` }))
    })
    const root = el("section", { class: "slide split" }, copy(s, el("p", { class: "sub" }, "Bigger and brighter means more messages. Hollow means silence.")), grid)
    return [
      root,
      (tl) => {
        riseIn(tl, root)
        tl.from([...grid.children], { opacity: 0, scale: 0, x: () => rand(-220, 220), y: () => rand(-260, 260), duration: 1.1, stagger: 0.006, ease: "power3.out" }, 0.5)
        const top = $(".top", grid)
        tl.to(top, { scale: 1.9, duration: 0.5, yoyo: true, repeat: 3, ease: "sine.inOut" }, ">-.2")
      },
    ]
  },

  clocks(s) {
    const max = Math.max(...s.F, ...s.A)
    const dial = (hours, color) => {
      const spokes = hours
        .map((v, h) => {
          const len = 30 + (62 * v) / max
          return `<line x1="0" y1="-30" x2="0" y2="${-len}" data-to="${-len}" transform="rotate(${h * 15})" stroke="${color}" stroke-width="8" stroke-linecap="round"/>`
        })
        .join("")
      const labels = [["12am", 0, -103], ["6am", 111, 5], ["12pm", 0, 113], ["6pm", -111, 5]]
        .map(([t, x, y]) => `<text x="${x}" y="${y}" text-anchor="middle" fill="currentColor" font-size="13" font-weight="600">${t}</text>`)
        .join("")
      return svg(`<svg viewBox="-128 -122 256 244" aria-hidden="true">${spokes}${labels}<g class="hand"><line y2="-24" stroke="currentColor" stroke-width="3" stroke-linecap="round"/><circle r="4" fill="currentColor"/></g></svg>`)
    }
    const f = dial(s.F, COLOR.F)
    const a = dial(s.A, COLOR.A)
    const lateF = el("b", {}, num(s.lateF))
    const lateA = el("b", {}, num(s.lateA))
    const dials = el("div", { class: "dials show" }, el("div", {}, f, el("p", {}, "Favour, Lagos time"), lateF, "messages after midnight, before 6am"), el("div", {}, a, el("p", {}, "Chidinma, Philly time"), lateA, "messages after midnight, before 6am"))
    const root = el("section", { class: "slide split" }, copy(s), dials)
    return [
      root,
      (tl) => {
        riseIn(tl, root)
        for (const dialNode of [f, a]) {
          tl.from($$("[data-to]", dialNode), { attr: { y2: -30 }, opacity: 0, duration: 0.6, stagger: 0.055, ease: "back.out(2)" }, 0.6)
          tl.fromTo($(".hand", dialNode), { rotation: 0, svgOrigin: "0 0" }, { rotation: 360, duration: 1.7, ease: "power1.inOut" }, 0.6)
        }
        countUp(tl, lateF, s.lateF, 1.4)
        countUp(tl, lateA, s.lateA, 1.4)
      },
    ]
  },

  homie(s) {
    const clock = el("div", { class: "num", style: "font-size:clamp(64px,13vw,150px);text-align:center" }, "06:00")
    const first = bubble(s.a)
    const second = bubble(s.b)
    const time = (m) => el("span", { class: "who F" }, `Favour, ${m.t.slice(11, 16)}`)
    const t1 = time(s.a)
    const t2 = time(s.b)
    const root = el("section", { class: "slide split" }, copy(s), el("div", { class: "show" }, clock, el("div", { class: "bubbles" }, t1, first, t2, second)))
    return [
      root,
      (tl) => {
        const box = { m: 103 }
        const paint = () => {
          const m = Math.round(box.m)
          clock.textContent = `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`
        }
        paint()
        riseIn(tl, root)
        tl.from([t1, first], { opacity: 0, x: 70, duration: 0.5, ease: "back.out(1.4)" }, 0.9)
        tl.to(box, { m: 360, duration: 3, ease: "power2.inOut", onUpdate: paint }, 1.9)
        tl.call(() => [0.22, 0.5, 0.78].forEach((x, i) => gsap.delayedCall(i * 0.28, () => sky.burst(innerWidth * x, innerHeight * rand(0.15, 0.35)))), null, 4.9)
        tl.from([t2, second], { opacity: 0, scale: 0.5, y: 50, transformOrigin: "100% 100%", duration: 1, ease: "elastic.out(1,.65)" }, 5)
      },
    ]
  },

  tug(s) {
    const rows = s.rows.map(([label, f, a, unit = ""]) => {
      const left = el("b", {}, num(f) + unit)
      const right = el("b", {}, num(a) + unit)
      const fill = el("i", { style: `width:${(100 * f) / (f + a)}%` })
      return { f, a, unit, left, right, fill, node: el("div", { class: "row" }, left, el("div", { class: "rope" }, fill, el("span", {}, label)), right) }
    })
    const key = el("div", { class: "key" }, el("span", { class: "f" }, "Favour"), el("span", { class: "a" }, "Chidinma"))
    const root = el("section", { class: "slide split" }, copy(s), el("div", { class: "tug show" }, key, rows.map((r) => r.node)))
    return [
      root,
      (tl) => {
        riseIn(tl, root)
        rows.forEach((r, i) => {
          const at = 0.7 + i * 0.16
          tl.from(r.node, { opacity: 0, y: 20, duration: 0.3 }, at)
          tl.fromTo(r.fill, { width: "50%" }, { width: `${(100 * r.f) / (r.f + r.a)}%`, duration: 1.7, ease: "elastic.out(1,.42)" }, at + 0.2)
          countUp(tl, r.left, r.f, at + 0.2, 0.9, r.unit)
          countUp(tl, r.right, r.a, at + 0.2, 0.9, r.unit)
        })
      },
    ]
  },

  stretch(s) {
    const base = s.word.replace(/(.)\1+$/, "$1")
    const word = el("button", { type: "button", class: "pull", "aria-label": `${s.word}. Hold to stretch` }, s.word)
    const f = el("b", { class: "f" }, num(s.F))
    const a = el("b", { class: "a" }, num(s.A))
    const root = el("section", { class: "slide" }, copy(s), word, el("div", { class: "duo" }, el("div", {}, f, "Favour"), el("div", {}, a, "Chidinma")))
    let extra = { n: s.word.length - base.length }
    const paint = () => {
      const n = Math.max(0, Math.round(extra.n)) // elastic easing overshoots below zero
      word.textContent = base + base.at(-1).repeat(n)
      // Past its resting length the word spills onto new lines instead of shrinking.
      word.classList.toggle("spill", n > s.word.length - base.length)
      if (word.classList.contains("spill")) return
      word.style.fontSize = ""
      const over = word.scrollWidth / word.clientWidth
      if (over > 1) word.style.fontSize = `${parseFloat(getComputedStyle(word).fontSize) / over}px`
    }
    const pull = () => gsap.to(extra, { n: 42, duration: 2.4, ease: "power1.in", onUpdate: paint, overwrite: true })
    const letGo = () => {
      if (extra.n > 30) sky.burst(innerWidth / 2, innerHeight * 0.45)
      gsap.to(extra, { n: 3, duration: 1.1, ease: "elastic.out(1,.35)", onUpdate: paint, overwrite: true })
    }
    word.addEventListener("pointerdown", pull)
    for (const type of ["pointerup", "pointercancel", "pointerleave"]) word.addEventListener(type, (e) => (e.type !== "pointerleave" || e.buttons) && letGo())
    word.addEventListener("keydown", (e) => (e.key === " " || e.key === "Enter") && !e.repeat && pull())
    word.addEventListener("keyup", (e) => (e.key === " " || e.key === "Enter") && letGo())
    word.addEventListener("contextmenu", (e) => e.preventDefault())
    requestAnimationFrame(paint)
    cleanup.push(() => gsap.killTweensOf(extra))
    return [
      root,
      (tl) => {
        riseIn(tl, root)
        tl.fromTo(extra, { n: 0 }, { n: s.word.length - base.length, duration: 1.4, ease: "elastic.out(1,.5)", onUpdate: paint }, 0.8)
        countUp(tl, f, s.F, 1.3)
        countUp(tl, a, s.A, 1.3)
      },
    ]
  },

  names(s) {
    const max = Math.max(...s.names.map((n) => n[1]))
    const words = s.names.map(([name, count], i) => el("span", { style: `font-size:clamp(${20 + (26 * count) / max}px,${2.4 + (6.4 * count) / max}vw,${26 + (70 * count) / max}px);color:${["#ff8466", "#ffd9a0", "#c9a4ff", "#fff0e2"][i % 4]}` }, name, el("small", {}, String(count))))
    const pin = el("div", { class: `pin ${s.quote.s}` }, s.quote.b)
    const root = el("section", { class: "slide split" }, copy(s, pin), el("div", { class: "cloudy show" }, words))
    return [
      root,
      (tl) => {
        riseIn(tl, root)
        tl.from(pin, { opacity: 0, scale: 0.4, transformOrigin: "0% 100%", duration: 0.8, ease: "elastic.out(1,.6)" }, 1.1)
        words.forEach((w, i) => {
          const angle = (i / words.length) * 6.3
          tl.from(w, { x: Math.cos(angle) * 500, y: Math.sin(angle) * 400, rotation: rand(-90, 90), opacity: 0, duration: 1.2, ease: "power3.out" }, 0.6 + i * 0.1)
        })
      },
    ]
  },

  wins(s) {
    const list = el("ol", { class: "wins show" }, s.items.map(([date, title, line]) => el("li", {}, el("span", { class: "sub", style: "font-size:16px" }, date), el("b", {}, title), line)))
    const root = el("section", { class: "slide split" }, copy(s), list)
    return [
      root,
      (tl) => {
        tl.from($$("h1 .ch", root), { yPercent: 90, opacity: 0, duration: 0.7, stagger: 0.018, ease: "back.out(1.7)" }, 0.1)
        tl.fromTo(list, { "--g": 0 }, { "--g": 1, duration: 2.6, ease: "none" }, 0.6)
        ;[...list.children].forEach((li, i) => {
          tl.from(li, { opacity: 0, x: 60, duration: 0.6, ease: "power3.out" }, 0.7 + i * 0.5)
          tl.call(() => {
            const r = li.getBoundingClientRect()
            sky.burst(r.x + 10, r.y + 14, undefined, 22)
          }, null, 0.8 + i * 0.5)
        })
      },
    ]
  },

  letter(s) {
    const quote = el("q", {}, s.q.b)
    const fog = el("div", { class: "fog" })
    const cloud = `<svg viewBox="0 0 200 110" aria-hidden="true"><path d="M40 104C10 104 0 84 8 68c6-13 20-17 30-15C40 28 60 10 86 10c22 0 38 12 46 30 26-6 52 8 54 34 2 20-12 30-32 30z"/></svg>`
    const spots = [[-4, 4, 46], [30, -2, 44], [62, 4, 42], [0, 42, 44], [32, 36, 44], [60, 44, 44]]
    let left = spots.length
    spots.forEach(([x, y, w], i) => {
      const b = el("button", { type: "button", "aria-label": `Clear cloud ${i + 1}`, style: `left:${x}%;top:${y}%;width:${w}%` })
      b.append(svg(cloud))
      const blow = () => {
        if (b.disabled) return
        b.disabled = true
        b.style.pointerEvents = "none"
        left--
        gsap.to(b, { x: x < 30 ? -innerWidth * 0.8 : innerWidth * 0.8, y: rand(-80, 40), opacity: 0, duration: calm ? 0 : 1.5, ease: "power2.in", overwrite: true, onComplete: () => b.remove() })
        if (left === 0) gsap.delayedCall(calm ? 0 : 1, () => sky.burst(innerWidth / 2, innerHeight * 0.45, ["#ffd9a0", "#ff8466"], 90))
      }
      b.addEventListener("click", blow)
      fog.append(b)
    })
    const root = el("section", { class: "slide letter" }, heading(s.title), body(s.body), el("div", { class: "sheetq" }, quote, fog))
    return [
      root,
      (tl) => {
        riseIn(tl, root)
        $$("button", fog).forEach((b, i) => {
          tl.from(b, { opacity: 0, x: i % 2 ? 200 : -200, duration: 1.1 }, 0)
          if (!calm) gsap.to(b.firstChild, { x: rand(8, 18), y: rand(-6, 6), duration: rand(2.6, 4), yoyo: true, repeat: -1, ease: "sine.inOut" })
        })
      },
    ]
  },

  sky(s) {
    const field = el("div", { class: "space" })
    const saying = el("p", { class: "saying body", "aria-live": "polite" }, "Tap a star to read it.")
    const star = (c) => svg(`<svg viewBox="-12 -12 24 24" aria-hidden="true"><path fill="${c}" d="M0-10 2.6-2.8 10 0 2.6 2.8 0 10-2.6 2.8-10 0-2.6-2.8z"/></svg>`)
    const outer = 50
    // Points spaced evenly along a heart, starting half a step off the notch.
    const curve = Array.from({ length: 721 }, (_, i) => {
      const t = (i / 720) * 2 * Math.PI
      return [(16 * Math.sin(t) ** 3) / 17, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17]
    })
    const run = [0]
    for (let i = 1; i < curve.length; i++) run.push(run[i - 1] + Math.hypot(curve[i][0] - curve[i - 1][0], curve[i][1] - curve[i - 1][1]))
    const along = (part) => curve[run.findIndex((d) => d >= part * run.at(-1))]
    s.stars.forEach((m, i) => {
      const ring = i < outer ? 1 : 0.58
      const [hx, hy] = along(i < outer ? (i + 0.5) / outer : (i - outer + 0.5) / (s.stars.length - outer))
      const b = el("button", { type: "button", "aria-label": stamp(m), style: `left:calc(50% + ${(hx * ring).toFixed(3)} * min(46vw, 23vh, 230px));top:calc(47% + ${(hy * ring).toFixed(3)} * min(46vw, 23vh, 230px))` })
      b.append(star(COLOR[m.s]))
      b.firstChild.style.transform = `scale(${0.42 + 0.14 * ((i * 7) % 4) / 3})`
      b.addEventListener("click", () => {
        const full = MSG[m.n].b
        const at = Math.max(0, full.search(/l+o+v+e+ (y|u)/i))
        const text = full.length > 150 ? `… ${full.slice(Math.max(0, at - 30), at + 90)}${at + 90 < full.length ? " …" : ""}` : full
        saying.replaceChildren(el("strong", {}, `“${text.trim()}” `), `${stamp(m)}, line ${num(m.n)}`)
        if (!calm) gsap.fromTo(b, { scale: 2.4 }, { scale: 1, duration: 0.9, ease: "elastic.out(1,.4)" })
      })
      field.append(b)
    })
    // Stars sit closer than a fingertip, so a tap picks whichever is nearest.
    field.addEventListener("click", (e) => {
      if (e.target !== field) return
      const near = [...field.children]
        .map((b) => {
          const r = b.getBoundingClientRect()
          return [Math.hypot(r.x + r.width / 2 - e.clientX, r.y + r.height / 2 - e.clientY), b]
        })
        .sort((a, b) => a[0] - b[0])[0]
      if (near[0] < 40) near[1].click()
    })
    const root = el("section", { class: "slide hero", style: "gap:10px" }, heading(s.title), body(s.body), field, saying)
    $("h1", root).style.fontSize = "clamp(38px,6vw,68px)"
    return [
      root,
      (tl) => {
        riseIn(tl, root)
        tl.from([...field.children], { x: () => rand(-innerWidth / 2, innerWidth / 2), y: () => rand(-innerHeight / 2, innerHeight / 3), opacity: 0, duration: 1.8, stagger: 0.022, ease: "power3.inOut" }, 0.4)
        tl.to(field, { scale: 1.06, duration: 0.45, yoyo: true, repeat: 3, ease: "sine.inOut" }, ">-.1")
      },
    ]
  },

  seam(s) {
    const cold = el("q", { class: "cold" }, s.hard.b)
    const warm = el("q", {}, s.turn.b)
    const crack = svg(`<svg viewBox="0 0 900 46" preserveAspectRatio="none" aria-hidden="true"><path pathLength="1" stroke-dasharray="1" stroke-dashoffset="0" d="M0 24 70 20 118 34 190 12 260 28 318 8 390 38 452 18 520 32 590 9 662 30 730 16 806 34 900 22"/></svg>`)
    const root = el("section", { class: "slide seam" }, el("p", { class: "sub" }, s.date), heading(s.title), el("div", {}, cold, el("small", {}, stamp(s.hard))), crack, el("div", {}, warm, el("small", {}, stamp(s.turn))), body(s.body))
    return [
      root,
      (tl) => {
        tl.from($$(".sub, h1", root), { opacity: 0, duration: 0.9, stagger: 0.2 }, 0.1)
        tl.from(cold.parentNode, { opacity: 0, x: -14, duration: 1.2 }, 0.8)
        tl.fromTo(cold.parentNode, { rotation: 0 }, { rotation: -1.6, y: 5, duration: 0.18, ease: "power4.in" }, 2.4)
        tl.fromTo($("path", crack), { strokeDashoffset: 1 }, { strokeDashoffset: 0, duration: 1.8, ease: "power1.inOut" }, 2.6)
        tl.to(cold.parentNode, { rotation: 0, y: 0, duration: 1.4, ease: "power2.out" }, 3.2)
        tl.from(warm.parentNode, { opacity: 0, y: 26, duration: 1.2, ease: "power2.out" }, 3.9)
        tl.from($(".body", root), { opacity: 0, duration: 0.9 }, 4.7)
      },
    ]
  },

  quotes(s) {
    const lines = s.quotes.map((m) => bubble(m))
    const root = el("section", { class: "slide split" }, el("div", { class: "copy" }, heading(s.title), body(s.lead)), el("div", { class: "bubbles show" }, el("span", { class: "who F" }, stamp(s.quotes[0])), lines))
    return [
      root,
      (tl) => {
        riseIn(tl, root)
        tl.from(lines, { opacity: 0, filter: "blur(14px)", y: 24, duration: 1, stagger: 0.75, clearProps: "filter" }, 0.9)
      },
    ]
  },

  months(s) {
    const max = Math.max(...s.months.map((m) => m[1]))
    const bars = el("div", { class: "bars show" }, s.months.map(([name, n]) => el("div", {}, el("b", {}, num(n)), el("i", { style: `height:${(78 * n) / max}%` }), el("span", {}, name))))
    const pin = el("div", { class: `pin ${s.quote.s}` }, s.quote.b)
    const root = el("section", { class: "slide split" }, copy(s, pin), bars)
    return [
      root,
      (tl) => {
        riseIn(tl, root)
        tl.from($$("i", bars), { height: 0, duration: 1.1, stagger: 0.12, ease: "bounce.out" }, 0.6)
        tl.from($$("b", bars), { opacity: 0, duration: 0.4, stagger: 0.12 }, 1.2)
        tl.from(pin, { opacity: 0, scale: 0.5, duration: 0.9, ease: "elastic.out(1,.6)" }, 2.6)
      },
    ]
  },

  whosaid(s) {
    let at = answers.who ? s.items.length : 0
    let score = answers.who?.score || 0
    const quote = el("q", { "aria-live": "polite" })
    const note = el("p", { class: "after", "aria-live": "polite" })
    const row = el("div", { class: "opts" })
    const root = el("section", { class: "slide quiz" }, heading(s.title), el("div", { class: "who-q" }, quote, row, note))
    const paint = () => {
      if (at >= s.items.length) {
        quote.textContent = `${score} out of ${s.items.length}`
        row.replaceChildren()
        note.textContent = score === s.items.length ? "You know each other’s voices by heart." : "You two are starting to sound alike."
        return
      }
      quote.textContent = `“${s.items[at].b}”`
      row.replaceChildren(...["F", "A"].map((who) => el("button", { type: "button", style: `background:${COLOR[who]};color:#1b0a2e`, onclick: () => pick(who) }, NAME[who])))
      if (!calm) gsap.from(quote, { x: 120, rotation: 5, opacity: 0, duration: 0.5, ease: "back.out(1.4)" })
    }
    const pick = (who) => {
      const m = s.items[at]
      const right = who === m.s
      if (right) {
        score++
        sky.burst(innerWidth / 2, innerHeight * 0.4, [COLOR[who], "#ffd9a0"], 40)
      }
      note.replaceChildren(el("strong", {}, right ? "Correct." : "Not this time."), stamp(m))
      at++
      if (at === s.items.length) {
        answers.who = { score }
        store.write({ answers })
      }
      $$("button", row).forEach((b) => (b.disabled = true))
      const wait = gsap.delayedCall(1.5, () => {
        paint()
        refreshBar()
      })
      cleanup.push(() => wait.kill())
    }
    paint()
    return [root, (tl) => riseIn(tl, root)]
  },

  meet(s) {
    const lines = s.quotes.map((m) => el("blockquote", {}, `“${m.b}”`, el("small", {}, stamp(m))))
    const root = el("section", { class: "slide meet" }, heading(s.title), lines)
    return [
      root,
      (tl) => {
        tl.from($$("h1 .ch", root), { opacity: 0, y: 60, duration: 1.2, stagger: 0.05, ease: "power3.out" }, 1.4)
        tl.from(lines, { opacity: 0, y: 30, duration: 1.3, stagger: 1.4 }, 2.4)
      },
    ]
  },

  card(s) {
    const quizzes = slides.filter((x) => x.type === "quiz")
    const who = slides.find((x) => x.type === "whosaid")
    const score = quizzes.filter((x) => answers[x.id]).length + (answers.who?.score || 0)
    const tile = el(
      "div",
      { class: "tile" },
      heading(s.title),
      el("dl", {}, s.stats.map(([n, label]) => el("div", {}, el("dt", {}, n), el("dd", {}, label)))),
      el("p", {}, s.lines.join("\n")),
      el("p", { class: "score" }, `Quiz score: ${score} out of ${quizzes.length + who.items.length}`),
      el("button", { type: "button", onclick: () => { answers = {}; store.write({ answers }); go(0) } }, "Play it again"),
      el("button", { type: "button", style: "background:none;color:inherit", onclick: () => { store.clear(); location.reload() } }, "Lock it")
    )
    const root = el("section", { class: "slide card" }, tile)
    return [
      root,
      (tl) => {
        tl.from(tile, { rotationY: 180, scale: 0.5, y: 300, transformPerspective: 1200, duration: 1.7, ease: "back.out(1.2)" }, 0.2)
        tl.from($$("dt", tile), { scale: 0, duration: 0.7, stagger: 0.12, ease: "back.out(2)" }, 1.5)
        tl.call(() => [0.2, 0.5, 0.8].forEach((x, i) => gsap.delayedCall(i * 0.3, () => sky.burst(innerWidth * x, innerHeight * 0.25, ["#c2413a", "#6a2a8f", "#fff"], 90))), null, 1.7)
      },
    ]
  },
}

/* ---------- Moving through ---------- */
const stage = $("#stage")
const bar = $("#bar")
let movedAt = 0

function refreshBar() {
  const s = slides[index]
  $("#prev").disabled = index === 0
  const pending = (s.type === "quiz" && !(s.id in answers)) || (s.type === "whosaid" && !answers.who)
  $("#next").textContent = pending ? "Skip" : "Next"
  const see = $("#see")
  see.hidden = (!s.receipts && !s.how) || (s.type === "whosaid" && pending)
  $("#next").hidden = index === slides.length - 1
  see.textContent = s.receipts ? "See the chat" : "How it’s counted"
  const ticks = $("#ticks")
  ticks.style.setProperty("--p", (index + 1) / slides.length)
  ticks.setAttribute("aria-valuemin", 1)
  ticks.setAttribute("aria-valuemax", slides.length)
  ticks.setAttribute("aria-valuenow", index + 1)
}

function go(to, focus = true) {
  if (to < 0 || to >= slides.length || to === index) return
  const forward = to > index
  index = to
  movedAt = Date.now()
  timeline?.kill()
  cleanup.forEach((fn) => fn())
  cleanup = []
  const old = current
  if (old) {
    old.inert = true
    if (calm) old.remove()
    else gsap.to(old, { opacity: 0, x: forward ? -90 : 90, duration: 0.32, ease: "power2.in", onComplete: () => { gsap.killTweensOf($$("*", old)); old.remove() } })
  }
  const s = slides[index]
  const [root, animate] = build[s.type](s)
  current = root
  stage.append(root)
  const sunrise = s.type === "meet" || s.type === "card"
  sky.set(index / slides.length, sunrise)
  sky.shoot()
  timeline = gsap.timeline({ delay: calm ? 0 : 0.2 })
  animate(timeline)
  if (calm) timeline.progress(1)
  refreshBar()
  store.write({ at: index })
  if (focus) $("h1", root)?.focus({ preventScroll: true })
}

$("#next").addEventListener("click", () => go(index + 1))
$("#prev").addEventListener("click", () => go(index - 1))
$("#music").addEventListener("click", (e) => e.currentTarget.setAttribute("aria-pressed", music.toggle()))
addEventListener("keydown", (e) => {
  if (bar.hidden || sheet.open) return
  if (e.key === "ArrowRight") go(index + 1)
  if (e.key === "ArrowLeft") go(index - 1)
})

let touch = null
stage.addEventListener("pointerdown", (e) => (touch = { x: e.clientX, y: e.clientY }))
stage.addEventListener("pointerup", (e) => {
  if (!touch || slides[index]?.type === "stretch") return
  const dx = e.clientX - touch.x
  const dy = e.clientY - touch.y
  touch = null
  if (e.pointerType !== "mouse" && Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.6) return go(index + (dx < 0 ? 1 : -1))
  const playful = ["quiz", "whosaid", "letter", "sky", "card"].includes(slides[index].type)
  if (playful || Math.hypot(dx, dy) > 8 || Date.now() - movedAt < 500 || e.target.closest("button") || String(getSelection())) return
  go(index + (e.clientX < innerWidth * 0.28 ? -1 : 1))
})

/* ---------- Receipts ---------- */
const sheet = $("#sheet")
$("#see").addEventListener("click", () => {
  const s = slides[index]
  const thread = $("#thread")
  thread.replaceChildren()
  if (s.how) thread.append(el("p", { class: "how" }, s.how))
  for (const r of s.receipts || []) {
    thread.append(el("h3", {}, r.label))
    let day = ""
    let last = null
    for (const n of r.ids) {
      const m = MSG[n]
      // Line numbers can jump because one message may span several lines.
      if (last !== null && n - last > 1 + (MSG[last].b.match(/\n/g) || []).length + 3) thread.append(el("span", { class: "skip" }, "some messages left out"))
      last = n
      if (m.t.slice(0, 10) !== day) {
        day = m.t.slice(0, 10)
        thread.append(el("span", { class: "day" }, dayName(m.t)))
      }
      const media = m.b === "[media]"
      thread.append(
        el("div", { class: `m ${m.s}${r.hi.includes(n) ? " hi" : ""}` }, media ? el("span", { class: "media" }, "Photo, sticker or voice note") : m.b, el("small", {}, `${NAME[m.s]}, ${m.t.slice(11, 16)}, line ${num(n)}${m.e ? ", edited" : ""}`))
      )
    }
  }
  $("#sheet h2").textContent = s.receipts ? "The receipts" : "How it’s counted"
  sheet.showModal()
  thread.scrollTop = 0
  if (!s.how) $(".hi", thread)?.scrollIntoView({ block: "center" })
  if (!calm) gsap.from(sheet, { yPercent: 100, duration: 0.45, ease: "power3.out", clearProps: "transform" })
})
$("#close").addEventListener("click", () => sheet.close())
sheet.addEventListener("click", (e) => e.target === sheet && sheet.close())

/* ---------- Gate ---------- */
const gate = $("#gate")
const input = $("#answer")
const hint = $("#hint")
const submit = $("#submit")
const cells = $(".cells")
for (let i = 0; i < 10; i++) cells.append(el("i"))

const [linkKey, flag] = location.hash.slice(1).split(".")
const sealed = fetch(SEALED).then((r) => {
  if (!r.ok) throw new Error(`sealed file: ${r.status}`)
  return r.json()
})
sealed.catch(() => {})
const bytes = (b64) => Uint8Array.from(atob(b64), (c) => c.charCodeAt(0))
const utf8 = (text) => new TextEncoder().encode(text)

async function linkIsWhole() {
  const { check } = await sealed
  const hash = await crypto.subtle.digest("SHA-256", utf8(`link:${linkKey}`))
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("").startsWith(check)
}
async function open(word) {
  const box = await sealed
  const base = await crypto.subtle.importKey("raw", utf8(`${linkKey}:${word}`), "PBKDF2", false, ["deriveKey"])
  const key = await crypto.subtle.deriveKey({ name: "PBKDF2", hash: "SHA-256", salt: bytes(box.salt), iterations: box.iterations }, base, { name: "AES-GCM", length: 256 }, false, ["decrypt"])
  let plain
  try {
    plain = await crypto.subtle.decrypt({ name: "AES-GCM", iv: bytes(box.iv) }, key, bytes(box.data))
  } catch {
    return null
  }
  return JSON.parse(new TextDecoder().decode(plain))
}

function type() {
  const word = input.value.replace(/[^a-z]/gi, "")
  if (word !== input.value) input.value = word
  ;[...cells.children].forEach((cell, i) => {
    const had = cell.textContent
    cell.textContent = word[i] || ""
    cell.className = word[i] ? "on" : i === word.length ? "at" : ""
    if (!calm && word[i] && !had) gsap.fromTo(cell, { y: -22, rotation: rand(-14, 14) }, { y: 0, rotation: 0, duration: 0.5, ease: "bounce.out" })
  })
  submit.disabled = word.length !== 10
}
function shut(message) {
  gate.classList.add("shut")
  input.disabled = true
  submit.hidden = true
  hint.textContent = message
}
function start(data, at = 0) {
  MSG = data.msgs
  slides = data.slides
  gate.hidden = true
  bar.hidden = false
  document.title = slides[0].title
  go(Math.min(Math.max(at, 0), slides.length - 1), false)
}

input.addEventListener("input", type)
gate.addEventListener("submit", async (e) => {
  e.preventDefault()
  const word = input.value.toLowerCase()
  if (word.length !== 10 || submit.disabled) return
  submit.disabled = true
  input.disabled = true
  hint.textContent = "Checking…"
  let data
  try {
    data = await open(word)
  } catch {
    // Network trouble is not a wrong answer, so it must not use up the one try.
    hint.textContent = "Couldn’t check that. Your try is safe. Check your connection and reload the page."
    return
  }
  if (!data) {
    store.write({ locked: true })
    if (!calm) gsap.fromTo(cells, { x: -16 }, { x: 0, duration: 0.9, ease: "elastic.out(1.6,.18)" })
    return shut("That’s not it, and that was your one try. You’ll have to ask me nicely.")
  }
  store.write({ word, answers: {}, at: 0 })
  if (calm) return start(data)
  const box = cells.getBoundingClientRect()
  for (let i = 0; i < 4; i++) gsap.delayedCall(i * 0.12, () => sky.burst(box.x + (box.width * (i + 0.5)) / 4, box.y + 20))
  gsap.to([...cells.children], { y: () => rand(-500, -200), x: () => rand(-200, 200), rotation: () => rand(-180, 180), opacity: 0, duration: 1.1, stagger: 0.04, ease: "power2.in" })
  gsap.to($$(".gate-q, .gate-hint, .hold", gate), { opacity: 0, duration: 0.5 })
  gsap.delayedCall(1.4, () => start(data))
})

async function boot() {
  type()
  if (flag === "again") {
    store.clear()
    history.replaceState(null, "", `#${linkKey}`)
  }
  let whole
  try {
    whole = await linkIsWhole()
  } catch {
    return shut("This page couldn’t load. Check your connection and reload.")
  }
  if (!whole) return shut("Part of the link is missing. Open the full link you were sent.")
  const saved = store.read()
  if (saved.locked) return shut("That was your one try. You’ll have to ask me nicely.")
  if (saved.word) {
    const data = await open(saved.word)
    if (data) {
      answers = saved.answers || {}
      return start(data, saved.at)
    }
    store.clear()
  }
  if (!calm) gsap.from($$(".gate-q, .slots, .gate-hint, .hold", gate), { opacity: 0, y: 30, duration: 1, stagger: 0.18, ease: "power3.out" })
}
addEventListener("hashchange", () => location.reload())
boot()
