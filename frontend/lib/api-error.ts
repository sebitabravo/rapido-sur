import { isAxiosError } from "axios"

export function apiStatus(error: unknown): number | undefined {
  return isAxiosError(error) ? error.response?.status : undefined
}

// Nest devuelve mensajes simples o listas de validaciones de class-validator.
export function apiMessage(error: unknown): string | undefined {
  if (!isAxiosError<unknown>(error)) return undefined
  const body = error.response?.data
  const message = body && typeof body === "object" && "message" in body ? body.message : body
  if (typeof message === "string" && message.trim() && !message.includes("<html")) return message
  if (!Array.isArray(message)) return undefined
  const details = message.flatMap((item: unknown) => {
    if (typeof item === "string") return [item]
    if (!item || typeof item !== "object" || !("constraints" in item)) return []
    const rules = item.constraints
    return rules && typeof rules === "object"
      ? Object.values(rules).filter((text): text is string => typeof text === "string")
      : []
  })
  return details.join(". ") || undefined
}
