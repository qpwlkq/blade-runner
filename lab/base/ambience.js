// The stereo rain loop is synthesized only when the listener enables sound.
function rainLoop(ctx) {
  const rate = 16000, length = rate * 16
  const buffer = ctx.createBuffer(2, length, rate)
  let seed = 16129
  const noise = () => ((seed = Math.imul(seed, 1664525) + 1013904223 | 0) / 2147483648)
  for (let ch = 0; ch < 2; ch++) {
    const data = buffer.getChannelData(ch)
    let high = 0, mid = 0, low = 0
    for (let i = 0; i < length; i++) {
      const v = noise()
      high += .55 * (v - high)
      mid += .19 * (high - mid)
      low += .043 * (mid - low)
      const t = i / length * 2 * Math.PI
      const swell = .5 + .5 * Math.sin(2 * t - ch * .4)
      // Muffled rain on glass, a wash of tyres moving across the street.
      const wet = .015 * high + .019 * mid + (.024 + .082 * swell * swell * swell * swell) * low
      data[i] = wet * (.94 + .1 * Math.sin(t * 5))
    }
    const strike = (at, hz, size, decay, air) => {
      const start = Math.round(at * rate), phase = Math.PI * 2 * hz / rate
      let soft = 0
      for (let k = 0; k < decay * rate * 6; k++) {
        const time = k / rate
        soft += .57 * (noise() - soft)
        const env = Math.min(1, time * 600) * Math.exp(-time / decay)
        data[(start + k) % length] += env * size * (Math.sin(k * phase) + soft * air)
      }
    }
    for (let i = 0; i < 284; i++)
      strike(8 + noise() * 8, 960 + noise() * 480, .009 + .007 * noise(), .014, 1.3)
  }
  return buffer
}

export function createSound() {
  let filter, sky='night'
  let ctx, master, source, timer, on = false, last = -1, generation = 0
  function fade(level, seconds) {
    const now = ctx.currentTime
    master.gain.cancelScheduledValues(now)
    master.gain.setTargetAtTime(level, now, seconds)
  }
  async function sync() {
    const ticket = ++generation
    clearTimeout(timer)
    if (!on || document.hidden) {
      fade(0, .04)
      timer = setTimeout(() => {
        if (ticket === generation) ctx.suspend().catch(() => {})
      }, 260)
      return
    }
    await ctx.resume()
    if (ticket !== generation || !on || document.hidden) return
    if (!source) {
      source = ctx.createBufferSource()
      source.buffer = rainLoop(ctx)
      source.loop = true
      filter=ctx.createBiquadFilter()
      filter.type='lowpass'
      filter.frequency.value=freq()
      source.connect(filter)
      filter.connect(master)
      source.start()
    }
    fade(.77, .12)
  }
  function freq(){return {snow:410,thunder:3000,rain:6900,night:950}[sky]}
  return {
    set(type){
      sky=type
      if(filter)filter.frequency.setTargetAtTime(freq(),ctx.currentTime,.22)
    },
    rumble(){
      if(!on||!source||document.hidden||sky!=='thunder')return
      const t=ctx.currentTime+.36
      const hit=ctx.createBufferSource(),env=ctx.createGain(),low=ctx.createBiquadFilter()
      low.type='lowpass';low.frequency.value=132
      hit.buffer=source.buffer
      hit.playbackRate.value=.67
      hit.connect(low);low.connect(env);env.connect(master)
      env.gain.setValueAtTime(.0001,t)
      env.gain.exponentialRampToValueAtTime(16,t+.14)
      env.gain.exponentialRampToValueAtTime(.001,t+3.8)
      hit.start(t,2.5);hit.stop(t+3.82)
    },
    async enable(value) {
      if (!ctx) {
        if (!value) return
        const Audio = window.AudioContext || window.webkitAudioContext
        if (!Audio) throw Error('Web Audio unavailable')
        ctx = new Audio()
        master = ctx.createGain()
        master.gain.value = 0
        master.connect(ctx.destination)
        document.addEventListener('visibilitychange', () => sync().catch(() => {}))
      }
      on = value
      const request = sync(), ticket = generation
      try { await request } catch (err) {
        if (ticket === generation) on = false
        throw err
      }
    },
    cue(event) {
      if (!on || document.hidden || !source || ctx.currentTime - last < .09) return
      const pitch = event === 'spot' ? [587,880] : [293,440]
      last = ctx.currentTime
      pitch.forEach((hz,i) => {
        const start = last + i * .082, end = start + .83
        const osc = ctx.createOscillator(), env = ctx.createGain()
        osc.frequency.value = hz
        env.gain.setValueAtTime(0, start)
        env.gain.linearRampToValueAtTime(.058 / (1 + i * .52), start + .013)
        env.gain.exponentialRampToValueAtTime(.00001, end)
        osc.connect(env)
        env.connect(master)
        osc.start(start)
        osc.stop(end)
      })
    }
  }
}
