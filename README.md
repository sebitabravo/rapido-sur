# Sistema de Gestión de Mantenimiento Vehicular - Rápido Sur
[![Ask DeepWiki](https://deepwiki.com/badge.svg)](https://deepwiki.com/sebitabravo/rapido-sur)
Proyecto universitario para gestionar la flota de Rápido Sur. Permite registrar vehículos, asignar órdenes de trabajo, consultar el historial de mantenimiento y revisar alertas de inventario.

## Desarrollo local

El servidor usa NestJS y PostgreSQL 15. La interfaz usa Next.js 15 y React 18. Desde la raíz del repositorio se necesitan Node.js 22, npm 10 y Docker Compose v2 con soporte para `--wait`.

1. Instala ambos espacios de trabajo con `npm ci`.
2. Copia `.env.example` a `backend/.env` si aún no existe. Asigna valores propios a `DB_PASSWORD` y `JWT_SECRET`. Para este último puedes generar un valor con `openssl rand -hex 48`.
3. Crea `frontend/.env.local` con una sola línea, `NEXT_PUBLIC_API_URL=http://localhost:3000/api`. Mantén los secretos en el servidor.
4. Ejecuta `npm run dev`. Compose espera a que PostgreSQL responda antes de iniciar la API y la web.
5. Abre la [aplicación](http://localhost:3001), consulta el [estado de la API](http://localhost:3000/api/health) o revisa [Swagger](http://localhost:3000/api/docs).

El servidor en desarrollo sincroniza el esquema. Utiliza una base local exclusiva, sin datos de producción. El archivo `docker-compose.dev.yml` usa su propio volumen y publica PostgreSQL solo en la interfaz local. Tras detener los servidores con Ctrl+C, `npm run db:stop` conserva ese volumen.

### Cuentas y correo

La base arranca vacía. Para un recorrido con datos de prueba en una base desechable, activa `ENABLE_SEEDING=true` durante el primer arranque y desactívalo después. Las cuentas de ejemplo se definen en el [servicio de carga inicial](./backend/src/database/seeding.service.ts). Limita su uso al entorno local.

La aplicación puede arrancar en desarrollo sin `RESEND_API_KEY`. En este caso, cualquier intento de envío devuelve un error explícito. Para habilitar los envíos, configura la clave y `MAIL_FROM`. El envío programado se controla con `ENABLE_CRON`.

## Pruebas y compilación

```bash
npm test --workspace=backend -- --runInBand
npm test --workspace=frontend
npm run frontend:lint
npm run build
```

El servidor se compila en `backend/dist`. Next.js verifica tipos y construye la aplicación en `frontend/.next`. La configuración de despliegue está en [docker-compose.yml](./docker-compose.yml). Para producción se necesitan credenciales propias, una clave de Resend, URLs públicas adecuadas y migraciones de base de datos. No reutilices el archivo de desarrollo.

## Documentación

- [Modelo de datos](./docs/DATABASE_MODEL.md)
- [Manual de usuario](./docs/MANUAL_USUARIO.md)
- [Diagramas](./docs/DIAGRAMAS.md)
- [Estructura del proyecto](./docs/PROJECT_STRUCTURE.md)

## 👥 Roles y Permisos

- **Administrador**: Gestión completa del sistema
- **Jefe de Mantenimiento**: Crea y supervisa órdenes de trabajo
- **Mecánico**: Ve y trabaja en órdenes asignadas

## 🗄️ Base de Datos

La base de datos PostgreSQL incluye:

- Gestión de vehículos y su historial
- Órdenes de trabajo (preventivas y correctivas)
- Usuarios y roles
- Registro de tareas y repuestos
- Logs de auditoría

## 👨‍💻 Equipo

Proyecto universitario para Rápido Sur

## 📄 Licencia

MIT

## 💬 Soporte

Para preguntas o problemas, contactar al equipo de desarrollo.
