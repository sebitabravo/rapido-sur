"use client";

import { z } from "zod";

import { useAuth } from '@/hooks/use-auth';
import { useEffect } from 'react';
import { useWebSocketSubscriptions } from '@/hooks/useWebSocket';
import { toast } from 'sonner';

// El servidor puede actualizarse antes que la interfaz. Un evento mal formado
// no debe interrumpir la recepción de las notificaciones siguientes.
const vehicle = z.object({ patente: z.string() });
const order = z.object({ numero_ot: z.string() });
const events = {
  "workOrder:created": order.extend({ vehiculo: vehicle }),
  "workOrder:statusChanged": order.extend({ estado_anterior: z.string(), nuevo_estado: z.string() }),
  "workOrder:completed": order.extend({ mecanico: z.object({ nombre_completo: z.string() }) }),
  "alert:created": z.object({ vehiculo: vehicle, mensaje: z.string() }),
  "inventory:lowStock": z.object({ totalParts: z.number() }),
  "task:completed": z.object({ orden_trabajo: order }),
  notification: z.object({
    type: z.enum(["info", "warning", "error", "success"]),
    title: z.string(),
    message: z.string(),
  }),
};

function validated<T>(schema: z.ZodType<T>, callback: (data: T) => void) {
  return (data: unknown) => {
    const result = schema.safeParse(data);
    if (result.success) callback(result.data);
  };
}

/**
 * Component that listens to WebSocket events and shows toast notifications
 * Should be mounted once in the app layout
 * Automatically gets userId from localStorage
 */
export function WebSocketNotifications() {
  const { user } = useAuth();
  const { subscribe, unsubscribe, connected } = useWebSocketSubscriptions(user?.id);

  useEffect(() => {
    if (!connected) return;

    // Work Order Events
    const handleWorkOrderCreated = (data: z.infer<typeof events['workOrder:created']>) => {
      toast.success('Nueva Orden de Trabajo', {
        description: `OT ${data.numero_ot} creada para ${data.vehiculo.patente}`,
      });
    };

    const handleWorkOrderStatusChanged = (data: z.infer<typeof events['workOrder:statusChanged']>) => {
      toast.info('Estado de OT Actualizado', {
        description: `OT ${data.numero_ot}: ${data.estado_anterior} → ${data.nuevo_estado}`,
      });
    };

    const handleWorkOrderCompleted = (data: z.infer<typeof events['workOrder:completed']>) => {
      toast.success('Orden de Trabajo Finalizada', {
        description: `OT ${data.numero_ot} completada por ${data.mecanico.nombre_completo}`,
      });
    };

    // Alert Events
    const handleAlertCreated = (data: z.infer<typeof events['alert:created']>) => {
      toast.warning('Nueva Alerta Preventiva', {
        description: `${data.vehiculo.patente}: ${data.mensaje}`,
        duration: 5000,
      });
    };

    // Inventory Events
    const handleLowStock = (data: z.infer<typeof events['inventory:lowStock']>) => {
      toast.warning('Alerta de Stock Bajo', {
        description: `${data.totalParts} repuesto(s) necesitan reabastecimiento`,
        duration: 5000,
      });
    };

    // Task Events
    const handleTaskCompleted = (data: z.infer<typeof events['task:completed']>) => {
      toast.success('Tarea Completada', {
        description: `Tarea en OT ${data.orden_trabajo.numero_ot} completada`,
      });
    };

    // Generic Notifications
    const handleNotification = (notification: z.infer<typeof events['notification']>) => {
      const toastFunction = {
        info: toast.info,
        success: toast.success,
        warning: toast.warning,
        error: toast.error,
      }[notification.type] || toast;

      toastFunction(notification.title, {
        description: notification.message,
      });
    };

    // Subscribe to events
    subscribe('workOrder:created', validated(events['workOrder:created'], handleWorkOrderCreated));
    subscribe('workOrder:statusChanged', validated(events['workOrder:statusChanged'], handleWorkOrderStatusChanged));
    subscribe('workOrder:completed', validated(events['workOrder:completed'], handleWorkOrderCompleted));
    subscribe('alert:created', validated(events['alert:created'], handleAlertCreated));
    subscribe('inventory:lowStock', validated(events['inventory:lowStock'], handleLowStock));
    subscribe('task:completed', validated(events['task:completed'], handleTaskCompleted));
    subscribe('notification', validated(events['notification'], handleNotification));

    // Cleanup subscriptions
    return () => {
      unsubscribe('workOrder:created');
      unsubscribe('workOrder:statusChanged');
      unsubscribe('workOrder:completed');
      unsubscribe('alert:created');
      unsubscribe('inventory:lowStock');
      unsubscribe('task:completed');
      unsubscribe('notification');
    };
  }, [connected, subscribe, unsubscribe]);

  // Show connection status
  useEffect(() => {
    if (connected) {
      console.log('[WebSocket] Real-time notifications active');
    }
  }, [connected]);

  return null; // This component doesn't render anything
}
