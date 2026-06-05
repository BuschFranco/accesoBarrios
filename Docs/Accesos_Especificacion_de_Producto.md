# Especificación de Producto: Sistema Accesos

Este documento define las características operativas, flujos de experiencia de usuario y la lógica de negocio para **Accesos**, una plataforma inteligente de autorización y registro de accesos en barrios privados y countries.

---

## Propuesta de Valor del Producto

Accesos reemplaza el sistema tradicional de llamadas telefónicas y registros manuales en la entrada de los countries por un bot conversacional interactivo y un panel de control integrado.

* **Cero fricción en el ingreso:** El residente pre-autoriza a su visita por WhatsApp en segundos, y el guardia la valida al instante de manera visual en su pantalla.
* **Identificación automática:** No se requieren usuarios ni contraseñas. El bot reconoce al residente por su número de teléfono previamente registrado por la administración del barrio.
* **Control ágil para la guardia:** Para evitar demoras y colas vehiculares, la guardia no realiza ninguna acción manual en la pantalla. Solo utiliza el panel como una referencia visual rápida para validar identidades.
* **Vigencia fija:** Todas las pre-autorizaciones creadas tienen una caducidad automática de 48 horas desde su creación.

---

## Roles de Usuario y Paneles del Sistema

El producto cuenta con tres perfiles de usuario bien definidos:

### 1. Residentes del Barrio
* **Canal de interacción:** Chat de WhatsApp dedicado por country.
* **Acciones principales:** 
  * Crear autorizaciones enviando únicamente el **nombre completo** de la visita por texto (el residente no debe tipear ni solicitar el DNI del visitante).
  * Seleccionar el tipo de visita (Invitado, Proveedor, Delivery).
  * Recibir la confirmación del bot de que la visita quedó autorizada por 48 horas.

### 2. Administración del Barrio (Administrador y Guardia)
* **Canal de interacción:** Panel Web (Next.js) adaptado para pantallas en la caseta de guardia.
* **Acciones de Control (Vista Guardia):**
  * Visualización en tiempo real de la lista de personas autorizadas por lote y sector (plaza).
  * Filtro automático de visitas vigentes (excluyendo aquellas que ya superaron las 48 horas desde su creación).
  * Búsqueda o filtro rápido por Lote/Plaza o Nombre si fuera necesario.
  * Validación visual: El guardia compara el nombre impreso en el DNI físico del visitante con el nombre pre-autorizado en pantalla. No realiza clics de confirmación, firmas ni carga de datos.
* **Acciones de Gestión (Vista Administrador):**
  * Carga inicial y actualización de la base de datos de Residentes y Lotes (importando planillas Excel/CSV provistas por el country directamente a la base de datos).

### 3. Superadmin (Nosotros)
* **Canal de interacción:** Panel de control global del producto.
* **Acciones principales:**
  * Dar de alta nuevos barrios clientes en el sistema.
  * Monitorear suscripciones, planes contratados (Starter / Pro) y estado de actividad de los clientes.
  * Configurar los tokens y números correspondientes para cada bot de country.

---

## Mapa de Funcionamiento del Producto

El siguiente mapa muestra cómo fluyen los datos en la plataforma desde el punto de vista del negocio:

```mermaid
graph TD
    %% Capa 1: Entradas y Usuarios (Top)
    Superadmin[Nosotros: Superadmin]
    Admin_Barrio[Administración del Barrio]
    Excel[Excel/CSV de Residentes]
    Residente[Residentes del Barrio]

    %% Capa 2: Canales e Interfaces
    subgraph Capa_Interfaces [Interfaces y Canales]
        Panel_Super[Panel Superadmin]
        Panel_Admin_Barrio[Panel Administración Barrio]
        WAP[WhatsApp Business API]
    end

    %% Capa 3: Orquestación y Lógica
    subgraph Capa_Logica [Lógica de Negocio y Flujo]
        NextAPI[Next.js API Routes]
        N8N[n8n Workflows]
    end

    %% Capa 4: Persistencia (Bottom)
    BaseDatos[(Base de Datos)]

    %% Conexiones Capa 1 a Capa 2
    Superadmin <-->|Monitorea Suscripciones| Panel_Super
    Admin_Barrio <-->|Consulta Visual de Accesos| Panel_Admin_Barrio
    Residente <-->|Mensajes y Botones| WAP

    %% Conexión de Carga de Datos
    Admin_Barrio -->|Sube / Provee| Excel
    Excel -->|Importación Directa| BaseDatos

    %% Conexiones Capa 2 a Capa 3
    Panel_Super <-->|Llamadas API| NextAPI
    Panel_Admin_Barrio <-->|Llamadas API| NextAPI
    WAP <-->|Webhooks & Mensajes| N8N

    %% Conexiones Capa 3 a Capa 4
    NextAPI <-->|Consulta de Datos| BaseDatos
    N8N <-->|Consulta Teléfono & Guarda Visitas| BaseDatos
```

---

## Flujos de Experiencia de Usuario (User Journeys)

### Flujo de Pre-Autorización (WhatsApp)
1. **Inicio:** El residente envía un mensaje al WhatsApp Bot de su country, por ejemplo: *"Viene Juan Perez"*.
2. **Identificación:** El sistema detecta el número de teléfono remitente y lo valida contra los residentes registrados del barrio.
3. **Confirmación Interactiva:** El bot responde saludando al residente por su nombre, identificando su lote y plaza correspondientes, y le presenta opciones de confirmación:
   * *"Hola Marcos Perez (Lote 14 - Plaza Golf). ¿Confirmás la autorización para Juan Perez por 48 horas? [Sí, confirmar] [No, cancelar]"*.
4. **Registro:** El residente presiona "Sí, confirmar" y el bot guarda la pre-autorización en el sistema con la fecha y hora de creación.

### Flujo de Control en Entrada (100% Visual)
1. **Llegada:** El visitante llega a la guardia del country y presenta su DNI físico.
2. **Verificación:** El guardia mira la pantalla de su panel unificado (organizado por lotes y sectores del barrio).
3. **Validación:** El guardia busca el lote del residente o el nombre del visitante, constata visualmente que figure autorizado "Juan Perez" para el Lote 14, verifica que el nombre coincida con el DNI físico, y le permite el ingreso. 
4. **Cero operaciones:** El guardia no realiza ninguna acción en la tablet/pantalla (no hay clics, no se ingresa texto ni se registra la entrada).

---

## Consideraciones de Producto

### Inteligencia Artificial en el Bot Conversacional

Se considera integrar un modelo de IA dentro del flujo conversacional del bot de WhatsApp. Esto permitiría:

* **Comprensión de lenguaje natural:** El residente podría expresarse con libertad ("mañana viene mi plomero" o "hoy a las 3 viene Juli Gomez") sin depender de comandos o formatos rígidos. El modelo interpreta la intención y extrae los datos relevantes.
* **Gestión de ambigüedades:** Ante mensajes incompletos o confusos, el bot puede hacer preguntas de seguimiento de forma natural, en lugar de devolver errores o rechazar el mensaje.
* **Experiencia más fluida:** La conversación se siente humana y predecible para el residente, reduciendo la fricción y los errores de uso.

Adicionalmente, adoptar un modelo de IA como capa transversal del producto abre la puerta a extender esa capacidad a otros niveles del negocio, como asistencia al administrador del barrio, resúmenes automáticos de actividad, o gestión de consultas frecuentes, sin necesidad de incorporar nueva infraestructura.
# Manual Expiration (Check to Mark Authorization as Vencida)

En la vista **Guardia** del panel de administración ahora se muestra un **checkbox** junto a cada autorización. Al marcarlo, la autorización pasa a estado **Vencida** sin esperar a que la hora de fin transcurra. Este cambio actualiza el campo correspondiente en la base de datos (`estado = 'Vencido'`).

## Actualización del Mapa de Funcionamiento
```mermaid
graph TD
    %% Existing nodes
    Superadmin[Nosotros: Superadmin]
    Admin_Barrio[Administración del Barrio]
    Excel[Excel/CSV de Residentes]
    Residente[Residentes del Barrio]
    Panel_Super[Panel Superadmin]
    Panel_Admin_Barrio[Panel Administración Barrio]
    WAP[WhatsApp Business API]
    NextAPI[Next.js API Routes]
    N8N[n8n Workflows]
    BaseDatos[(Base de Datos)]
    %% New node for manual check
    ManualCheck[Check Manual Vencimiento]
    
    Superadmin <--> |Monitorea Suscripciones| Panel_Super
    Admin_Barrio <--> |Consulta Visual de Accesos| Panel_Admin_Barrio
    Residente <--> |Mensajes y Botones| WAP
    Admin_Barrio -->|Sube / Provee| Excel
    Excel -->|Importación Directa| BaseDatos
    Panel_Super <--> |Llamadas API| NextAPI
    Panel_Admin_Barrio <--> |Llamadas API| NextAPI
    WAP <--> |Webhooks & Mensajes| N8N
    NextAPI <--> |Consulta de Datos| BaseDatos
    N8N <--> |Consulta Teléfono & Guarda Visitas| BaseDatos
    Panel_Admin_Barrio -->|Marca Vencida manualmente| ManualCheck
    ManualCheck -->|Actualiza estado a Vencido| BaseDatos
```
