# Accesos

Este repositorio es el nexo central del proyecto **Accesos** — sistema de autorización de ingresos para barrios privados y countries.

Acá se concentra todo lo necesario para operar, desarrollar y entender el producto: documentación, aplicaciones y materiales de referencia.

---

## ¿Qué es Accesos?

Accesos digitaliza el proceso de autorización de ingresos a barrios privados. Los residentes autorizan visitantes, proveedores y deliveries desde WhatsApp, y los guardias ven las autorizaciones en tiempo real desde un panel web, reemplazando el sistema actual basado en llamadas telefónicas.

---

## Estructura del repositorio

```
accesoBarrios/
├── aplicaciones/
│   └── CRM/              # Panel web para guardias y administración
├── Docs/
│   └── Accesos_Especificacion_de_Producto.md
└── mapeo_proyecto_producto_bot_barrio.pdf
```

### Aplicaciones

| App | Descripción | Ruta |
|-----|-------------|------|
| **CRM** | Panel web para guardias (ver autorizaciones del día) y superadmin (gestión de barrios clientes) | `aplicaciones/CRM` |

### Documentación

| Documento | Descripción |
|-----------|-------------|
| `Docs/Accesos_Especificacion_de_Producto.md` | Especificación de producto |
| `mapeo_proyecto_producto_bot_barrio.pdf` | Mapeo técnico del proyecto — arquitectura, flujos, modelo de datos, stack sugerido |

---

## Acceso al panel CRM

El panel tiene dos tipos de usuario:

**Guardias / Barrios** — acceden por URL con token único:
```
https://<dominio>/admin?token=<token>
```

**Super Admin** — accede con contraseña en:
```
https://<dominio>/admin
```

---

## Stack técnico actual

- **Framework:** Next.js 16 + React 19
- **Estilos:** Tailwind CSS v4
- **Lenguaje:** TypeScript
- **Auth:** token por URL (barrios) / contraseña (superadmin)
- **Datos:** hardcodeados en `data.ts` — pendiente migración a Supabase

---

## Próximos pasos

- [ ] Migrar datos a Supabase (PostgreSQL + Auth + Realtime)
- [ ] Desarrollar bot de WhatsApp para autorización de residentes
- [ ] Integrar con NETKEY (plataforma de accesos existente en los barrios)
- [ ] Panel de residente para historial de autorizaciones
