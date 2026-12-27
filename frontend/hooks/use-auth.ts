"use client"

import { useEffect, useState } from "react"
import { authService, type User } from "@/lib/auth"
import { api } from "@/lib/api"
import { useRouter } from "next/navigation"
import { toast } from "sonner"

export function useAuth() {
  const router = useRouter()
  const [{ token, user }, setSession] = useState<{ token: string | null; user: User | null }>({
    token: null,
    user: null,
  })

  useEffect(() => {
    const restore = () => {
      const token = authService.getToken()
      setSession({ token, user: token ? authService.getUser() : null })
    }
    authService.init()
    restore()
    return authService.subscribe(restore)
  }, [])

  const isAuthenticated = !!token && !!user
  const hasRole = (role: User["rol"]) => user?.rol === role
  const hasAnyRole = (roles: User["rol"][]) => !!user && roles.includes(user.rol)

  const login = async (email: string, password: string) => {
    try {
      const response = await api.auth.login(email, password)
      const { access_token: token, user } = response.data

      authService.saveAuth(token, user)
      toast.success(`Bienvenido, ${user.nombre_completo}`)
      router.push("/dashboard")
      return true
    } catch {
      toast.error("Credenciales inválidas")
      return false
    }
  }

  const logout = () => {
    authService.clearAuth()
    router.push("/login")
    toast.info("Sesión cerrada")
  }

  const checkAuth = () => {
    if (!authService.isAuthenticated()) {
      router.push("/login")
      return false
    }
    return true
  }

  return {
    token,
    user,
    isAuthenticated,
    login,
    logout,
    checkAuth,
    hasRole,
    hasAnyRole,
  }
}
