/**
 * Configuración central de la landing.
 * Editá estos valores para personalizar marca y contacto.
 * Los datos de contacto están como PLACEHOLDERS — reemplazalos por los reales.
 */
export const SITE = {
  name: "Accesos",
  url: "https://accesos.app",
  tagline: "Ingresos autorizados en segundos, sin llamadas.",
};

export const CONTACT = {
  // PLACEHOLDER: número de WhatsApp en formato internacional, solo dígitos.
  whatsapp: "5490000000000",
  whatsappMessage:
    "Hola, quiero conocer Accesos para mi barrio. ¿Me cuentan cómo funciona?",
  email: "hola@accesos.app", // PLACEHOLDER
};

/** URL lista para usar en los CTA de WhatsApp. */
export const WHATSAPP_URL = `https://wa.me/${CONTACT.whatsapp}?text=${encodeURIComponent(
  CONTACT.whatsappMessage
)}`;
