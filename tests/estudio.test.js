import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

import {
  normalizarProgreso,
  progresoDe,
  registrarRespuesta,
  elegirVerbo,
  tiposDeEstudio,
  crearPreguntaEstudio,
  contarDesbloqueadas,
  completaElMundo,
  avanceDelMundo,
  pistaDe,
} from '../src/motor/estudio.js'
import { crearAleatorio } from '../src/motor/aleatorio.js'
import { normalizar } from '../src/motor/preguntas.js'
import { ACIERTOS_PARA_CARTA, OPCIONES_POR_TIPO, VERBOS_EN_FOCO } from '../src/motor/config.js'

const { verbs: VERBOS } = JSON.parse(readFileSync(new URL('../src/contenido/verbos.json', import.meta.url), 'utf8'))
const delMundo = (n) => VERBOS.filter((v) => v.world === n)
const MUNDOS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]

describe('desbloqueo de cartas', () => {
  test('3 aciertos acumulados, no seguidos, desbloquean la carta', () => {
    let p = {}
    const pasos = [true, false, true, false, false, true]
    const avisos = []
    for (const ok of pasos) {
      const r = registrarRespuesta(p, 'go', ok)
      p = r.progreso
      avisos.push(r.desbloqueadaAhora)
    }
    assert.deepEqual(avisos, [false, false, false, false, false, true])
    assert.deepEqual(progresoDe(p, 'go'), { aciertos: 3, fallos: 3, desbloqueada: true })
  })

  test('avisa del mundo completo solo con la carta 9 -> 10', () => {
    const mundo = delMundo(1)
    const [ultimo, ...resto] = mundo
    let p = Object.fromEntries(resto.map((v) => [v.verb, { aciertos: 3, fallos: 0, desbloqueada: true }]))
    const avisos = []
    for (let i = 0; i < ACIERTOS_PARA_CARTA + 1; i++) {
      const r = registrarRespuesta(p, ultimo.verb, true, mundo)
      p = r.progreso
      avisos.push(r.mundoCompletadoAhora)
    }
    assert.deepEqual(avisos, [false, false, true, false], 'una vez completo, no vuelve a avisar')
    assert.equal(contarDesbloqueadas(p, mundo), 10)

    // Mundo ya completo al empezar: ningún acierto ni fallo avisa.
    const completo = p
    assert.equal(registrarRespuesta(completo, resto[0].verb, true, mundo).mundoCompletadoAhora, false)
    assert.equal(registrarRespuesta(completo, resto[0].verb, false, mundo).mundoCompletadoAhora, false)
    assert.equal(completaElMundo(completo, completo, mundo), false)
  })

  test('sin los verbos del mundo no hay aviso, y un fallo nunca completa', () => {
    const mundo = delMundo(2)
    const [ultimo, ...resto] = mundo
    const p = {
      ...Object.fromEntries(resto.map((v) => [v.verb, { aciertos: 3, fallos: 0, desbloqueada: true }])),
      [ultimo.verb]: { aciertos: 2, fallos: 0, desbloqueada: false },
    }
    assert.equal(registrarRespuesta(p, ultimo.verb, false, mundo).mundoCompletadoAhora, false)
    assert.equal(registrarRespuesta(p, ultimo.verb, true).mundoCompletadoAhora, false)
    assert.equal(registrarRespuesta(p, ultimo.verb, true, mundo).mundoCompletadoAhora, true)
  })

  test('un fallo no resta aciertos', () => {
    let p = registrarRespuesta({}, 'see', true).progreso
    p = registrarRespuesta(p, 'see', false).progreso
    p = registrarRespuesta(p, 'see', false).progreso
    assert.equal(progresoDe(p, 'see').aciertos, 1)
    assert.equal(progresoDe(p, 'see').fallos, 2)
  })

  test('el aviso de carta nueva sale una sola vez', () => {
    let p = {}
    let avisos = 0
    for (let i = 0; i < 6; i++) {
      const r = registrarRespuesta(p, 'eat', true)
      p = r.progreso
      if (r.desbloqueadaAhora) avisos++
    }
    assert.equal(avisos, 1)
    assert.equal(progresoDe(p, 'eat').aciertos, 6)
  })

  test('registrarRespuesta no modifica el progreso recibido', () => {
    const original = { go: { aciertos: 2, fallos: 0, desbloqueada: false } }
    registrarRespuesta(original, 'go', true)
    assert.deepEqual(original, { go: { aciertos: 2, fallos: 0, desbloqueada: false } })
  })

  test('normalizarProgreso limpia lo que venga de localStorage', () => {
    assert.deepEqual(normalizarProgreso(null), {})
    assert.deepEqual(normalizarProgreso([1, 2]), {})
    assert.deepEqual(normalizarProgreso({ go: { aciertos: -2, fallos: 'x' }, see: 5 }), {
      go: { aciertos: 0, fallos: 0, desbloqueada: false },
    })
    assert.equal(normalizarProgreso({ go: { aciertos: ACIERTOS_PARA_CARTA } }).go.desbloqueada, true)
  })
})

describe('elección de verbos', () => {
  test('practica los verbos sin carta que más aciertos llevan', () => {
    const verbos = delMundo(1)
    const p = {}
    const [a, b, c] = verbos.slice(5, 8)
    p[a.verb] = { aciertos: 2, fallos: 0, desbloqueada: false }
    p[b.verb] = { aciertos: 1, fallos: 3, desbloqueada: false }
    p[c.verb] = { aciertos: 1, fallos: 0, desbloqueada: false }
    p[verbos[0].verb] = { aciertos: 5, fallos: 0, desbloqueada: true }
    const foco = [a.verb, b.verb, c.verb]
    for (let s = 0; s < 30; s++) assert.ok(foco.includes(elegirVerbo(verbos, p, null, crearAleatorio(s)).verb))
  })

  test('sin aciertos, el grupo son los primeros verbos de la lista', () => {
    const verbos = delMundo(1)
    const foco = verbos.slice(0, VERBOS_EN_FOCO).map((v) => v.verb)
    for (let s = 0; s < 30; s++) assert.ok(foco.includes(elegirVerbo(verbos, {}, null, crearAleatorio(s)).verb))
  })

  test('nunca repite el anterior, aunque sea el único pendiente', () => {
    const verbos = delMundo(1)
    const p = Object.fromEntries(verbos.map((v) => [v.verb, { aciertos: 3, fallos: 0, desbloqueada: true }]))
    p.go = { aciertos: 0, fallos: 4, desbloqueada: false }
    for (let s = 0; s < 20; s++) assert.notEqual(elegirVerbo(verbos, p, 'go', crearAleatorio(s)).verb, 'go')
  })

  test('con todas las cartas hechas, repasa los de menos aciertos', () => {
    const verbos = delMundo(1)
    const p = Object.fromEntries(verbos.map((v) => [v.verb, { aciertos: 5, fallos: 0, desbloqueada: true }]))
    p.go = { aciertos: 3, fallos: 0, desbloqueada: true }
    for (let s = 0; s < 20; s++) assert.equal(elegirVerbo(verbos, p, 'say', crearAleatorio(s)).verb, 'go')
  })

  test('con un solo verbo lo devuelve', () => {
    const uno = delMundo(1).slice(0, 1)
    assert.equal(elegirVerbo(uno, {}, uno[0].verb, crearAleatorio(1)).verb, uno[0].verb)
  })

  test('sesiones largas en los 10 mundos: nunca el mismo verbo seguido y siempre del grupo si se puede', () => {
    for (const n of MUNDOS) {
      const verbos = delMundo(n)
      const rng = crearAleatorio(`sesion-${n}`)
      let p = {}
      let anterior = null
      for (let i = 0; i < 300; i++) {
        const aciertos = (x) => progresoDe(p, x.verb).aciertos
        const foco = verbos
          .filter((x) => !progresoDe(p, x.verb).desbloqueada)
          .sort((x, y) => aciertos(y) - aciertos(x))
          .slice(0, VERBOS_EN_FOCO)
          .filter((x) => x.verb !== anterior)
        const v = elegirVerbo(verbos, p, anterior, rng)
        assert.notEqual(v.verb, anterior, `mundo ${n}, pregunta ${i}`)
        if (foco.length) assert.ok(foco.includes(v), `mundo ${n}, pregunta ${i}`)
        p = registrarRespuesta(p, v.verb, rng() < 0.6).progreso
        anterior = v.verb
      }
      assert.equal(contarDesbloqueadas(p, verbos), 10)
    }
  })

  test('acertándolo todo, las cartas salen una a una y el mundo se completa en pocas más de 30', () => {
    for (const n of MUNDOS) {
      const verbos = delMundo(n)
      const rng = crearAleatorio(`todo-${n}`)
      let p = {}
      let anterior = null
      const cartaEn = []
      for (let i = 1; contarDesbloqueadas(p, verbos) < 10; i++) {
        assert.ok(i <= 36, `mundo ${n}: demasiadas preguntas`)
        const v = elegirVerbo(verbos, p, anterior, rng)
        const r = registrarRespuesta(p, v.verb, true)
        if (r.desbloqueadaAhora) cartaEn.push(i)
        p = r.progreso
        anterior = v.verb
      }
      assert.ok(cartaEn[0] <= 7, `mundo ${n}: primera carta en la pregunta ${cartaEn[0]}`)
      // En la primera ronda de Verb Pop (10 preguntas) ya hay al menos una carta.
      assert.ok(cartaEn.filter((i) => i <= 10).length >= 1)
    }
  })
})

describe('preguntas de estudio', () => {
  test('mímica solo para verbos que se pueden mimar', () => {
    for (const v of VERBOS) {
      assert.equal(tiposDeEstudio(v).includes('mimica'), v.mimica === true && Boolean(v.emoji), v.verb)
    }
  })

  test('cada verbo de cada mundo genera preguntas válidas de todos sus tipos', () => {
    for (const n of MUNDOS) {
      for (const v of delMundo(n)) {
        for (let s = 0; s < 12; s++) {
          const p = crearPreguntaEstudio(v, VERBOS, n, crearAleatorio(`${v.verb}-${s}`))
          assert.equal(p.verbo, v.verb)
          assert.ok(tiposDeEstudio(v).includes(p.tipo))
          assert.equal(p.opciones.length, OPCIONES_POR_TIPO[p.tipo])
          assert.equal(new Set(p.opciones.map(normalizar)).size, p.opciones.length)
          assert.ok(p.opciones.includes(p.correcta))
        }
      }
    }
  })

  test('la pista tacha una opción incorrecta, nunca la correcta', () => {
    for (const v of delMundo(5)) {
      for (let s = 0; s < 8; s++) {
        const p = crearPreguntaEstudio(v, VERBOS, 5, crearAleatorio(s))
        const { texto, descartar } = pistaDe(p, v)
        assert.ok(texto.length > 0)
        assert.ok(p.opciones.includes(descartar))
        assert.notEqual(descartar, p.correcta)
      }
    }
  })
})

describe('avance del mundo', () => {
  test('cuenta aciertos parciales, con tope por carta', () => {
    const verbos = delMundo(1)
    const total = verbos.length * ACIERTOS_PARA_CARTA
    assert.equal(avanceDelMundo({}, verbos), 0)
    let p = registrarRespuesta({}, verbos[0].verb, true).progreso
    assert.equal(avanceDelMundo(p, verbos), 1 / total)
    p = registrarRespuesta(p, verbos[0].verb, false).progreso
    assert.equal(avanceDelMundo(p, verbos), 1 / total)
    p = { ...p, [verbos[1].verb]: { aciertos: 9, fallos: 0, desbloqueada: true } }
    assert.equal(avanceDelMundo(p, verbos), (1 + ACIERTOS_PARA_CARTA) / total)
  })

  test('todas las cartas desbloqueadas es 1, y un mundo vacío es 0', () => {
    const verbos = delMundo(2)
    const p = Object.fromEntries(verbos.map((v) => [v.verb, { aciertos: 0, fallos: 0, desbloqueada: true }]))
    assert.equal(avanceDelMundo(p, verbos), 1)
    assert.equal(avanceDelMundo(p, []), 0)
  })
})
