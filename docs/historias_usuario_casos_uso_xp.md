# HISTORIAS DE USUARIO Y CASOS DE USO
## Sistema de Inventario y Punto de Venta SaaS
## Metodología: Extreme Programming (XP)

**Versión:** 1.0  
**Fecha:** Febrero 2026  
**Equipo:** Desarrollo SaaS Inventario POS

---

## TABLA DE CONTENIDOS

1. [Introducción a Extreme Programming](#1-introducción-a-extreme-programming)
2. [Roles del Proyecto](#2-roles-del-proyecto)
3. [Historias de Usuario por Fase](#3-historias-de-usuario-por-fase)
4. [Casos de Uso Detallados](#4-casos-de-uso-detallados)
5. [Prácticas de XP Aplicadas](#5-prácticas-de-xp-aplicadas)
6. [Estimaciones y Planning](#6-estimaciones-y-planning)
7. [Criterios de Aceptación](#7-criterios-de-aceptación)

---

## 1. INTRODUCCIÓN A EXTREME PROGRAMMING

### 1.1 ¿Qué es Extreme Programming (XP)?

**Extreme Programming (XP)** es una metodología ágil de desarrollo de software que enfatiza:

- **Comunicación constante** entre el equipo y el cliente
- **Simplicidad** en el diseño y código
- **Retroalimentación continua** mediante tests y entregas frecuentes
- **Coraje** para hacer cambios y refactorizar
- **Respeto** entre todos los miembros del equipo

### 1.2 Las 5 Valores de XP

1. **Comunicación** - Todo el equipo trabaja junto diariamente
2. **Simplicidad** - Hacer lo más simple que funcione
3. **Feedback** - Tests automatizados y entregas frecuentes
4. **Coraje** - Refactorizar y mejorar el código constantemente
5. **Respeto** - Todos contribuyen valor al proyecto

### 1.3 Las 12 Prácticas de XP

Aplicaremos las siguientes prácticas en nuestro proyecto:

#### **Prácticas de Desarrollo**
1. ✅ **Test-Driven Development (TDD)** - Escribir tests antes del código
2. ✅ **Pair Programming** - Programación en parejas
3. ✅ **Refactoring** - Mejorar el código continuamente
4. ✅ **Simple Design** - Diseño simple y claro
5. ✅ **Collective Code Ownership** - Todo el equipo es responsable del código
6. ✅ **Coding Standards** - Estándares de codificación (PEP 8, ESLint)

#### **Prácticas de Gestión**
7. ✅ **Small Releases** - Entregas pequeñas y frecuentes (cada 2 semanas)
8. ✅ **Continuous Integration** - Integración continua con CI/CD
9. ✅ **Planning Game** - Planificación colaborativa
10. ✅ **On-Site Customer** - Cliente disponible (tú como Product Owner)
11. ✅ **Sustainable Pace** - Ritmo sostenible (40 horas/semana)
12. ✅ **Metaphor** - Arquitectura compartida y comprensible

### 1.4 Ciclo de Desarrollo XP

```
┌─────────────────────────────────────────────────┐
│              ITERACIÓN (2 SEMANAS)              │
└─────────────────────────────────────────────────┘

Día 1: Planning Meeting
├─> Seleccionar historias de usuario
├─> Estimar esfuerzo (puntos de historia)
└─> Dividir en tareas técnicas

Día 2-9: Desarrollo
├─> TDD: Test → Code → Refactor
├─> Pair Programming
├─> Integración continua
└─> Daily Stand-ups (15 min)

Día 10: Testing y QA
├─> Tests de integración
├─> Tests de usuario
└─> Corrección de bugs

Día 11-12: Demo y Retrospectiva
├─> Demo al cliente
├─> Retrospectiva del equipo
└─> Planning de siguiente iteración
```

---

## 2. ROLES DEL PROYECTO

### 2.1 Roles de XP

#### **Product Owner (Cliente)**
- **Quién:** Emanuel (tú)
- **Responsabilidades:**
  - Definir y priorizar historias de usuario
  - Validar funcionalidades entregadas
  - Estar disponible para aclaraciones
  - Aceptar o rechazar entregas

#### **Coach/Facilitador**
- **Quién:** Claude (yo, asistente)
- **Responsabilidades:**
  - Guiar en las mejores prácticas
  - Resolver dudas técnicas
  - Facilitar decisiones de arquitectura
  - Documentar el proceso

#### **Desarrolladores**
- **Quién:** Tú mismo (Emanuel)
- **Responsabilidades:**
  - Implementar historias de usuario
  - Escribir tests (TDD)
  - Refactorizar código
  - Estimar esfuerzo
  - Participar en pair programming (cuando haya más personas)

#### **Testers**
- **Quién:** Tú mismo (Emanuel)
- **Responsabilidades:**
  - Crear tests automatizados
  - Validar criterios de aceptación
  - Reportar bugs
  - Tests exploratorios

### 2.2 Stakeholders

1. **Negocios clientes** (futuros usuarios del SaaS)
   - Farmacias
   - Tiendas de abarrotes
   - Restaurantes
   - Salones de belleza

2. **Usuarios finales**
   - Dueños de negocio
   - Gerentes
   - Cajeros
   - Personal de inventario

---

## 3. HISTORIAS DE USUARIO POR FASE

### 3.1 Formato de Historia de Usuario

Usaremos el formato estándar:

```
Como [tipo de usuario]
Quiero [realizar alguna acción]
Para [obtener algún beneficio/valor]

Criterios de Aceptación:
- [ ] Criterio 1
- [ ] Criterio 2
- [ ] Criterio 3

Estimación: [puntos de historia]
Prioridad: [Alta/Media/Baja]
```

---

## FASE 1: AUTENTICACIÓN Y SEGURIDAD

### Historia 1.1: Registro de Nuevo Negocio

**ID:** US-001  
**Título:** Registro de nuevo negocio en la plataforma

```
Como dueño de un negocio
Quiero registrar mi empresa en la plataforma
Para comenzar a usar el sistema de inventario y POS

Criterios de Aceptación:
- [ ] El formulario solicita: nombre del negocio, email, contraseña, nombre completo
- [ ] La contraseña debe tener mínimo 8 caracteres con mayúsculas, minúsculas y números
- [ ] El email debe ser único en el sistema
- [ ] Al registrarme, automáticamente se crea mi usuario como "Owner"
- [ ] Recibo un email de verificación
- [ ] Soy redirigido al dashboard con un mensaje de bienvenida
- [ ] Se crea automáticamente mi periodo de prueba de 14 días
- [ ] Puedo ver un wizard de configuración inicial

Reglas de Negocio:
- Slug del negocio se genera automáticamente del nombre (ej: "Farmacia San José" → "farmacia-san-jose")
- Se crea automáticamente la primera sucursal llamada "Principal"
- El usuario owner tiene acceso a todas las funcionalidades

Notas Técnicas:
- Hash de contraseña con bcrypt (12 rounds)
- Validación de email con regex
- Token de verificación JWT con expiración de 24h
```

**Estimación:** 5 puntos  
**Prioridad:** CRÍTICA ⭐⭐⭐  
**Sprint:** 1

---

### Historia 1.2: Inicio de Sesión

**ID:** US-002  
**Título:** Iniciar sesión en la plataforma

```
Como usuario registrado
Quiero iniciar sesión en la plataforma
Para acceder a mi cuenta y usar el sistema

Criterios de Aceptación:
- [ ] Puedo ingresar email y contraseña
- [ ] Si las credenciales son correctas, ingreso al dashboard
- [ ] Si las credenciales son incorrectas, veo un mensaje de error
- [ ] Después de 5 intentos fallidos, mi cuenta se bloquea por 30 minutos
- [ ] Puedo hacer clic en "¿Olvidaste tu contraseña?"
- [ ] Puedo ver/ocultar mi contraseña con un botón
- [ ] Si mi cuenta está bloqueada, veo un mensaje indicándolo
- [ ] El sistema recuerda mi sesión (checkbox "Recordarme")

Reglas de Negocio:
- Access token válido por 15 minutos
- Refresh token válido por 7 días
- Si selecciono "Recordarme", el refresh token dura 30 días
- Después de 30 minutos de inactividad, se cierra la sesión automáticamente

Notas Técnicas:
- JWT con RS256
- Access token en memoria (no en localStorage)
- Refresh token en httpOnly cookie
- Rate limiting: máximo 5 intentos por IP cada 15 minutos
```

**Estimación:** 3 puntos  
**Prioridad:** CRÍTICA ⭐⭐⭐  
**Sprint:** 1

---

### Historia 1.3: Recuperación de Contraseña

**ID:** US-003  
**Título:** Recuperar contraseña olvidada

```
Como usuario que olvidó su contraseña
Quiero poder recuperarla
Para poder acceder nuevamente a mi cuenta

Criterios de Aceptación:
- [ ] Ingreso mi email en el formulario
- [ ] Recibo un email con un link para restablecer contraseña
- [ ] El link me lleva a un formulario para crear nueva contraseña
- [ ] La nueva contraseña debe cumplir requisitos de seguridad
- [ ] Debo confirmar la nueva contraseña (escribirla dos veces)
- [ ] Si las contraseñas no coinciden, veo un error
- [ ] Al cambiar la contraseña exitosamente, todas mis sesiones activas se cierran
- [ ] Veo un mensaje de éxito y puedo hacer login con la nueva contraseña
- [ ] El token expira después de 1 hora

Reglas de Negocio:
- El token solo puede usarse una vez
- Si ya se usó el token, mostrar error
- El email debe existir en el sistema
- Si el email no existe, mostrar el mismo mensaje de éxito (por seguridad)

Notas Técnicas:
- Token aleatorio de 32 caracteres
- Guardar hash del token en la BD
- Email usando servicio de terceros (SendGrid/AWS SES)
```

**Estimación:** 3 puntos  
**Prioridad:** ALTA ⭐⭐  
**Sprint:** 1

---

### Historia 1.4: Cambiar Contraseña (Usuario Autenticado)

**ID:** US-004  
**Título:** Cambiar mi contraseña desde la configuración

```
Como usuario autenticado
Quiero cambiar mi contraseña
Para mantener mi cuenta segura

Criterios de Aceptación:
- [ ] Puedo acceder a "Configuración de cuenta"
- [ ] Veo un formulario con: contraseña actual, nueva contraseña, confirmar nueva contraseña
- [ ] Debo ingresar correctamente mi contraseña actual
- [ ] La nueva contraseña debe cumplir requisitos de seguridad
- [ ] Veo indicadores de fortaleza de contraseña (débil/media/fuerte)
- [ ] Al cambiar exitosamente, veo un mensaje de confirmación
- [ ] Todas mis otras sesiones activas se cierran (excepto la actual)
- [ ] Recibo un email notificándome del cambio

Reglas de Negocio:
- La nueva contraseña no puede ser igual a las últimas 3 contraseñas
- Si detectamos actividad sospechosa, solicitamos verificación adicional

Notas Técnicas:
- Guardar histórico de últimas 3 contraseñas hasheadas
```

**Estimación:** 2 puntos  
**Prioridad:** MEDIA ⭐  
**Sprint:** 1

---

### Historia 1.5: Gestión de Sesiones Activas

**ID:** US-005  
**Título:** Ver y cerrar mis sesiones activas

```
Como usuario autenticado
Quiero ver todas mis sesiones activas
Para poder cerrar sesiones que no reconozco

Criterios de Aceptación:
- [ ] Puedo ver una lista de mis sesiones activas
- [ ] Cada sesión muestra: dispositivo, navegador, ubicación aproximada, última actividad
- [ ] La sesión actual está marcada claramente
- [ ] Puedo cerrar cualquier sesión (excepto la actual) con un botón
- [ ] Puedo cerrar todas las sesiones excepto la actual
- [ ] Al cerrar una sesión, el usuario debe hacer login nuevamente en ese dispositivo
- [ ] Veo un mensaje de confirmación antes de cerrar sesiones

Reglas de Negocio:
- Las sesiones inactivas por más de 7 días se cierran automáticamente
- Máximo 5 sesiones activas simultáneas por usuario

Notas Técnicas:
- Usar IP para determinar ubicación aproximada (GeoIP)
- User agent para identificar dispositivo y navegador
```

**Estimación:** 3 puntos  
**Prioridad:** MEDIA ⭐  
**Sprint:** 1

---

### Historia 1.6: Bloqueo de Cuenta por Intentos Fallidos

**ID:** US-006  
**Título:** Sistema de protección contra fuerza bruta

```
Como administrador del sistema
Quiero que las cuentas se bloqueen después de intentos fallidos
Para proteger el sistema contra ataques de fuerza bruta

Criterios de Aceptación:
- [ ] Después de 5 intentos fallidos de login, la cuenta se bloquea por 30 minutos
- [ ] El usuario ve un mensaje claro indicando el bloqueo y el tiempo restante
- [ ] El usuario puede desbloquear su cuenta mediante el link de "Olvidé mi contraseña"
- [ ] Los intentos fallidos se resetean después de un login exitoso
- [ ] Los intentos fallidos expiran después de 15 minutos sin actividad
- [ ] Se envía un email al usuario notificando el bloqueo
- [ ] Los super admins pueden desbloquear cuentas manualmente

Reglas de Negocio:
- Contar intentos por email, no por IP (para evitar bloqueos en redes compartidas)
- Si hay 3 bloqueos en 24 horas, el bloqueo dura 24 horas

Notas Técnicas:
- Registrar todos los intentos en `failed_login_attempts`
- Trigger en la BD para bloquear automáticamente
```

**Estimación:** 3 puntos  
**Prioridad:** ALTA ⭐⭐  
**Sprint:** 1

---

### Historia 1.7: Verificación de Email

**ID:** US-007  
**Título:** Verificar email del usuario

```
Como nuevo usuario registrado
Quiero verificar mi email
Para activar completamente mi cuenta

Criterios de Aceptación:
- [ ] Recibo un email con un link de verificación al registrarme
- [ ] Al hacer clic en el link, mi email se marca como verificado
- [ ] Veo un mensaje de confirmación
- [ ] Soy redirigido al dashboard
- [ ] Si el token expiró (24h), puedo solicitar un nuevo email
- [ ] El botón "Reenviar email de verificación" está visible en el dashboard
- [ ] Solo puedo solicitar un nuevo email cada 5 minutos

Reglas de Negocio:
- Los usuarios no verificados tienen acceso limitado (solo pueden ver el dashboard y configuración)
- Después de 7 días sin verificar, se envía un recordatorio
- Después de 30 días sin verificar, la cuenta se marca para eliminación

Notas Técnicas:
- Token JWT con expiración de 24 horas
- Campo `email_verified` en tabla users
```

**Estimación:** 2 puntos  
**Prioridad:** MEDIA ⭐  
**Sprint:** 1

---

### Historia 1.8: Auto-logout por Inactividad

**ID:** US-008  
**Título:** Cerrar sesión automáticamente por inactividad

```
Como usuario del sistema
Quiero que mi sesión se cierre automáticamente si estoy inactivo
Para mantener la seguridad de mi cuenta

Criterios de Aceptación:
- [ ] Después de 30 minutos sin actividad, se cierra mi sesión
- [ ] Veo una advertencia 2 minutos antes del cierre (modal)
- [ ] Puedo hacer clic en "Continuar activo" para extender la sesión
- [ ] Si no hago clic, la sesión se cierra automáticamente
- [ ] Al cerrar, soy redirigido a la página de login
- [ ] Veo un mensaje indicando que la sesión expiró por inactividad
- [ ] Mi trabajo no guardado se pierde (con advertencia previa)

Reglas de Negocio:
- Las acciones que cuentan como "actividad": clicks, teclas presionadas, movimiento del mouse
- El timer se reinicia con cada acción
- Los super admins pueden configurar este tiempo (15, 30, 60 minutos)

Notas Técnicas:
- Implementar en el frontend con JavaScript
- Usar eventos: mousemove, keydown, click, scroll
- Guardar timestamp de última actividad en localStorage
```

**Estimación:** 2 puntos  
**Prioridad:** MEDIA ⭐  
**Sprint:** 1

---

## FASE 2: ORGANIZACIÓN Y ROLES

### Historia 2.1: Crear Sucursal

**ID:** US-009  
**Título:** Registrar una nueva sucursal

```
Como dueño o gerente general del negocio
Quiero registrar nuevas sucursales
Para gestionar múltiples ubicaciones de mi negocio

Criterios de Aceptación:
- [ ] Puedo acceder a "Configuración > Sucursales"
- [ ] Veo un botón "Nueva Sucursal"
- [ ] El formulario solicita: nombre, código, dirección completa, teléfono, email
- [ ] El código debe ser único dentro de mi negocio
- [ ] Puedo marcar una sucursal como "Principal"
- [ ] Solo puede haber una sucursal marcada como principal
- [ ] Puedo activar/desactivar sucursales
- [ ] Las sucursales desactivadas no aparecen en listados activos
- [ ] Veo un mensaje de éxito al crear la sucursal

Reglas de Negocio:
- El código sugerido se genera automáticamente (SUC-001, SUC-002, etc.)
- No puedo eliminar una sucursal que tiene inventario o ventas registradas
- Solo puedo desactivarla
- Mi plan de suscripción limita el número de sucursales

Notas Técnicas:
- Validar contra el límite del plan (subscription_plan.max_branches)
- Al crear la primera sucursal, marcarla automáticamente como principal
```

**Estimación:** 3 puntos  
**Prioridad:** ALTA ⭐⭐  
**Sprint:** 2

---

### Historia 2.2: Crear Usuario

**ID:** US-010  
**Título:** Registrar un nuevo empleado

```
Como dueño o gerente del negocio
Quiero registrar nuevos empleados en el sistema
Para que puedan usar la plataforma según su rol

Criterios de Aceptación:
- [ ] Puedo acceder a "Usuarios > Nuevo Usuario"
- [ ] El formulario solicita: nombre, apellido, email, rol, sucursales asignadas
- [ ] Puedo asignar uno o varios roles al usuario
- [ ] Puedo seleccionar si tiene acceso a todas las sucursales o solo algunas
- [ ] El sistema genera una contraseña temporal automáticamente
- [ ] El nuevo usuario recibe un email con su contraseña temporal
- [ ] Al primer login, el usuario debe cambiar su contraseña
- [ ] Veo al nuevo usuario en la lista de usuarios

Reglas de Negocio:
- El email debe ser único dentro de mi negocio
- No puedo crear más usuarios que el límite de mi plan
- Los roles disponibles dependen de mi jerarquía (no puedo asignar roles superiores al mío)
- Un usuario puede tener múltiples roles en diferentes sucursales

Notas Técnicas:
- Contraseña temporal de 12 caracteres aleatorios
- Campo `password_changed_at` en NULL (para forzar cambio)
- Validar contra subscription_plan.max_users
```

**Estimación:** 5 puntos  
**Prioridad:** ALTA ⭐⭐  
**Sprint:** 2

---

### Historia 2.3: Asignar Roles a Usuario

**ID:** US-011  
**Título:** Gestionar roles y permisos de un usuario

```
Como dueño o gerente del negocio
Quiero asignar o modificar los roles de un empleado
Para controlar qué puede hacer en el sistema

Criterios de Aceptación:
- [ ] Puedo ver la lista de usuarios
- [ ] Puedo hacer clic en "Editar roles" para cada usuario
- [ ] Veo los roles actuales del usuario
- [ ] Puedo agregar nuevos roles
- [ ] Puedo quitar roles existentes
- [ ] Puedo definir el alcance de cada rol (todas las sucursales o específicas)
- [ ] Puedo establecer una fecha de vigencia para el rol
- [ ] Veo una vista previa de los permisos que tendrá el usuario
- [ ] El usuario recibe un email notificando el cambio

Reglas de Negocio:
- No puedo asignar roles superiores a mi propio rol
- No puedo quitarme mis propios roles (para evitar quedar sin acceso)
- Al menos debe haber un usuario Owner activo en el negocio
- Los cambios de roles se aplican inmediatamente

Notas Técnicas:
- Tabla user_roles con campos all_branches y branch_ids
- Campo valid_from y valid_until para vigencia temporal
```

**Estimación:** 5 puntos  
**Prioridad:** ALTA ⭐⭐  
**Sprint:** 2

---

### Historia 2.4: Configuración del Negocio

**ID:** US-012  
**Título:** Configurar opciones generales del negocio

```
Como dueño del negocio
Quiero configurar las opciones generales de mi negocio
Para personalizar el comportamiento del sistema

Criterios de Aceptación:
- [ ] Puedo acceder a "Configuración > General"
- [ ] Puedo seleccionar el tipo de negocio (retail, servicio, alimentos, mixto)
- [ ] Puedo habilitar/deshabilitar módulos (inventario, clientes, citas, etc.)
- [ ] Puedo configurar la tasa de impuesto por defecto
- [ ] Puedo seleccionar si los precios incluyen impuestos
- [ ] Puedo configurar el formato de fecha y hora
- [ ] Puedo configurar la moneda
- [ ] Puedo personalizar el encabezado y pie de página de los tickets
- [ ] Los cambios se guardan automáticamente
- [ ] Veo un mensaje de confirmación al guardar

Reglas de Negocio:
- Los módulos deshabilitados no aparecen en el menú
- Los módulos habilitados pueden requerir configuración adicional
- Algunos módulos son obligatorios (como POS)

Notas Técnicas:
- Tabla tenant_configuration
- Validación de formato de moneda (ISO 4217)
```

**Estimación:** 3 puntos  
**Prioridad:** MEDIA ⭐  
**Sprint:** 2

---

## FASE 3: CATÁLOGO DE PRODUCTOS

### Historia 3.1: Crear Categoría de Productos

**ID:** US-013  
**Título:** Organizar productos en categorías

```
Como usuario con permisos de gestión de productos
Quiero crear categorías para mis productos
Para organizarlos de forma lógica

Criterios de Aceptación:
- [ ] Puedo acceder a "Productos > Categorías"
- [ ] Veo un botón "Nueva Categoría"
- [ ] El formulario solicita: nombre, descripción, categoría padre (opcional)
- [ ] Puedo crear categorías jerárquicas (categorías dentro de categorías)
- [ ] Puedo establecer un orden de visualización
- [ ] Puedo asignar un color y un ícono a cada categoría
- [ ] Puedo activar/desactivar categorías
- [ ] Veo la estructura jerárquica en forma de árbol

Reglas de Negocio:
- Una categoría puede tener múltiples subcategorías
- No puedo eliminar una categoría que tiene productos asignados
- Al desactivar una categoría padre, sus subcategorías también se desactivan
- Máximo 3 niveles de jerarquía

Notas Técnicas:
- Campo parent_id en product_categories
- Generar slug automáticamente del nombre
```

**Estimación:** 3 puntos  
**Prioridad:** MEDIA ⭐  
**Sprint:** 3

---

### Historia 3.2: Crear Producto

**ID:** US-014  
**Título:** Registrar un nuevo producto

```
Como usuario con permisos de gestión de productos
Quiero registrar nuevos productos en el sistema
Para poder venderlos y controlar su inventario

Criterios de Aceptación:
- [ ] Puedo acceder a "Productos > Nuevo Producto"
- [ ] El formulario solicita: nombre, SKU, código de barras, categoría
- [ ] Puedo ingresar precio de venta y precio de costo
- [ ] Puedo seleccionar el tipo de producto (físico, servicio, digital)
- [ ] Puedo configurar si requiere control de inventario
- [ ] Puedo seleccionar la unidad de medida (unidad, kg, litro, etc.)
- [ ] Puedo establecer niveles de stock (mínimo, máximo, punto de reorden)
- [ ] Puedo subir hasta 5 imágenes del producto
- [ ] Puedo agregar una descripción larga
- [ ] El SKU se puede generar automáticamente
- [ ] Veo el producto en la lista después de crearlo

Reglas de Negocio:
- El SKU debe ser único dentro de mi negocio
- El código de barras debe ser único (si se proporciona)
- Los productos de tipo "servicio" no requieren inventario
- El precio de venta debe ser mayor al precio de costo (advertencia, no error)

Notas Técnicas:
- Imágenes se suben a S3/Cloud Storage
- SKU auto-generado: PRD-{timestamp}-{random}
- Validación de código de barras EAN-13/UPC
```

**Estimación:** 5 puntos  
**Prioridad:** ALTA ⭐⭐  
**Sprint:** 3

---

### Historia 3.3: Búsqueda de Productos

**ID:** US-015  
**Título:** Buscar productos rápidamente

```
Como usuario del sistema
Quiero buscar productos rápidamente
Para encontrar información o realizar ventas

Criterios de Aceptación:
- [ ] Hay una barra de búsqueda visible en la interfaz
- [ ] Puedo buscar por nombre, SKU o código de barras
- [ ] Los resultados se muestran mientras escribo (búsqueda en vivo)
- [ ] Puedo escanear un código de barras con un lector
- [ ] Veo información resumida de cada resultado (imagen, nombre, precio, stock)
- [ ] Puedo hacer clic en un resultado para ver detalles completos
- [ ] Puedo filtrar resultados por categoría, estado, rango de precio
- [ ] La búsqueda es rápida (< 300ms)

Reglas de Negocio:
- La búsqueda solo muestra productos activos (a menos que filtre por inactivos)
- Los productos sin stock muestran una etiqueta "Agotado"
- Solo veo productos de las sucursales a las que tengo acceso

Notas Técnicas:
- Índice full-text en PostgreSQL (pg_trgm)
- Debounce de 300ms en búsqueda en vivo
- Caché de resultados frecuentes (Redis)
```

**Estimación:** 5 puntos  
**Prioridad:** ALTA ⭐⭐  
**Sprint:** 3

---

### Historia 3.4: Precios por Sucursal

**ID:** US-016  
**Título:** Configurar precios diferentes por sucursal

```
Como gerente de sucursal
Quiero establecer precios específicos para mi sucursal
Para ajustar precios según mi mercado local

Criterios de Aceptación:
- [ ] Desde el detalle de un producto, veo la opción "Precios por sucursal"
- [ ] Veo una lista de todas las sucursales con sus precios
- [ ] Si una sucursal no tiene precio específico, usa el precio base
- [ ] Puedo establecer un precio específico para cada sucursal
- [ ] Puedo establecer fechas de vigencia para los precios
- [ ] Puedo ver el historial de cambios de precios
- [ ] Los precios futuros se activan automáticamente en su fecha

Reglas de Negocio:
- Solo puedo modificar precios de las sucursales a las que tengo acceso
- Si hay precios con fechas superpuestas, el más reciente tiene prioridad
- Los cambios de precio no afectan ventas ya realizadas

Notas Técnicas:
- Tabla branch_product_prices
- Validar overlap de fechas
- Job nocturno para activar precios futuros
```

**Estimación:** 5 puntos  
**Prioridad:** MEDIA ⭐  
**Sprint:** 4

---

### Historia 3.5: Importación Masiva de Productos

**ID:** US-017  
**Título:** Importar catálogo desde CSV/Excel

```
Como usuario con permisos de gestión de productos
Quiero importar múltiples productos desde un archivo
Para agilizar la carga inicial del catálogo

Criterios de Aceptación:
- [ ] Puedo acceder a "Productos > Importar"
- [ ] Puedo descargar una plantilla CSV de ejemplo
- [ ] Puedo subir un archivo CSV o Excel
- [ ] El sistema valida el archivo antes de importar
- [ ] Veo un reporte de errores si hay problemas (filas con error)
- [ ] Puedo elegir si quiero actualizar productos existentes o solo crear nuevos
- [ ] Veo un progreso de la importación
- [ ] Al finalizar, veo un resumen: X creados, Y actualizados, Z errores
- [ ] Puedo descargar un archivo con los errores para corregirlos

Reglas de Negocio:
- Campos obligatorios: nombre, SKU, precio
- Si un SKU existe, se actualiza (o se omite, según configuración)
- Máximo 1000 productos por importación
- La importación se procesa en segundo plano (cola)

Notas Técnicas:
- Usar librería pandas (Python) o PapaParse (JS)
- Celery para procesamiento asíncrono
- Validaciones con Zod/Pydantic
```

**Estimación:** 8 puntos  
**Prioridad:** MEDIA ⭐  
**Sprint:** 4

---

## FASE 4: INVENTARIO

### Historia 4.1: Registrar Inventario Inicial

**ID:** US-018  
**Título:** Cargar el stock inicial de productos

```
Como gerente de inventario
Quiero registrar las cantidades iniciales de productos
Para comenzar a controlar el inventario

Criterios de Aceptación:
- [ ] Puedo acceder a "Inventario > Carga Inicial"
- [ ] Veo una lista de todos los productos
- [ ] Puedo ingresar la cantidad inicial de cada producto
- [ ] Puedo especificar el costo unitario
- [ ] Puedo agregar información de lote y fecha de caducidad (si aplica)
- [ ] Puedo importar el inventario inicial desde CSV
- [ ] Al guardar, se crea el registro en `inventory`
- [ ] Se genera automáticamente un movimiento de tipo "initial"
- [ ] Solo puedo hacer carga inicial una vez por producto/sucursal

Reglas de Negocio:
- Solo productos con `requires_inventory = true` necesitan carga inicial
- Solo puedo cargar inventario de mi sucursal (o todas si tengo permiso)
- La carga inicial no se puede editar después (solo ajustes posteriores)

Notas Técnicas:
- Insert en `inventory` con cantidad inicial
- Insert en `inventory_movements` con type='initial'
```

**Estimación:** 5 puntos  
**Prioridad:** ALTA ⭐⭐  
**Sprint:** 4

---

### Historia 4.2: Ver Estado del Inventario

**ID:** US-019  
**Título:** Consultar stock actual de productos

```
Como usuario del sistema
Quiero ver el estado actual del inventario
Para saber qué productos tengo disponibles

Criterios de Aceptación:
- [ ] Puedo acceder a "Inventario > Ver Stock"
- [ ] Veo una tabla con: producto, sucursal, cantidad, disponible, reservado
- [ ] Puedo filtrar por sucursal, categoría, estado de stock
- [ ] Veo indicadores visuales: rojo (agotado), amarillo (bajo), verde (suficiente)
- [ ] Puedo buscar productos específicos
- [ ] Puedo exportar el reporte a Excel/PDF
- [ ] Veo la fecha de último movimiento
- [ ] Puedo hacer clic en un producto para ver su historial

Reglas de Negocio:
- "Agotado" = cantidad <= 0
- "Bajo" = cantidad <= punto de reorden
- "Suficiente" = cantidad > punto de reorden
- Solo veo inventario de sucursales a las que tengo acceso

Notas Técnicas:
- View v_products_with_stock
- Paginación de resultados (50 por página)
- Caché de 5 minutos para reportes
```

**Estimación:** 3 puntos  
**Prioridad:** ALTA ⭐⭐  
**Sprint:** 4

---

### Historia 4.3: Ajuste Manual de Inventario

**ID:** US-020  
**Título:** Corregir cantidades de inventario

```
Como gerente de inventario
Quiero ajustar manualmente las cantidades de productos
Para corregir diferencias por conteos físicos o errores

Criterios de Aceptación:
- [ ] Desde el detalle de inventario, veo botón "Ajustar"
- [ ] Puedo ingresar la nueva cantidad o la diferencia (+/-)
- [ ] Debo especificar el motivo del ajuste (ej: conteo físico, daño, robo)
- [ ] Puedo agregar notas adicionales
- [ ] El sistema calcula automáticamente la diferencia
- [ ] Veo un resumen antes de confirmar
- [ ] Al confirmar, se actualiza el inventario
- [ ] Se crea un movimiento de tipo "adjustment"
- [ ] Veo el ajuste reflejado inmediatamente

Reglas de Negocio:
- Los ajustes requieren permiso especial (inventory:adjust)
- Ajustes grandes (>20% del stock) requieren autorización de gerente
- Se envía notificación al gerente cuando hay ajustes significativos
- Se registra quién hizo el ajuste y cuándo

Notas Técnicas:
- Update en tabla inventory
- Insert en inventory_movements con type='adjustment'
- Campo created_by para auditoría
```

**Estimación:** 3 puntos  
**Prioridad:** ALTA ⭐⭐  
**Sprint:** 4

---

### Historia 4.4: Crear Transferencia entre Sucursales

**ID:** US-021  
**Título:** Transferir productos de una sucursal a otra

```
Como gerente de sucursal
Quiero transferir productos a otra sucursal
Para redistribuir el inventario según la demanda

Criterios de Aceptación:
- [ ] Puedo acceder a "Inventario > Nueva Transferencia"
- [ ] Selecciono sucursal origen y destino
- [ ] Agrego productos con sus cantidades
- [ ] Veo el stock disponible de cada producto
- [ ] No puedo transferir más de lo disponible
- [ ] Puedo especificar el motivo de la transferencia
- [ ] Se genera un número de transferencia automático
- [ ] La transferencia inicia en estado "pendiente"
- [ ] Veo el detalle completo de la transferencia

Reglas de Negocio:
- Solo puedo crear transferencias desde sucursales a las que tengo acceso
- La transferencia no afecta el inventario hasta ser completada
- Se notifica a la sucursal destino sobre la transferencia pendiente

Notas Técnicas:
- Insert en tabla transfers (status='pending')
- Insert en transfer_items
- Número auto-generado: TRF-{year}{month}-{consecutive}
```

**Estimación:** 5 puntos  
**Prioridad:** MEDIA ⭐  
**Sprint:** 5

---

### Historia 4.5: Aprobar y Completar Transferencia

**ID:** US-022  
**Título:** Flujo completo de transferencia

```
Como gerente de las sucursales involucradas
Quiero aprobar y completar transferencias
Para mover físicamente el inventario

Criterios de Aceptación:
- [ ] Veo las transferencias en diferentes estados (pendiente, aprobada, en tránsito, completada)
- [ ] Puedo aprobar una transferencia pendiente (sucursal origen)
- [ ] Al aprobar, el estado cambia a "aprobada"
- [ ] Puedo marcar como "en tránsito" cuando se envía
- [ ] Puedo registrar quién envió y cuándo
- [ ] Al recibir (sucursal destino), confirmo las cantidades recibidas
- [ ] Puedo reportar diferencias (enviado vs recibido)
- [ ] Al completar, el inventario se actualiza automáticamente en ambas sucursales
- [ ] Se crean movimientos de inventario en ambas sucursales

Reglas de Negocio:
- Solo el gerente de origen puede aprobar
- Solo el gerente de destino puede completar
- El inventario se descuenta de origen al completar (no al crear)
- El inventario se aumenta en destino al completar
- Si hay diferencias, se registran como ajustes

Notas Técnicas:
- Trigger o función para actualizar inventory al completar
- Insert múltiples en inventory_movements (uno por sucursal)
- Estados: pending → approved → in_transit → completed
```

**Estimación:** 8 puntos  
**Prioridad:** MEDIA ⭐  
**Sprint:** 5

---

### Historia 4.6: Historial de Movimientos

**ID:** US-023  
**Título:** Ver historial de movimientos de un producto

```
Como gerente de inventario
Quiero ver el historial completo de movimientos de un producto
Para auditar y entender el flujo de inventario

Criterios de Aceptación:
- [ ] Desde el detalle de un producto, veo pestaña "Historial"
- [ ] Veo todos los movimientos ordenados cronológicamente
- [ ] Cada movimiento muestra: tipo, cantidad, fecha, usuario, cantidad antes/después
- [ ] Puedo filtrar por tipo de movimiento (compra, venta, ajuste, transferencia)
- [ ] Puedo filtrar por rango de fechas
- [ ] Puedo ver detalles adicionales al hacer clic en un movimiento
- [ ] Para ventas, puedo ver el número de venta
- [ ] Para transferencias, puedo ver el número de transferencia
- [ ] Puedo exportar el historial a Excel

Reglas de Negocio:
- Solo veo movimientos de sucursales a las que tengo acceso
- Los movimientos nunca se eliminan (auditoría)
- El historial incluye quién hizo cada cambio

Notas Técnicas:
- Query a tabla inventory_movements
- Incluir joins a sales, transfers según reference_type
- Paginación (100 movimientos por página)
```

**Estimación:** 3 puntos  
**Prioridad:** MEDIA ⭐  
**Sprint:** 5

---

## FASE 5: CLIENTES

### Historia 5.1: Registrar Cliente

**ID:** US-024  
**Título:** Dar de alta un nuevo cliente

```
Como cajero o vendedor
Quiero registrar nuevos clientes
Para poder asociarlos a ventas y ofrecerles beneficios

Criterios de Aceptación:
- [ ] Puedo acceder a "Clientes > Nuevo Cliente"
- [ ] El formulario solicita: nombre, apellido, email, teléfono
- [ ] Puedo agregar dirección completa (opcional)
- [ ] Puedo agregar información fiscal (RFC, razón social) (opcional)
- [ ] Se genera automáticamente un número de cliente
- [ ] Puedo ver el cliente registrado en la lista
- [ ] El cliente inicia con 0 puntos de lealtad
- [ ] El cliente inicia en nivel "Regular"

Reglas de Negocio:
- El email debe ser único dentro de mi negocio
- El teléfono debe ser único dentro de mi negocio
- Al menos nombre y teléfono son obligatorios
- El número de cliente se genera automáticamente (CLI-{consecutive})

Notas Técnicas:
- Validación de email con regex
- Validación de teléfono (formato internacional)
- Número de cliente: CLI-{year}-{consecutive:06d}
```

**Estimación:** 3 puntos  
**Prioridad:** MEDIA ⭐  
**Sprint:** 5

---

### Historia 5.2: Buscar Cliente Rápidamente

**ID:** US-025  
**Título:** Búsqueda rápida de clientes

```
Como cajero
Quiero buscar clientes rápidamente durante una venta
Para asociar la venta al cliente correcto

Criterios de Aceptación:
- [ ] En el POS, hay un campo de búsqueda de clientes
- [ ] Puedo buscar por nombre, teléfono o número de cliente
- [ ] Los resultados se muestran mientras escribo
- [ ] Veo información resumida: nombre, teléfono, puntos
- [ ] Puedo seleccionar un cliente con un clic
- [ ] Si no encuentro al cliente, puedo crear uno rápido (solo nombre y teléfono)
- [ ] La búsqueda es rápida (< 300ms)

Reglas de Negocio:
- Solo veo clientes activos
- Los clientes más frecuentes aparecen primero
- La creación rápida tiene campos mínimos

Notas Técnicas:
- Índice en nombre, email, teléfono
- Búsqueda fuzzy con pg_trgm
- Debounce de 300ms
```

**Estimación:** 3 puntos  
**Prioridad:** ALTA ⭐⭐  
**Sprint:** 5

---

### Historia 5.3: Programa de Lealtad

**ID:** US-026  
**Título:** Acumular y canjear puntos de lealtad

```
Como cliente
Quiero acumular puntos con mis compras
Para obtener descuentos y beneficios

Criterios de Aceptación:
- [ ] Por cada $10 gastados, acumulo 1 punto
- [ ] Veo mis puntos actuales en el ticket
- [ ] El cajero puede ver mis puntos al seleccionarme
- [ ] Puedo canjear 100 puntos por $10 de descuento
- [ ] El cajero puede aplicar el descuento por puntos
- [ ] Los puntos se descuentan automáticamente al aplicar descuento
- [ ] Si no completo la compra, los puntos no se acumulan
- [ ] Puedo cambiar de nivel según mis puntos (Regular, Silver, Gold, Platinum)

Reglas de Negocio:
- Niveles: Regular (0-499), Silver (500-999), Gold (1000-1999), Platinum (2000+)
- Los puntos no expiran
- Solo acumulo puntos en compras completadas (no canceladas)
- El descuento por puntos no genera más puntos

Notas Técnicas:
- Campos loyalty_points y loyalty_tier en customers
- Actualizar puntos al completar venta (trigger o backend)
- Validar que tenga suficientes puntos antes de canjear
```

**Estimación:** 5 puntos  
**Prioridad:** BAJA  
**Sprint:** 6

---

## FASE 6: PUNTO DE VENTA (POS)

### Historia 6.1: Abrir Sesión de Caja

**ID:** US-027  
**Título:** Iniciar turno de cajero

```
Como cajero
Quiero abrir mi sesión de caja al iniciar mi turno
Para comenzar a registrar ventas

Criterios de Aceptación:
- [ ] Al entrar al POS, veo un botón "Abrir Caja"
- [ ] Debo ingresar el monto de efectivo inicial
- [ ] El sistema genera un número de sesión automático
- [ ] Puedo ver mi nombre y la sucursal en la interfaz
- [ ] La sesión queda en estado "abierta"
- [ ] Solo puedo tener una sesión abierta a la vez
- [ ] No puedo cerrar el POS sin cerrar la sesión

Reglas de Negocio:
- Solo usuarios con permiso `pos_sessions:open` pueden abrir caja
- No puedo abrir una nueva sesión si ya tengo una abierta
- El efectivo inicial sugerido es el cierre de la sesión anterior
- Cada cajero maneja su propia sesión

Notas Técnicas:
- Insert en pos_sessions con status='open'
- Validar que no tenga sesión abierta: WHERE user_id = X AND status = 'open'
- Número de sesión: SES-{branch_code}-{date}-{consecutive}
```

**Estimación:** 3 puntos  
**Prioridad:** CRÍTICA ⭐⭐⭐  
**Sprint:** 6

---

### Historia 6.2: Registrar Venta en POS

**ID:** US-028  
**Título:** Realizar una venta completa

```
Como cajero
Quiero registrar una venta de productos
Para cobrarle al cliente

Criterios de Aceptación:
- [ ] Puedo buscar productos por nombre, SKU o escanear código de barras
- [ ] Al seleccionar un producto, se agrega al carrito de venta
- [ ] Veo: producto, cantidad, precio unitario, subtotal
- [ ] Puedo modificar la cantidad de cada producto
- [ ] Puedo eliminar productos del carrito
- [ ] Veo el subtotal, impuestos, total en tiempo real
- [ ] Puedo aplicar un descuento general (% o monto fijo)
- [ ] Puedo asociar un cliente a la venta (opcional)
- [ ] Puedo agregar notas a la venta
- [ ] Al confirmar, paso a la pantalla de pago

Reglas de Negocio:
- Solo puedo vender productos con stock disponible
- Si no hay stock suficiente, veo una advertencia
- Los productos inactivos no aparecen en búsqueda
- El descuento requiere autorización si es mayor al 10%
- El precio mostrado es el de mi sucursal (o el base si no hay específico)

Notas Técnicas:
- Estado de carrito en frontend (Zustand/Redux)
- Validación de stock en tiempo real
- Calcular impuestos según configuración del negocio
```

**Estimación:** 8 puntos  
**Prioridad:** CRÍTICA ⭐⭐⭐  
**Sprint:** 6

---

### Historia 6.3: Procesar Pago

**ID:** US-029  
**Título:** Cobrar al cliente

```
Como cajero
Quiero procesar el pago del cliente
Para completar la venta

Criterios de Aceptación:
- [ ] Veo el total a pagar claramente
- [ ] Puedo seleccionar método de pago: efectivo, tarjeta débito, tarjeta crédito, transferencia
- [ ] Para efectivo: ingreso el monto recibido y veo el cambio calculado
- [ ] Para tarjeta: ingreso los últimos 4 dígitos y código de autorización
- [ ] Puedo dividir el pago (ej: $50 efectivo + $50 tarjeta)
- [ ] Al completar el pago, se genera el ticket
- [ ] Se imprime automáticamente el ticket (si está configurado)
- [ ] El inventario se descuenta automáticamente
- [ ] Veo un mensaje de "Venta completada"
- [ ] El carrito se limpia para la siguiente venta

Reglas de Negocio:
- La suma de pagos debe ser igual o mayor al total
- Si paga de más en efectivo, calculo el cambio
- Para otros métodos, no hay cambio
- El ticket muestra el número de venta y código QR
- Los puntos de lealtad se acumulan automáticamente (si hay cliente)

Notas Técnicas:
- Insert en tabla sales (status='completed')
- Insert múltiples en sale_items
- Insert en payments (uno o varios)
- Trigger automático para actualizar inventory
- Generar PDF del ticket
```

**Estimación:** 8 puntos  
**Prioridad:** CRÍTICA ⭐⭐⭐  
**Sprint:** 6-7

---

### Historia 6.4: Cancelar Venta

**ID:** US-030  
**Título:** Anular una venta realizada

```
Como gerente o supervisor
Quiero cancelar una venta ya registrada
Para corregir errores o atender devoluciones

Criterios de Aceptación:
- [ ] Puedo buscar ventas por número o fecha
- [ ] Veo el detalle completo de la venta
- [ ] Veo un botón "Cancelar Venta"
- [ ] Debo especificar el motivo de cancelación
- [ ] Veo un resumen de lo que se revertirá (inventario, puntos, etc.)
- [ ] Debo confirmar la cancelación
- [ ] El inventario se regresa automáticamente
- [ ] Los puntos de lealtad se revierten (si aplica)
- [ ] Si hubo pagos con tarjeta, se marca para reembolso
- [ ] La venta queda marcada como "cancelada" (no se elimina)

Reglas de Negocio:
- Solo usuarios con permiso `sales:cancel` pueden cancelar
- No puedo cancelar ventas de más de 30 días
- Las ventas canceladas no se pueden reactivar
- El efectivo no se devuelve automáticamente (se hace aparte)
- Se envía notificación al gerente

Notas Técnicas:
- Update en sales: status='cancelled', cancelled_at, cancelled_by
- Insert en inventory_movements con type='return'
- Update en inventory para regresar cantidades
- Update en customers para revertir puntos
```

**Estimación:** 5 puntos  
**Prioridad:** ALTA ⭐⭐  
**Sprint:** 7

---

### Historia 6.5: Movimientos de Efectivo

**ID:** US-031  
**Título:** Registrar retiros y depósitos de efectivo

```
Como cajero
Quiero registrar cuando saco o ingreso efectivo a la caja
Para mantener el control del efectivo

Criterios de Aceptación:
- [ ] Desde el POS, puedo acceder a "Movimientos de Efectivo"
- [ ] Puedo registrar "Retiro" o "Entrada"
- [ ] Debo ingresar el monto
- [ ] Debo especificar el motivo (depósito al banco, cambio de billetes, etc.)
- [ ] Puedo agregar notas adicionales
- [ ] Los retiros grandes requieren autorización de gerente
- [ ] Veo un histórico de movimientos de mi sesión
- [ ] El movimiento se refleja en el cierre de caja

Reglas de Negocio:
- Retiros mayores a $500 requieren autorización
- No puedo retirar más efectivo del que tengo en caja
- Los movimientos quedan asociados a mi sesión
- Se notifica al gerente de retiros grandes

Notas Técnicas:
- Insert en cash_movements
- Campo authorized_by para retiros grandes
- Validar contra el efectivo disponible en sesión
```

**Estimación:** 3 puntos  
**Prioridad:** MEDIA ⭐  
**Sprint:** 7

---

### Historia 6.6: Cerrar Sesión de Caja

**ID:** US-032  
**Título:** Cerrar turno y hacer arqueo

```
Como cajero
Quiero cerrar mi sesión de caja al terminar mi turno
Para entregar el efectivo y cuadrar mis ventas

Criterios de Aceptación:
- [ ] Al hacer clic en "Cerrar Caja", veo un resumen de mi sesión
- [ ] Veo: efectivo inicial, total de ventas, retiros, depósitos, efectivo esperado
- [ ] Debo contar el efectivo real en caja
- [ ] Ingreso el monto de efectivo real
- [ ] El sistema calcula la diferencia (sobrante o faltante)
- [ ] Si hay diferencia > $20, debo justificarla
- [ ] Puedo agregar notas de cierre
- [ ] Al confirmar, la sesión queda cerrada
- [ ] Se genera un reporte de cierre imprimible
- [ ] No puedo abrir una nueva sesión sin cerrar la actual

Reglas de Negocio:
- Diferencias > $50 requieren autorización de gerente
- Las diferencias se reportan automáticamente
- Diferencias frecuentes generan alertas
- No puedo cerrar si hay una venta en proceso

Notas Técnicas:
- Update en pos_sessions: status='closed', actual_cash, cash_difference, closed_at
- Calcular expected_cash = opening_cash + efectivo_ventas + entradas - salidas
- cash_difference = actual_cash - expected_cash
```

**Estimación:** 5 puntos  
**Prioridad:** CRÍTICA ⭐⭐⭐  
**Sprint:** 7

---

## FASE 7: REPORTES

### Historia 7.1: Reporte de Ventas Diarias

**ID:** US-033  
**Título:** Ver ventas del día

```
Como gerente
Quiero ver un resumen de las ventas del día
Para monitorear el desempeño

Criterios de Aceptación:
- [ ] Puedo acceder a "Reportes > Ventas del Día"
- [ ] Veo: total vendido, número de transacciones, ticket promedio
- [ ] Veo desglose por forma de pago
- [ ] Veo ventas por hora (gráfica)
- [ ] Veo productos más vendidos del día
- [ ] Veo ventas por cajero
- [ ] Puedo filtrar por sucursal
- [ ] Puedo exportar a Excel o PDF
- [ ] Los datos se actualizan automáticamente

Reglas de Negocio:
- "Día" se considera de apertura a cierre de negocio (no calendario)
- Solo veo sucursales a las que tengo acceso
- Los montos son en la moneda configurada

Notas Técnicas:
- Query a sales con agregaciones
- Caché de 5 minutos
- Gráficas con Chart.js o Recharts
```

**Estimación:** 5 puntos  
**Prioridad:** MEDIA ⭐  
**Sprint:** 8

---

### Historia 7.2: Reporte de Inventario Bajo

**ID:** US-034  
**Título:** Alertas de productos con stock bajo

```
Como gerente de inventario
Quiero ver qué productos están por agotarse
Para hacer pedidos a tiempo

Criterios de Aceptación:
- [ ] Puedo acceder a "Reportes > Stock Bajo"
- [ ] Veo productos donde cantidad <= punto de reorden
- [ ] Veo: producto, stock actual, punto de reorden, última venta
- [ ] Puedo filtrar por categoría y sucursal
- [ ] Puedo marcar productos para pedido
- [ ] Puedo generar una orden de compra
- [ ] Puedo exportar la lista
- [ ] Veo indicador de urgencia (días de inventario restantes)

Reglas de Negocio:
- Cálculo de días de inventario = stock_actual / promedio_ventas_diarias
- Si días < 7, es urgente
- Se envía reporte automático cada lunes por email

Notas Técnicas:
- Query a inventory con join a productos
- Calcular promedio de ventas de últimos 30 días
- View pre-calculada para performance
```

**Estimación:** 5 puntos  
**Prioridad:** MEDIA ⭐  
**Sprint:** 8

---

### Historia 7.3: Auditoría de Acciones

**ID:** US-035  
**Título:** Revisar el log de auditoría

```
Como dueño o gerente general
Quiero ver todas las acciones realizadas en el sistema
Para auditar y detectar anomalías

Criterios de Aceptación:
- [ ] Puedo acceder a "Reportes > Auditoría"
- [ ] Veo todas las acciones importantes: crear, editar, eliminar
- [ ] Veo: usuario, acción, recurso, fecha, IP, cambios realizados
- [ ] Puedo filtrar por usuario, tipo de acción, fecha
- [ ] Puedo buscar por recurso específico (ej: venta #123)
- [ ] Veo los valores antes y después de cada cambio
- [ ] Puedo exportar el log de auditoría
- [ ] El log no se puede modificar ni eliminar

Reglas de Negocio:
- Se registran acciones de: ventas, inventario, usuarios, productos, configuración
- Los logs se mantienen por 2 años
- Solo usuarios con permiso especial pueden ver auditoría completa

Notas Técnicas:
- Tabla audit_logs
- Particionamiento por fecha para performance
- Índices en user_id, action, resource_type, created_at
```

**Estimación:** 5 puntos  
**Prioridad:** MEDIA ⭐  
**Sprint:** 8

---

## FASE 8: FUNCIONALIDADES AVANZADAS

### Historia 8.1: Campos Personalizados

**ID:** US-036  
**Título:** Agregar campos personalizados a entidades

```
Como dueño del negocio
Quiero agregar campos personalizados a productos o clientes
Para capturar información específica de mi industria

Criterios de Aceptación:
- [ ] Puedo acceder a "Configuración > Campos Personalizados"
- [ ] Puedo crear campos para: productos, clientes, ventas
- [ ] Puedo definir: nombre, etiqueta, tipo (texto, número, fecha, lista)
- [ ] Para campos tipo lista, puedo definir las opciones
- [ ] Puedo marcar campos como obligatorios
- [ ] Los campos aparecen en los formularios correspondientes
- [ ] Puedo reordenar los campos
- [ ] Puedo desactivar campos sin eliminarlos
- [ ] Los valores se guardan correctamente

Reglas de Negocio:
- Máximo 10 campos personalizados por entidad
- Los campos no se pueden eliminar si tienen datos
- Los nombres de campos deben ser únicos por entidad

Notas Técnicas:
- Tablas custom_fields y custom_field_values
- Validación dinámica en frontend según field_type
```

**Estimación:** 8 puntos  
**Prioridad:** BAJA  
**Sprint:** 9

---

### Historia 8.2: Gestión de Suscripciones

**ID:** US-037  
**Título:** Cambiar plan de suscripción

```
Como dueño del negocio
Quiero cambiar mi plan de suscripción
Para ajustar funcionalidades y límites según mis necesidades

Criterios de Aceptación:
- [ ] Puedo ver mi plan actual y sus beneficios
- [ ] Veo los planes disponibles con sus características
- [ ] Puedo comparar planes lado a lado
- [ ] Puedo solicitar cambio a plan superior (upgrade)
- [ ] Puedo solicitar cambio a plan inferior (downgrade)
- [ ] Para upgrade, el cambio es inmediato
- [ ] Para downgrade, el cambio aplica al final del periodo actual
- [ ] Veo el costo prorrateado si aplica
- [ ] Recibo confirmación por email

Reglas de Negocio:
- Upgrade: cambio inmediato, pago prorrateado
- Downgrade: cambio al final del periodo, sin reembolso
- Si mi uso excede el nuevo plan, debo ajustar antes de downgrade
- Período de prueba solo una vez por negocio

Notas Técnicas:
- Tablas subscription_plans y subscriptions
- Cálculo de prorrateo según días restantes
- Validar límites contra uso actual antes de downgrade
```

**Estimación:** 8 puntos  
**Prioridad:** BAJA  
**Sprint:** 9

---

## 4. CASOS DE USO DETALLADOS

### 4.1 Formato de Caso de Uso

```
**Caso de Uso:** [Nombre del caso de uso]
**ID:** CU-XXX
**Actor Principal:** [Usuario]
**Objetivo:** [Lo que se quiere lograr]

**Precondiciones:**
- [Condición 1]
- [Condición 2]

**Flujo Principal:**
1. [Paso 1]
2. [Paso 2]
...

**Flujos Alternativos:**
- [Alternativa A]
- [Alternativa B]

**Postcondiciones:**
- [Estado del sistema después]

**Excepciones:**
- [Excepción 1]
- [Excepción 2]
```

---

### Caso de Uso 1: Realizar una Venta Completa

**ID:** CU-001  
**Actor Principal:** Cajero  
**Objetivo:** Registrar una venta de productos y cobrar al cliente

**Precondiciones:**
- El cajero tiene una sesión de caja abierta
- Hay productos en el sistema con stock disponible
- El cajero tiene permisos de `sales:create`

**Flujo Principal:**

1. El cajero escanea el código de barras del primer producto
2. El sistema busca el producto y lo muestra
3. El sistema agrega el producto al carrito con cantidad 1
4. El cajero repite los pasos 1-3 para cada producto
5. El cajero modifica cantidades si es necesario
6. El sistema calcula subtotal, impuestos y total en tiempo real
7. El cajero hace clic en "Cobrar"
8. El sistema muestra la pantalla de pago con el total
9. El cajero selecciona "Efectivo" como método de pago
10. El cajero ingresa el monto recibido
11. El sistema calcula y muestra el cambio
12. El cajero confirma el pago
13. El sistema:
    - Crea el registro de venta
    - Descuenta el inventario automáticamente
    - Genera el número de ticket
    - Imprime el ticket
    - Limpia el carrito
14. El cajero entrega el ticket y el cambio al cliente

**Flujos Alternativos:**

**A1. Cliente con programa de lealtad (después del paso 6):**
- 6a. El cajero busca y selecciona al cliente
- 6b. El sistema muestra los puntos actuales del cliente
- 6c. El cajero continúa con el paso 7
- 6d. Al completar, el sistema acumula puntos automáticamente

**A2. Aplicar descuento (después del paso 6):**
- 6a. El cajero hace clic en "Aplicar descuento"
- 6b. El cajero ingresa el porcentaje o monto fijo
- 6c. Si el descuento > 10%, el sistema solicita autorización
- 6d. El gerente ingresa su PIN para autorizar
- 6e. El sistema aplica el descuento y recalcula el total

**A3. Pago mixto (en el paso 9):**
- 9a. El cajero selecciona "Efectivo"
- 9b. El cajero ingresa $50.00
- 9c. El cajero hace clic en "Agregar otro pago"
- 9d. El cajero selecciona "Tarjeta de crédito"
- 9e. El cajero ingresa los últimos 4 dígitos y autorización
- 9f. El sistema valida que la suma sea >= al total
- 9g. El cajero confirma

**A4. Cliente paga con monto exacto (en el paso 10):**
- 10a. El cliente da el monto exacto
- 10b. El cajero hace clic en "Monto exacto"
- 10c. El sistema marca cambio = $0.00
- 10d. El cajero confirma

**Postcondiciones:**
- Se crea un registro en `sales` con status='completed'
- Se crean registros en `sale_items` para cada producto
- Se crean registros en `payments` para cada forma de pago
- Se actualizan las cantidades en `inventory`
- Se crean registros en `inventory_movements`
- Si hay cliente, se actualizan sus `loyalty_points` y estadísticas
- Se actualiza el `total_sales` de la `pos_session`
- El ticket queda disponible para reimpresión

**Excepciones:**

**E1. Producto sin stock suficiente (en paso 3):**
- El sistema muestra: "Stock insuficiente. Disponible: X unidades"
- El cajero puede agregar solo la cantidad disponible o cancelar

**E2. Producto inactivo (en paso 2):**
- El sistema muestra: "Producto inactivo. No se puede vender"
- El cajero debe buscar otro producto

**E3. Sesión de caja no abierta (en paso 1):**
- El sistema redirige al cajero a "Abrir caja"
- El cajero debe abrir sesión antes de continuar

**E4. Error de conexión (en cualquier paso):**
- El sistema muestra: "Error de conexión. Reintentando..."
- Si no recupera la conexión en 10s, guarda la venta en caché local
- Al recuperar conexión, sincroniza automáticamente

---

### Caso de Uso 2: Transferir Productos entre Sucursales

**ID:** CU-002  
**Actor Principal:** Gerente de Sucursal  
**Objetivo:** Mover productos de una sucursal a otra

**Precondiciones:**
- El usuario tiene permiso `inventory:transfer`
- Hay al menos 2 sucursales activas
- Hay productos con stock disponible en la sucursal origen

**Flujo Principal:**

1. El gerente navega a "Inventario > Transferencias"
2. El gerente hace clic en "Nueva Transferencia"
3. El sistema muestra el formulario de transferencia
4. El gerente selecciona la sucursal origen
5. El gerente selecciona la sucursal destino
6. El gerente busca el primer producto a transferir
7. El sistema muestra el stock disponible en origen
8. El gerente ingresa la cantidad a transferir
9. El sistema valida que hay stock suficiente
10. El gerente repite pasos 6-9 para más productos
11. El gerente ingresa el motivo de la transferencia
12. El gerente hace clic en "Crear Transferencia"
13. El sistema:
    - Genera un número de transferencia (TRF-XXXX)
    - Crea el registro en estado "pendiente"
    - Envía notificación a la sucursal destino
14. El sistema muestra el detalle de la transferencia creada

**--- Días después (Aprobación y Envío) ---**

15. El gerente de la sucursal origen abre la transferencia
16. El gerente verifica los productos
17. El gerente hace clic en "Aprobar"
18. El sistema cambia el estado a "aprobada"
19. El gerente físicamente prepara los productos
20. El gerente hace clic en "Marcar como Enviada"
21. El gerente confirma quién envía
22. El sistema cambia el estado a "en_tránsito"
23. El sistema envía notificación de envío

**--- Al recibir en sucursal destino ---**

24. El gerente de destino abre la transferencia
25. El gerente recibe físicamente los productos
26. El gerente verifica las cantidades recibidas
27. Para cada producto, ingresa la cantidad real recibida
28. Si hay diferencias, las registra como notas
29. El gerente hace clic en "Completar Transferencia"
30. El sistema:
    - Descuenta inventario de sucursal origen
    - Aumenta inventario de sucursal destino
    - Crea movimientos de tipo "transfer_out" en origen
    - Crea movimientos de tipo "transfer_in" en destino
    - Cambia estado a "completed"
    - Si hay diferencias, crea ajustes automáticos
31. El sistema muestra mensaje de confirmación

**Flujos Alternativos:**

**A1. Cancelar transferencia pendiente (después del paso 14):**
- 14a. El gerente hace clic en "Cancelar Transferencia"
- 14b. El sistema solicita confirmación
- 14c. El gerente confirma
- 14d. El sistema cambia estado a "cancelled"
- 14e. No se afecta el inventario

**A2. Diferencias al recibir (en el paso 27):**
- 27a. Se solicitaron 20 unidades
- 27b. Se recibieron 18 unidades (2 se rompieron)
- 27c. El gerente ingresa 18 en "Cantidad recibida"
- 27d. El gerente agrega nota: "2 unidades rotas en tránsito"
- 27e. Al completar, el sistema:
  - Descuenta 20 de origen (lo que se envió)
  - Aumenta 18 en destino (lo que se recibió)
  - Crea ajuste de -2 en origen (pérdida en tránsito)

**Postcondiciones:**
- Estado final: "completed"
- Inventario actualizado en ambas sucursales
- Movimientos registrados en `inventory_movements`
- Historial completo de la transferencia disponible
- Notificaciones enviadas a ambos gerentes

**Excepciones:**

**E1. Stock insuficiente (en paso 9):**
- El sistema muestra: "Stock insuficiente. Disponible: X"
- El gerente puede ajustar la cantidad o remover el producto

**E2. Misma sucursal origen y destino (en paso 5):**
- El sistema muestra: "No puedes transferir a la misma sucursal"
- El gerente debe seleccionar otra sucursal

**E3. Sin permisos para aprobar (en paso 17):**
- El sistema muestra: "No tienes permisos para aprobar esta transferencia"
- Solo gerentes de la sucursal origen pueden aprobar

---

## 5. PRÁCTICAS DE XP APLICADAS

### 5.1 Test-Driven Development (TDD)

**Ciclo Red-Green-Refactor:**

```
1. RED: Escribir un test que falla
2. GREEN: Escribir el código mínimo para que pase
3. REFACTOR: Mejorar el código sin cambiar funcionalidad
```

**Ejemplo - Historia US-002 (Login):**

```python
# tests/test_auth.py

def test_login_with_valid_credentials():
    """Test: Usuario puede iniciar sesión con credenciales válidas"""
    # ARRANGE
    user = create_test_user(email='test@example.com', password='Password123')
    
    # ACT
    response = client.post('/api/auth/login', json={
        'email': 'test@example.com',
        'password': 'Password123'
    })
    
    # ASSERT
    assert response.status_code == 200
    assert 'access_token' in response.json()
    assert 'refresh_token' in response.json()

def test_login_with_invalid_password():
    """Test: Login falla con contraseña incorrecta"""
    # ARRANGE
    user = create_test_user(email='test@example.com', password='Password123')
    
    # ACT
    response = client.post('/api/auth/login', json={
        'email': 'test@example.com',
        'password': 'WrongPassword'
    })
    
    # ASSERT
    assert response.status_code == 401
    assert response.json()['error'] == 'Invalid credentials'

def test_account_locks_after_5_failed_attempts():
    """Test: Cuenta se bloquea después de 5 intentos fallidos"""
    # ARRANGE
    user = create_test_user(email='test@example.com')
    
    # ACT - 5 intentos fallidos
    for i in range(5):
        client.post('/api/auth/login', json={
            'email': 'test@example.com',
            'password': 'WrongPassword'
        })
    
    # ASSERT - Intento 6 debe estar bloqueado
    response = client.post('/api/auth/login', json={
        'email': 'test@example.com',
        'password': 'Password123'  # incluso con contraseña correcta
    })
    assert response.status_code == 423  # Locked
    assert 'locked' in response.json()['error'].lower()
```

**Tests por Historia de Usuario:**

Cada historia debe tener AL MENOS:
- ✅ 1 test del happy path (flujo exitoso)
- ✅ 2-3 tests de casos alternativos
- ✅ 2-3 tests de excepciones/errores

---

### 5.2 Pair Programming

**Roles en Pair Programming:**

**Driver (El que escribe):**
- Escribe el código
- Explica lo que está haciendo
- Implementa las ideas del Navigator

**Navigator (El que guía):**
- Piensa en el diseño general
- Revisa el código en tiempo real
- Sugiere mejoras y detecta errores
- Piensa en edge cases

**Rotación:**
- Cambiar roles cada 25 minutos (técnica Pomodoro)
- Después de completar una función o test

**Cuándo aplicarlo:**

✅ **SÍ usar Pair Programming para:**
- Funcionalidades críticas (autenticación, pagos, inventario)
- Código complejo o nuevo
- Refactoring importante
- Cuando hay mucha incertidumbre
- Onboarding de nuevos miembros

❌ **NO necesario para:**
- Tests unitarios simples
- Actualizaciones de estilos CSS
- Configuración de herramientas
- Tareas repetitivas

---

### 5.3 Continuous Integration (CI/CD)

**Pipeline de CI/CD:**

```yaml
# .github/workflows/ci.yml

name: CI/CD Pipeline

on:
  push:
    branches: [ main, develop ]
  pull_request:
    branches: [ main, develop ]

jobs:
  backend-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      
      - name: Setup Python
        uses: actions/setup-python@v2
        with:
          python-version: '3.11'
      
      - name: Install dependencies
        run: |
          cd backend
          pip install -r requirements.txt
      
      - name: Run tests
        run: |
          cd backend
          pytest --cov=./ --cov-report=xml
      
      - name: Check test coverage
        run: |
          if [ $(coverage report | grep TOTAL | awk '{print $4}' | sed 's/%//') -lt 80 ]; then
            echo "Coverage below 80%"
            exit 1
          fi
  
  frontend-tests:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v2
      
      - name: Setup Node
        uses: actions/setup-node@v2
        with:
          node-version: '18'
      
      - name: Install dependencies
        run: |
          cd frontend
          npm install
      
      - name: Run tests
        run: |
          cd frontend
          npm test -- --coverage
      
      - name: Lint
        run: |
          cd frontend
          npm run lint
  
  deploy-staging:
    needs: [backend-tests, frontend-tests]
    if: github.ref == 'refs/heads/develop'
    runs-on: ubuntu-latest
    steps:
      - name: Deploy to staging
        run: |
          echo "Deploying to staging..."
          # Comandos de deploy
```

**Reglas de CI/CD:**

1. ✅ **Todos los tests deben pasar** antes de merge
2. ✅ **Coverage mínimo de 80%**
3. ✅ **Linting sin errores**
4. ✅ **Build exitoso**
5. ✅ **Deploy automático a staging** en cada merge a `develop`
6. ✅ **Deploy a producción** requiere aprobación manual

---

### 5.4 Small Releases (Entregas Pequeñas)

**Estrategia de Releases:**

```
Sprint 1 (2 semanas) → Release 0.1.0
  ✅ Registro y Login funcionando
  ✅ Gestión básica de usuarios
  ✅ Deploy a staging

Sprint 2 (2 semanas) → Release 0.2.0
  ✅ Multi-sucursal
  ✅ Roles y permisos
  ✅ Deploy a staging

Sprint 3 (2 semanas) → Release 0.3.0
  ✅ Catálogo de productos
  ✅ Deploy a staging

Sprint 4 (2 semanas) → Release 1.0.0 (MVP)
  ✅ Inventario básico
  ✅ Deploy a producción (beta cerrada)
```

**Beneficios:**
- ✅ Feedback rápido del cliente
- ✅ Detección temprana de bugs
- ✅ Menor riesgo por entrega
- ✅ Motivación del equipo (ver progreso tangible)

---

### 5.5 Refactoring Continuo

**Cuándo refactorizar:**

✅ **Inmediatamente si encuentras:**
- Código duplicado (DRY violation)
- Funciones muy largas (>50 líneas)
- Complejidad ciclomática alta
- Nombres poco claros
- God objects (clases que hacen demasiado)

**Regla de oro:**
> "Deja el código más limpio de como lo encontraste"

**Ejemplo de Refactoring:**

```python
# ❌ ANTES - Código duplicado
def calculate_sale_total(sale):
    subtotal = sum(item.price * item.quantity for item in sale.items)
    tax = subtotal * 0.16
    discount = subtotal * (sale.discount_percent / 100)
    total = subtotal + tax - discount
    return total

def calculate_invoice_total(invoice):
    subtotal = sum(item.price * item.quantity for item in invoice.items)
    tax = subtotal * 0.16
    discount = subtotal * (invoice.discount_percent / 100)
    total = subtotal + tax - discount
    return total

# ✅ DESPUÉS - Refactorizado (DRY)
def calculate_total(items, discount_percent, tax_rate=0.16):
    """Calcula el total con impuestos y descuentos"""
    subtotal = sum(item.price * item.quantity for item in items)
    tax = subtotal * tax_rate
    discount = subtotal * (discount_percent / 100)
    return subtotal + tax - discount

def calculate_sale_total(sale):
    return calculate_total(sale.items, sale.discount_percent)

def calculate_invoice_total(invoice):
    return calculate_total(invoice.items, invoice.discount_percent)
```

---

### 5.6 Coding Standards

**Backend (Python/Django):**

```python
# Seguir PEP 8
# Usar type hints
# Docstrings en funciones públicas
# Imports ordenados con isort
# Formateo con Black
# Linting con Pylint/Flake8

# Ejemplo de código bien formateado:
from decimal import Decimal
from typing import List, Optional
from datetime import datetime

from django.db import models

def calculate_discount(
    subtotal: Decimal,
    discount_type: str,
    discount_value: Decimal,
) -> Decimal:
    """
    Calcula el monto de descuento.
    
    Args:
        subtotal: Monto base sin descuentos
        discount_type: 'percentage' o 'fixed'
        discount_value: Valor del descuento
        
    Returns:
        Monto del descuento calculado
        
    Raises:
        ValueError: Si el discount_type es inválido
    """
    if discount_type == 'percentage':
        return subtotal * (discount_value / 100)
    elif discount_type == 'fixed':
        return min(discount_value, subtotal)
    else:
        raise ValueError(f"Invalid discount_type: {discount_type}")
```

**Frontend (React/TypeScript):**

```typescript
// Seguir guía de estilo de Airbnb
// Usar TypeScript estricto
// Componentes funcionales con hooks
// Props con interfaces
// Formateo con Prettier
// Linting con ESLint

// Ejemplo de componente bien formateado:
interface ProductCardProps {
  product: Product;
  onAddToCart: (productId: string, quantity: number) => void;
  inStock: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onAddToCart,
  inStock,
}) => {
  const [quantity, setQuantity] = useState(1);

  const handleAddToCart = () => {
    onAddToCart(product.id, quantity);
  };

  return (
    <div className="product-card">
      <img src={product.imageUrl} alt={product.name} />
      <h3>{product.name}</h3>
      <p className="price">${product.price.toFixed(2)}</p>
      {inStock ? (
        <button onClick={handleAddToCart}>Agregar al carrito</button>
      ) : (
        <span className="out-of-stock">Agotado</span>
      )}
    </div>
  );
};
```

---

## 6. ESTIMACIONES Y PLANNING

### 6.1 Story Points

Usaremos la **secuencia de Fibonacci** para estimar: 1, 2, 3, 5, 8, 13, 21

**Referencia de estimación:**

| Puntos | Complejidad | Tiempo aproximado | Ejemplo |
|--------|-------------|-------------------|---------|
| 1 | Trivial | 1-2 horas | Cambiar texto de un botón |
| 2 | Simple | 2-4 horas | Formulario simple con validación |
| 3 | Moderada | 4-8 horas | CRUD básico de una entidad |
| 5 | Compleja | 1-2 días | Autenticación con JWT |
| 8 | Muy compleja | 2-3 días | Sistema de POS completo |
| 13 | Épica pequeña | 3-5 días | Módulo de inventario |
| 21 | Épica | 1-2 semanas | Fase completa |

**Criterios para estimar:**

1. **Complejidad técnica** - ¿Qué tan difícil es?
2. **Incertidumbre** - ¿Qué tan claro está?
3. **Esfuerzo** - ¿Cuánto trabajo requiere?
4. **Riesgos** - ¿Qué puede salir mal?

---

### 6.2 Planning Game

**Planning Meeting (Inicio de Sprint):**

**Duración:** 2 horas

**Agenda:**
1. **Review de objetivos** (10 min)
   - ¿Qué se completó en el sprint anterior?
   - ¿Qué quedó pendiente?

2. **Presentación de historias** (30 min)
   - Product Owner presenta historias priorizadas
   - Se aclaran dudas

3. **Estimación con Planning Poker** (60 min)
   - Cada historia se estima individualmente
   - Se discuten las diferencias
   - Se llega a consenso

4. **Commitment** (20 min)
   - Se seleccionan historias para el sprint
   - Velocity promedio: 30-40 puntos por sprint

**Planning Poker:**

```
1. Product Owner lee la historia
2. Desarrolladores hacen preguntas
3. Cada uno elige su estimación (sin mostrar)
4. Todos revelan al mismo tiempo
5. Si hay diferencias >3 puntos, discutir
6. Re-estimar hasta consenso
```

---

### 6.3 Velocity y Capacidad

**Velocity Tracking:**

| Sprint | Puntos Comprometidos | Puntos Completados | Velocity |
|--------|----------------------|--------------------|----------|
| 1 | 35 | 28 | 28 |
| 2 | 32 | 30 | 29 (promedio) |
| 3 | 35 | 33 | 30.3 (promedio) |
| 4 | 38 | 35 | 31.5 (promedio) |

**Usando Velocity para Planning:**

- Sprint nuevo: usar velocity promedio de últimos 3 sprints
- Si velocity = 30, comprometer ~30-35 puntos
- Dejar buffer del 10-15% para imprevistos

---

## 7. CRITERIOS DE ACEPTACIÓN

### 7.1 Definition of Done (DoD)

Una historia se considera "DONE" cuando:

**Desarrollo:**
- [x] Código implementado según especificaciones
- [x] Tests unitarios escritos y pasando (coverage >80%)
- [x] Tests de integración pasando
- [x] Código revisado (code review)
- [x] Sin bugs críticos o bloqueantes

**Calidad:**
- [x] Linting sin errores
- [x] Sin deuda técnica significativa
- [x] Cumple estándares de código
- [x] Documentación actualizada

**Funcionalidad:**
- [x] Cumple todos los criterios de aceptación
- [x] Probado en ambiente de staging
- [x] Product Owner aprueba la funcionalidad
- [x] UX/UI aprobada

**Deployment:**
- [x] Desplegado en staging
- [x] Smoke tests pasando
- [x] No rompe funcionalidad existente

---

### 7.2 Criterios de Aceptación - Checklist

Cada historia debe tener criterios claros, verificables y testeables:

**✅ BUEN criterio de aceptación:**
```
- [ ] Al hacer clic en "Login", se valida el formulario
- [ ] Si el email está vacío, se muestra error "Email requerido"
- [ ] Si la contraseña tiene <8 caracteres, se muestra error
- [ ] Si las credenciales son correctas, redirigo a dashboard
- [ ] Si las credenciales son incorrectas, muestro "Credenciales inválidas"
```

**❌ MAL criterio de aceptación:**
```
- [ ] El login funciona bien
- [ ] Los errores se muestran
- [ ] El usuario puede iniciar sesión
```

---

## RESUMEN DEL DOCUMENTO

Hemos creado:

✅ **37 Historias de Usuario completas** con:
- Formato estándar (Como... Quiero... Para...)
- Criterios de aceptación claros
- Estimaciones en story points
- Prioridades
- Sprints asignados

✅ **2 Casos de Uso detallados** con:
- Flujos principales y alternativos
- Precondiciones y postcondiciones
- Manejo de excepciones

✅ **Prácticas de XP aplicadas:**
- Test-Driven Development (TDD)
- Pair Programming
- Continuous Integration
- Small Releases
- Refactoring
- Coding Standards

✅ **Planning y Estimaciones:**
- Story Points (Fibonacci)
- Planning Poker
- Velocity tracking
- Definition of Done

---

## PRÓXIMOS PASOS

1. ✅ **Revisar y priorizar historias** con Product Owner (tú)
2. ✅ **Planificar Sprint 1** (Fase 1 completa)
3. ✅ **Escribir tests** para primera historia
4. ✅ **Implementar** siguiendo TDD
5. ✅ **Demo y retrospectiva** cada 2 semanas

¿Quieres que:
1. **Desarrolle más casos de uso** para otras historias?
2. **Cree los tests unitarios** de la Fase 1?
3. **Prepare el Planning del Sprint 1** completo?
4. **Explique alguna práctica de XP** con más detalle?