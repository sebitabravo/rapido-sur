export interface User {
  id: number
  email: string
  rol: "Administrador" | "JefeMantenimiento" | "Mecanico"
  nombre_completo: string
  avatar?: string
  notif_email?: boolean
  notif_mantenimiento?: boolean
  notif_reportes_semanales?: boolean
  activo?: boolean
}

export interface AuthResponse {
  access_token: string
  user: User
}

const TOKEN_KEY = "rapido_sur_token"
const USER_KEY = "rapido_sur_user"
const AUTH_VERSION_KEY = "rapido_sur_auth_version"
const CURRENT_AUTH_VERSION = "2.0" // Increment this when auth structure changes

/**
 * Migrate old user structure to new structure
 */
function migrateUser(oldUser: unknown): User {
  const source = oldUser as Record<string, unknown>
  // If already migrated, return as is
  if (source.rol) {
    return source as unknown as User
  }

  // Migrate old structure to new
  return {
    id: Number(source.id),
    email: String(source.email ?? ""),
    rol: (source.role || source.rol || "Mecanico") as User["rol"], // Map old 'role' to new 'rol'
    nombre_completo: String(source.nombreCompleto || source.nombre || source.nombre_completo || ""),
    activo: source.activo !== false,
  }
}

const AUTH_CHANGED = "rapido-sur:auth"

export const authService = {
  subscribe(listener: () => void) {
    window.addEventListener(AUTH_CHANGED, listener)
    const onStorage = (event: StorageEvent) => {
      if (!event.key || event.key === USER_KEY || event.key === TOKEN_KEY) listener()
    }
    window.addEventListener("storage", onStorage)
    return () => {
      window.removeEventListener(AUTH_CHANGED, listener)
      window.removeEventListener("storage", onStorage)
    }
  },

  // Initialize auth service - migrates old data and clears incompatible data
  init() {
    if (typeof window !== "undefined") {
      const storedVersion = localStorage.getItem(AUTH_VERSION_KEY)
      
      // If version mismatch, try to migrate user data
      if (storedVersion !== CURRENT_AUTH_VERSION) {
        const userStr = localStorage.getItem(USER_KEY)
        if (userStr) {
          try {
            const oldUser = JSON.parse(userStr)
            const migratedUser = migrateUser(oldUser)
            // Re-save with migrated structure
            localStorage.setItem(USER_KEY, JSON.stringify(migratedUser))
            localStorage.setItem(AUTH_VERSION_KEY, CURRENT_AUTH_VERSION)
          } catch {
            // If migration fails, clear auth data
            this.clearAuth()
            localStorage.setItem(AUTH_VERSION_KEY, CURRENT_AUTH_VERSION)
          }
        } else {
          localStorage.setItem(AUTH_VERSION_KEY, CURRENT_AUTH_VERSION)
        }
      }
    }
  },

  // Save token and user to localStorage
  saveAuth(token: string, user: User) {
    if (typeof window !== "undefined") {
      localStorage.removeItem("rapido-sur-storage")
      localStorage.setItem(TOKEN_KEY, token)
      localStorage.setItem(USER_KEY, JSON.stringify(user))
      localStorage.setItem(AUTH_VERSION_KEY, CURRENT_AUTH_VERSION)
      window.dispatchEvent(new Event(AUTH_CHANGED))
    }
  },

  // Get token from localStorage
  getToken(): string | null {
    if (typeof window !== "undefined") {
      return localStorage.getItem(TOKEN_KEY)
    }
    return null
  },

  // Get user from localStorage
  getUser(): User | null {
    if (typeof window !== "undefined") {
      const userStr = localStorage.getItem(USER_KEY)
      if (userStr) {
        try {
          const user = JSON.parse(userStr)
          // Always apply migration in case data is outdated
          return migrateUser(user)
        } catch {
          return null
        }
      }
    }
    return null
  },

  // Clear auth data
  clearAuth() {
    if (typeof window !== "undefined") {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(USER_KEY)
      localStorage.removeItem("rapido-sur-storage")
      window.dispatchEvent(new Event(AUTH_CHANGED))
    }
  },

  // Check if user is authenticated
  isAuthenticated(): boolean {
    return !!this.getToken()
  },

  // Check if user has specific role
  hasRole(rol: User["rol"]): boolean {
    const user = this.getUser()
    return user?.rol === rol
  },

  // Check if user has any of the specified roles
  hasAnyRole(roles: User["rol"][]): boolean {
    const user = this.getUser()
    return user ? roles.includes(user.rol) : false
  },
}
