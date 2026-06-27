# CLAUDE.md — Sistema de Gestión de Taller
## Donde Mariano & Sebas

**Desarrollado por:** Compliance Pro · Carla Castellano Madriz, C.E. 679955  
**Cliente:** Donde Mariano & Sebas (Taller de Reparaciones de Electrodomésticos)  
**Establecido:** 1989  
**Cotización:** (pendiente número)  
**Fecha inicio:** 25 de marzo de 2026  
**Entrega estimada:** 28 de marzo de 2026  
**Repositorio local:** `C:\Users\C3MADRIZ\C3madriz\ferreteria-mariano-sebas`

---

## QUÉ ES ESTE SISTEMA

PWA (Progressive Web App) móvil-first para gestión completa de un taller de reparaciones de electrodomésticos. Permite registrar equipos que entran a reparación, hacer seguimiento por estados, generar recibos con código QR y enviarlos por WhatsApp.

**Flujo principal:**
Registro equipo → Código único automático → Seguimiento de estados → Diagnóstico técnico → Recibo con QR → Entrega al cliente

---

## STACK TECNOLÓGICO

- **Frontend:** React.js + Vite + Tailwind CSS 3 — PWA móvil-first
- **Backend:** Firebase (Firestore, Authentication, Storage, Hosting)
- **QR:** librería qrcode.react
- **PDF/Recibo:** jsPDF
- **WhatsApp:** enlace directo wa.me (sin costo mensual)
- **Hosting:** Firebase Hosting con SSL

---

## ESTRUCTURA DE CARPETAS

```
ferreteria-mariano-sebas/
├── public/
│   ├── manifest.json
│   ├── logo.png                  # Logo Donde Mariano & Sebas
│   └── icons/
├── src/
│   ├── components/
│   │   ├── auth/                 # Login
│   │   ├── dashboard/            # Panel principal con contadores
│   │   ├── equipment/            # Registro y gestión de equipos
│   │   ├── receipt/              # Recibo imprimible con QR
│   │   └── admin/                # Panel administrador
│   ├── firebase/
│   │   ├── config.js
│   │   ├── auth.js
│   │   └── firestore.js
│   ├── hooks/
│   ├── utils/
│   │   ├── qrGenerator.js
│   │   ├── receiptPDF.js
│   │   └── whatsapp.js
│   └── App.jsx
├── CLAUDE.md
└── .env.local
```

---

## MÓDULOS DEL SISTEMA

### 1. Autenticación
- Login con Firebase Auth
- 3 roles: **Administrador**, **Encargado de tienda**, **Técnico reparador**
- Recordar sesión

### 2. Dashboard
- Contador por estado: Recibidos / En diagnóstico / En reparación / Listos / Entregados
- Búsqueda rápida por código, nombre o teléfono
- Botón "Registrar nuevo equipo"

### 3. Registro de Equipo
- Código único automático (ej: MS-2026-0001)
- Datos cliente: nombre, apellido, teléfono
- Tipo electrodoméstico + descripción falla + valor estimado
- Fecha ingreso (automática) + fecha estimada entrega
- Notas adicionales

### 4. Estados del Equipo
```
Recibido → En diagnóstico → En reparación → Listo → Entregado
```
- Solo el Técnico puede actualizar estado
- Registro automático de fecha y hora de cada cambio
- Historial completo de estados

### 5. Recibo Imprimible con QR
- Código QR único por equipo
- Datos del cliente y equipo
- Estado actual + valor estimado
- Logo Donde Mariano & Sebas
- Imprimible desde el navegador

### 6. Envío por WhatsApp
- Enlace directo wa.me con mensaje predeterminado
- Incluye código del equipo y estado actual
- Sin costo mensual (no usa API Business)

### 7. Panel de Búsqueda
- Búsqueda por código único, nombre cliente o teléfono
- Filtros por estado
- Historial completo

### 8. Gestión de Usuarios (Administrador)
- Crear/editar/desactivar usuarios
- Asignar roles

---

## BASE DE DATOS — COLECCIONES FIRESTORE

```
users/
  {userId}/
    name, email, role (admin|encargado|tecnico), active

equipment/
  {equipmentId}/
    code               # MS-2026-NNNN
    clientName
    clientLastName
    clientPhone
    deviceType
    brand
    model
    failureDescription
    estimatedValue
    status             # recibido|diagnostico|reparacion|listo|entregado
    statusHistory: [ {status, date, userId} ]
    entryDate
    estimatedDelivery
    realDelivery
    notes
    technicianId
    createdBy
    createdAt
    updatedAt
```

---

## COLORES Y ESTÉTICA

- **Negro:** #1A1A1A (color principal del logo)
- **Blanco:** #FFFFFF
- **Acento cálido:** #F5A623 (amarillo/naranja — herramientas)
- **Fondo:** #F9F9F9
- Estilo limpio, amigable, artesanal — coherente con el logo de la perezosa

---

## PERMISOS POR ROL

| Acción | Admin | Encargado | Técnico |
|--------|-------|-----------|---------|
| Registrar equipo | ✅ | ✅ | ❌ |
| Ver todos los equipos | ✅ | ✅ | ✅ |
| Actualizar estado | ✅ | ❌ | ✅ |
| Generar recibo | ✅ | ✅ | ✅ |
| Enviar WhatsApp | ✅ | ✅ | ✅ |
| Gestionar usuarios | ✅ | ❌ | ❌ |
| Ver reportes | ✅ | ✅ | ❌ |

---

## REGLAS DE DESARROLLO

1. **Móvil primero** — UI perfecta en 375px
2. **Código único legible** — formato MS-2026-NNNN fácil de comunicar por teléfono
3. **Sin costo mensual de WhatsApp** — usar enlace wa.me directo
4. **Recibo debe imprimir bien** — sin fondos de color que gasten tinta
5. **Simple y rápido** — el encargado de tienda no es técnico, la UI debe ser obvia

---

## CRONOGRAMA

| Día | Objetivo |
|-----|----------|
| Miércoles 26/03 | Setup + Auth + Dashboard + Registro de equipo |
| Jueves 27/03 | Estados + Recibo con QR + WhatsApp |
| Viernes 28/03 | Pruebas + Deploy + Entrega |

---

## CREDENCIALES FIREBASE
(Completar al crear el proyecto en Firebase Console)

```
VITE_FIREBASE_API_KEY=
VITE_FIREBASE_AUTH_DOMAIN=
VITE_FIREBASE_PROJECT_ID=
VITE_FIREBASE_STORAGE_BUCKET=
VITE_FIREBASE_MESSAGING_SENDER_ID=
VITE_FIREBASE_APP_ID=
```

---

## ENTREGABLES SEGÚN COTIZACIÓN

- ✅ Sistema web completo en la nube (Firebase)
- ✅ 3 niveles de usuario con permisos diferenciados
- ✅ Recibo imprimible con código QR
- ✅ Envío por WhatsApp (sin costo mensual)
- ✅ Personalización con logo del taller
- ✅ 1 sesión de capacitación (2 horas)
- ✅ 15 días soporte técnico por WhatsApp
- ✅ Video instructivo de uso

**Precio:** $1.000.000 COP (50% inicio + 50% entrega)
