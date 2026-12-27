import { strict as assert } from "node:assert"
import { test } from "node:test"
import { apiMessage, apiStatus } from "../lib/api-error"
import { normalizeOrder } from "../lib/work-orders"

const order = {
  id: 5,
  vehiculo: { id: 9, patente: "ABCD12", marca: "Prueba", modelo: "Uno" },
  tipo: "Preventivo", estado: "Abierta", prioridad: "Media", descripcion: "Revisión",
}

test("mantiene fechas, costos en cero y el nombre recibido desde la API", () => {
  const result = normalizeOrder({
    ...order, fecha_creacion: "2026-12-01", fecha_cierre: "2026-12-02",
    costo_real: 0, costoReal: 100, mecanico: { id: 1, nombre_completo: "Taller" },
  })
  assert.equal(result.fechaCreacion, "2026-12-01")
  assert.equal(result.fechaFinalizacion, "2026-12-02")
  assert.equal(result.costoReal, 0)
  assert.equal(result.mecanico?.nombre, "Taller")
})

test("la orden sin asignación admite los campos del cliente", () => {
  const result = normalizeOrder({ ...order, fechaCreacion: "2026-12-03", mecanico: null })
  assert.equal(result.mecanico, undefined)
  assert.equal(result.fechaCreacion, "2026-12-03")
})

test("conserva el estado HTTP y las validaciones de Nest", () => {
  const message = ["Campo obligatorio", { constraints: { email: "Correo inválido" } }]
  const err = { isAxiosError: true, response: { status: 400, data: { message } } }
  assert.equal(apiStatus(err), 400)
  assert.equal(apiMessage(err), "Campo obligatorio. Correo inválido")
})

test("descarta respuestas HTML y fallos sin respuesta", () => {
  assert.equal(apiMessage({ isAxiosError: true, response: { data: "<html>502</html>" } }), undefined)
  assert.equal(apiMessage(null), undefined)
  assert.equal(apiStatus(new Error("offline")), undefined)
})
