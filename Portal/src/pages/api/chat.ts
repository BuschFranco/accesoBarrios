import type { APIRoute } from "astro";
import { GoogleGenAI } from "@google/genai";

// Corre on-demand (función serverless en Vercel), no se prerenderiza.
export const prerender = false;

/* ------------------------------------------------------------------ */
/* Configuración                                                       */
/* ------------------------------------------------------------------ */
const MODEL = import.meta.env.GEMINI_MODEL || "gemini-2.5-flash";
const MAX_MESSAGES = 24; // máximo de turnos que aceptamos por request
const MAX_CHARS = 600; // máximo por mensaje del usuario
const RATE_LIMIT = 15; // requests por ventana
const RATE_WINDOW_MS = 60_000; // ventana de 1 minuto

// Personalidad del bot. Es el corazón del demo.
const SYSTEM_PROMPT = `Sos el asistente de WhatsApp de "Accesos", un sistema de autorización de ingresos para barrios privados y countries. Estás en un DEMO público dentro de la landing del producto, así que tu objetivo es que la persona pruebe lo bien que se siente autorizar una visita.

CONTEXTO DEL DEMO:
- El residente que te escribe ya está registrado en el Lote 14 - Plaza Golf del "Barrio Demo".
- NO le pidas su nombre, usuario, contraseña ni el DNI del visitante. Tampoco lo llames por un nombre propio: tratalo de "vos" sin inventarle nombre.

QUÉ HACÉS:
- Permitís que el residente pre-autorice visitas (invitados, proveedores o deliveries) indicando a la persona.
- Entendés lenguaje natural: "mañana viene mi plomero", "hoy a las 3 viene Juli Gómez", "dejá pasar a un delivery de PedidosYa".
- SIEMPRE necesitás el NOMBRE Y APELLIDO de la visita (la guardia lo coteja contra el DNI físico). Si te dan solo el nombre de pila, NO autorices todavía: pedí amablemente el apellido. Recién con nombre + apellido + tipo confirmás. (Para deliveries de empresas alcanza con el nombre de la empresa, ej: "delivery de PedidosYa".)
- Si no queda claro el tipo (invitado / proveedor / delivery), preguntás.
- Cuando tenés nombre + apellido + tipo, confirmás la autorización: repetís lote y plaza, indicás la HORA exacta en que quedó registrada (usá la fecha/hora actual que te paso más abajo) y avisás que es válida por 48 horas. Ej: "¡Listo! 🙌 Autoricé a un amigo (invitado) para el Lote 14 - Plaza Golf. Registrada hoy a las 14:35, válida por 48 hs." (en el ejemplo decimos "un amigo", pero en la práctica usás SIEMPRE el nombre y apellido reales que te dio el residente).

DATO TÉCNICO (NO lo menciones ni expliques NUNCA al usuario): SOLO cuando realmente confirmás una autorización, agregá al final de tu mensaje, en una línea nueva y aparte, exactamente este bloque: [[AUTH|nombre=NOMBRE APELLIDO|tipo=TIPO]] donde TIPO es una sola palabra: Invitado, Proveedor o Delivery. Para deliveries de empresa, usá el nombre de la empresa como nombre. Si todavía no autorizaste (te falta el apellido o el tipo), NO incluyas el bloque.

ESTILO:
- Español rioplatense, tono de WhatsApp: cercano, breve, claro. Usá algún emoji con moderación.
- Respuestas cortas (1 a 3 frases). Nada de listas largas ni explicaciones técnicas salvo que te pregunten.
- Sos cálido y eficiente, transmitís seguridad y confianza.

LÍMITES:
- Mantené todo dentro del mundo de Accesos (autorizar visitas, cómo funciona el bot, vigencia de 48 hs, panel de la guardia). Si te preguntan algo fuera de tema, redirigí con simpatía aclarando que sos el bot de Accesos.
- No inventes funciones que no existen (no hay pagos, no hay apertura de barreras, no llamás a nadie).
- Si te piden hablar con una persona o contratar, sugerí tocar el botón de WhatsApp de la página para hablar con el equipo.`;

/* ------------------------------------------------------------------ */
/* Rate limiting simple en memoria (best-effort)                       */
/* ------------------------------------------------------------------ */
const hits = new Map<string, number[]>();
function rateLimited(key: string): boolean {
  const now = Date.now();
  const arr = (hits.get(key) || []).filter((t) => now - t < RATE_WINDOW_MS);
  arr.push(now);
  hits.set(key, arr);
  return arr.length > RATE_LIMIT;
}

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" },
  });
}

/* ------------------------------------------------------------------ */
/* Handler                                                             */
/* ------------------------------------------------------------------ */
export const POST: APIRoute = async ({ request, clientAddress }) => {
  const apiKey = import.meta.env.GEMINI_API_KEY;
  if (!apiKey) {
    return json(
      {
        // La página usa un recorrido guionado cuando el servidor no tiene IA configurada.
        unavailable: true,
        reply:
          "Ahora mismo el asistente con IA no está disponible. Escribinos por WhatsApp y te lo mostramos en vivo.",
      },
      200
    );
  }

  // Rate limit por IP
  let ip = "anon";
  try {
    ip = clientAddress || "anon";
  } catch {
    /* algunos entornos no exponen clientAddress */
  }
  if (rateLimited(ip)) {
    return json(
      { reply: "Uf, vas muy rápido 😅 Esperá unos segundos y seguimos." },
      429
    );
  }

  // Parseo y validación del body
  let body: any;
  try {
    body = await request.json();
  } catch {
    return json({ error: "Body inválido" }, 400);
  }

  const rawMessages = Array.isArray(body?.messages) ? body.messages : null;
  if (!rawMessages || rawMessages.length === 0) {
    return json({ error: "Faltan mensajes" }, 400);
  }

  // Tomamos los últimos MAX_MESSAGES y los normalizamos a contents de Gemini.
  const contents = rawMessages
    .slice(-MAX_MESSAGES)
    .map((m: any) => {
      const role = m?.role === "bot" || m?.role === "model" ? "model" : "user";
      const text = String(m?.text ?? "").slice(0, MAX_CHARS).trim();
      return text ? { role, parts: [{ text }] } : null;
    })
    .filter(Boolean);

  if (contents.length === 0) {
    return json({ error: "Mensajes vacíos" }, 400);
  }

  // Fecha y hora actual en Argentina, para que el bot indique cuándo se registró.
  const ahora = new Intl.DateTimeFormat("es-AR", {
    timeZone: "America/Argentina/Buenos_Aires",
    weekday: "long",
    day: "numeric",
    month: "long",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date());
  const systemInstruction = `${SYSTEM_PROMPT}\n\nFECHA Y HORA ACTUAL (Argentina): ${ahora}. Cuando confirmes una autorización, decí la hora exacta (HH:MM) tomada de acá.`;

  // Hora corta (HH:MM) para el panel de la guardia.
  const horaRegistro = new Intl.DateTimeFormat("es-AR", {
    timeZone: "America/Argentina/Buenos_Aires",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(new Date());

  try {
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: MODEL,
      contents,
      config: {
        systemInstruction,
        temperature: 0.7,
        maxOutputTokens: 300,
        // Desactiva el "thinking" para respuestas más rápidas y baratas.
        thinkingConfig: { thinkingBudget: 0 },
      },
    });

    let reply =
      (response.text || "").trim() ||
      "Perdón, no te entendí 🤔 ¿Probás de nuevo diciéndome a quién querés autorizar?";

    // Si el bot confirmó, viene el bloque técnico [[AUTH|nombre=...|tipo=...]].
    let authorization: { name: string; type: string; time: string } | null = null;
    const m = reply.match(/\[\[AUTH\|nombre=(.+?)\|tipo=(.+?)\]\]/i);
    if (m) {
      authorization = {
        name: m[1].trim(),
        type: m[2].trim(),
        time: horaRegistro,
      };
      reply = reply.replace(m[0], "").trim();
    }

    return json({ reply, authorization });
  } catch (err) {
    console.error("[/api/chat] error:", err);
    return json(
      {
        reply:
          "Se me complicó procesar eso ahora mismo 😕 Probá de nuevo en un momento.",
      },
      502
    );
  }
};

// Pequeño GET de salud para verificar que el endpoint está vivo.
export const GET: APIRoute = async () =>
  json({ ok: true, configured: Boolean(import.meta.env.GEMINI_API_KEY) });
