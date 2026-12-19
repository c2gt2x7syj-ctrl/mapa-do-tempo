/**
 * Trilha sonora dos vídeos do Educativo: um lo-fi solar no clima OCP, gerado na hora pelo navegador
 * (Web Audio, sem arquivo de áudio). Acordes macios, baixo redondo, marimba e uma batida leve.
 */
const BPM = 92
const SEMI = 60 / BPM / 4 // duração de uma semicolcheia
const nota = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12)

// Fmaj7 · Am7 · Dm7 · B♭maj7 (em midi)
const ACORDES = [[53, 57, 60, 64], [57, 60, 64, 67], [50, 53, 57, 60], [46, 50, 53, 57]]
const BAIXO = [41, 45, 38, 46]
// pentatônica de Fá para a marimba
const ESCALA = [65, 67, 69, 72, 74, 77, 79, 81]
// melodia em semicolcheias por compasso (índice na escala ou -1 = pausa), 4 compassos
const MELODIA = [
  [2, -1, -1, 4, -1, -1, 3, -1, 2, -1, -1, -1, 0, -1, 1, -1],
  [4, -1, -1, 5, -1, -1, 4, -1, 2, -1, 3, -1, -1, -1, -1, -1],
  [1, -1, -1, 2, -1, -1, 4, -1, 5, -1, -1, 4, -1, 2, -1, -1],
  [3, -1, -1, 2, -1, -1, 0, -1, 1, -1, -1, -1, -1, -1, -1, -1],
]

export class Trilha {
  private ctx: AudioContext | null = null
  private mestre: GainNode | null = null
  private ruido: AudioBuffer | null = null
  private passo = 0
  private proximo = 0
  private timer: number | null = null

  private iniciarContexto() {
    if (this.ctx) return this.ctx
    const AC = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    const ctx = new AC()
    const filtro = ctx.createBiquadFilter()
    filtro.type = 'lowpass'; filtro.frequency.value = 5200
    const comp = ctx.createDynamicsCompressor()
    this.mestre = ctx.createGain()
    this.mestre.gain.value = 0
    this.mestre.connect(filtro).connect(comp).connect(ctx.destination)
    // ruído pra hi-hat e palma
    const buf = ctx.createBuffer(1, ctx.sampleRate * 0.5, ctx.sampleRate)
    const d = buf.getChannelData(0)
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1
    this.ruido = buf
    this.ctx = ctx
    return ctx
  }

  /** começa (ou retoma) com um fade curto; precisa vir de um toque da pessoa */
  async tocar() {
    const ctx = this.iniciarContexto()
    if (ctx.state === 'suspended') await ctx.resume()
    const g = this.mestre!.gain
    g.cancelScheduledValues(ctx.currentTime)
    g.setTargetAtTime(0.55, ctx.currentTime, 0.25)
    if (this.timer === null) {
      this.proximo = ctx.currentTime + 0.08
      this.timer = window.setInterval(() => this.agendar(), 25)
    }
  }

  /** pausa com fade; o compasso continua de onde parou */
  pausar() {
    if (!this.ctx || !this.mestre) return
    this.mestre.gain.setTargetAtTime(0, this.ctx.currentTime, 0.12)
    if (this.timer !== null) { clearInterval(this.timer); this.timer = null }
  }

  fechar() {
    this.pausar()
    const ctx = this.ctx
    this.ctx = null
    if (ctx) setTimeout(() => ctx.close().catch(() => null), 400)
  }

  /** brilhinho de troca de cena */
  pling() {
    const ctx = this.ctx
    if (!ctx || this.timer === null) return
    const t = ctx.currentTime + 0.01
    this.marimba(t, 84, 0.07)
    this.marimba(t + 0.07, 89, 0.05)
  }

  private agendar() {
    const ctx = this.ctx
    if (!ctx) return
    while (this.proximo < ctx.currentTime + 0.15) {
      this.semicolcheia(this.passo, this.proximo)
      // swing leve nas semicolcheias pares
      this.proximo += SEMI * (this.passo % 2 === 0 ? 1.12 : 0.88)
      this.passo = (this.passo + 1) % 64
    }
  }

  private semicolcheia(p: number, t: number) {
    const compasso = Math.floor(p / 16), s = p % 16
    const acorde = ACORDES[compasso]
    if (s === 0 || s === 6 || s === 10) for (const n of acorde) this.tecla(t, n, s === 0 ? 0.05 : 0.035, s === 0 ? 1.6 : 0.7)
    if (s === 0 || s === 8 || s === 11) this.baixo(t, BAIXO[compasso], s === 11 ? 0.2 : 0.4)
    if (s === 0 || s === 7 || s === 8) this.bumbo(t, s === 7 ? 0.25 : 0.5)
    if (s === 4 || s === 12) this.palma(t)
    if (s % 2 === 1 || s % 4 === 2) this.chimbal(t, s % 4 === 2 ? 0.05 : 0.025)
    const m = MELODIA[compasso][s]
    if (m >= 0) this.marimba(t, ESCALA[m], 0.06)
  }

  private env(t: number, pico: number, ataque: number, queda: number) {
    const g = this.ctx!.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.exponentialRampToValueAtTime(pico, t + ataque)
    g.gain.exponentialRampToValueAtTime(0.0001, t + ataque + queda)
    g.connect(this.mestre!)
    return g
  }

  private osc(t: number, tipo: OscillatorType, freq: number, destino: AudioNode, dur: number, detune = 0) {
    const o = this.ctx!.createOscillator()
    o.type = tipo; o.frequency.value = freq; o.detune.value = detune
    o.connect(destino); o.start(t); o.stop(t + dur + 0.05)
    return o
  }

  /** teclado tipo Rhodes: triângulo + seno levemente desafinados, abafados */
  private tecla(t: number, midi: number, vol: number, queda: number) {
    const f = this.ctx!.createBiquadFilter()
    f.type = 'lowpass'; f.frequency.value = 1500
    f.connect(this.env(t, vol, 0.02, queda))
    this.osc(t, 'triangle', nota(midi), f, queda + 0.1, -6)
    this.osc(t, 'sine', nota(midi + 12), f, queda + 0.1, 5)
  }

  private baixo(t: number, midi: number, queda: number) {
    this.osc(t, 'sine', nota(midi), this.env(t, 0.22, 0.01, queda), queda)
  }

  private marimba(t: number, midi: number, vol: number) {
    const g = this.env(t, vol, 0.004, 0.45)
    this.osc(t, 'sine', nota(midi), g, 0.5)
    this.osc(t, 'sine', nota(midi) * 4, this.env(t, vol * 0.25, 0.002, 0.08), 0.1)
  }

  private bumbo(t: number, vol: number) {
    const o = this.ctx!.createOscillator()
    o.frequency.setValueAtTime(130, t)
    o.frequency.exponentialRampToValueAtTime(45, t + 0.12)
    o.connect(this.env(t, vol, 0.003, 0.22)); o.start(t); o.stop(t + 0.3)
  }

  private ruidoEm(t: number, tipo: BiquadFilterType, freq: number, vol: number, queda: number) {
    const s = this.ctx!.createBufferSource()
    s.buffer = this.ruido
    const f = this.ctx!.createBiquadFilter()
    f.type = tipo; f.frequency.value = freq
    s.connect(f).connect(this.env(t, vol, 0.002, queda)); s.start(t); s.stop(t + queda + 0.05)
  }

  private chimbal(t: number, vol: number) { this.ruidoEm(t, 'highpass', 8000, vol, 0.04) }
  private palma(t: number) { this.ruidoEm(t, 'bandpass', 1600, 0.12, 0.13); this.ruidoEm(t + 0.012, 'bandpass', 1900, 0.08, 0.1) }
}
