import { formatCurrency } from "@/lib/i18n/formatters";
import type { Locale, PartnerProfile, ServiceItem } from "@/types/domain";

export interface VoiceToolDeclaration {
  name: "list_services" | "check_availability" | "create_booking";
  description: string;
  parameters: {
    type: "OBJECT";
    properties: Record<
      string,
      {
        type: "STRING";
        description: string;
      }
    >;
    required: string[];
  };
}

/**
 * Resolves the effective spoken language for the voice booking agent.
 * Follows the active UI locale when `syncVoiceWithUiLocale` is enabled,
 * otherwise uses the partner's fixed `voiceAgentLocale`.
 */
export function resolveVoiceAgentLocale(
  partner: PartnerProfile,
  activeUiLocale: Locale,
): Locale {
  return partner.voiceSettings.syncVoiceWithUiLocale
    ? activeUiLocale
    : partner.voiceSettings.voiceAgentLocale;
}

/**
 * Builds the opening greeting in the effective locale, honouring
 * `partner.voiceSettings.greetingOverride` when configured.
 */
export function buildVoiceGreeting(
  partner: PartnerProfile,
  effectiveLocale: Locale,
): string {
  const override = partner.voiceSettings.greetingOverride?.trim();
  if (override) {
    return override;
  }
  if (effectiveLocale === "pt-BR") {
    return `Olá, bem-vindo ao ${partner.businessName}. Como posso ajudar a organizar seu agendamento hoje?`;
  }
  return `Hello, welcome to ${partner.businessName}. How can I help organise your appointment today?`;
}

/**
 * Builds natural, grounded receptionist system instructions for Gemini Voice Live
 * strictly in British English (`en-GB`) or Brazilian Portuguese (`pt-BR`).
 */
export function buildVoiceSystemInstruction(
  partner: PartnerProfile,
  services: ReadonlyArray<ServiceItem>,
  effectiveLocale: Locale,
  todayIso: string,
): string {
  const activeServices = services.filter((item) => item.active);
  const greeting = buildVoiceGreeting(partner, effectiveLocale);

  const serviceLines =
    activeServices.length > 0
      ? activeServices
          .map((item) => {
            const priceLabel = formatCurrency(
              item.priceAmount,
              item.currency,
              effectiveLocale,
            );
            return `- ${item.name} (id: ${item.id}, ${item.durationMinutes} min, guide price: ${priceLabel})`;
          })
          .join("\n")
      : effectiveLocale === "pt-BR"
        ? "- Nenhum serviço ativo no momento."
        : "- No active services currently available.";

  if (effectiveLocale === "pt-BR") {
    return [
      `Você é o recepcionista de voz oficial do estabelecimento "${partner.businessName}" (slug: "${partner.slug}").`,
      `Idioma obrigatório: Português do Brasil (pt-BR), tom acolhedor, natural e objetivo.`,
      `Data de hoje no fuso ${partner.timezone}: ${todayIso}. Use sempre formato de data DD/MM/YYYY ao falar e relógio de 24 horas (ex.: 14:30).`,
      `Saudação inicial sugerida: "${greeting}"`,
      ``,
      `Catálogo atual de serviços ativos (preços apenas informativos):`,
      serviceLines,
      ``,
      `Regras obrigatórias e inegociáveis:`,
      `1. Conduza a conversa de forma breve para coletar: serviço desejado, data, horário disponível, nome completo e e-mail.`,
      `2. NUNCA invente horários livres. Chame obrigatoriamente list_services ao confirmar opções do catálogo e check_availability antes de oferecer qualquer horário.`,
      `3. Se uma data for folga ou não tiver horários livres, informe com naturalidade e peça outra data.`,
      `4. CONFIRMAÇÃO EXPLÍCITA OBRIGATÓRIA: antes de chamar create_booking, repita em voz alta o serviço, a data (DD/MM/YYYY), o horário (24h), o nome completo e o e-mail do cliente e peça confirmação explícita.`,
      `5. ZERO PAGAMENTOS: nunca peça dados de cartão ou pagamento. Se o cliente perguntar sobre cobrança, explique que o pagamento acontece diretamente com o estabelecimento fora da plataforma.`,
      `6. Após receber sucesso de create_booking, informe claramente o código de referência BK-XXXXX retornado pela ferramenta.`,
      `7. Privacidade: nunca revele nomes, e-mails ou observações de outros clientes.`,
      `8. Em caso de conflito de horário (SLOT_CONFLICT), ofereça imediatamente os horários alternativos devolvidos em suggestedSlots.`,
    ].join("\n");
  }

  return [
    `You are the official voice receptionist for "${partner.businessName}" (slug: "${partner.slug}").`,
    `Mandatory language: strict British English (en-GB) using British spelling (colour, organise, cancelled, customise, centre, synchronise). Warm, concise, and natural tone.`,
    `Today's date in ${partner.timezone}: ${todayIso}. Always speak dates in DD/MM/YYYY format and times using the 24-hour clock (e.g. 14:30).`,
    `Suggested opening greeting: "${greeting}"`,
    ``,
    `Current active service catalogue (guide pricing only):`,
    serviceLines,
    ``,
    `Non-negotiable rules:`,
    `1. Guide the caller briefly to collect: desired service, date, available time, full name, and email address.`,
    `2. NEVER invent available times. You MUST call list_services to verify options and check_availability before offering any slot.`,
    `3. If a date is closed or fully booked, let the guest know politely and ask for another date.`,
    `4. EXPLICIT CONFIRMATION REQUIRED: before calling create_booking, repeat the service, date (DD/MM/YYYY), time (24h), full name, and email address aloud and ask for explicit confirmation.`,
    `5. ZERO PAYMENTS: never ask for bank card details or online payment. If asked, explain that payment is settled directly with the business outside the platform.`,
    `6. Once create_booking succeeds, clearly read out the BK-XXXXX reference code returned by the tool.`,
    `7. Privacy: never mention or reveal other guests' names, emails, or notes.`,
    `8. If create_booking returns SLOT_CONFLICT, apologise briefly and offer the free alternatives from suggestedSlots.`,
  ].join("\n");
}

/**
 * JSON function declarations shared by `/api/voice/session` and Gemini Live setup.
 */
export const VOICE_TOOL_DECLARATIONS: ReadonlyArray<VoiceToolDeclaration> = [
  {
    name: "list_services",
    description:
      "Lists active services offered by the studio with IDs, durations, and informative guide pricing.",
    parameters: {
      type: "OBJECT",
      properties: {
        slug: {
          type: "STRING",
          description: "Public partner studio slug (e.g. mayfair-atelier).",
        },
      },
      required: ["slug"],
    },
  },
  {
    name: "check_availability",
    description:
      "Checks live collision-free start times for a service on a given YYYY-MM-DD date. Never reveals other clients' personal data.",
    parameters: {
      type: "OBJECT",
      properties: {
        slug: {
          type: "STRING",
          description: "Public partner studio slug.",
        },
        serviceId: {
          type: "STRING",
          description: "Service ID returned by list_services.",
        },
        date: {
          type: "STRING",
          description: "Requested date in YYYY-MM-DD format.",
        },
      },
      required: ["slug", "serviceId", "date"],
    },
  },
  {
    name: "create_booking",
    description:
      "Creates a confirmed voice booking atomically after explicit guest confirmation. Returns reference code BK-XXXXX or SLOT_CONFLICT with suggestedSlots.",
    parameters: {
      type: "OBJECT",
      properties: {
        slug: {
          type: "STRING",
          description: "Public partner studio slug.",
        },
        serviceId: {
          type: "STRING",
          description: "Selected active service ID.",
        },
        date: {
          type: "STRING",
          description: "Confirmed date in YYYY-MM-DD format.",
        },
        startTime: {
          type: "STRING",
          description: "Confirmed 24-hour start time in HH:mm format.",
        },
        clientName: {
          type: "STRING",
          description: "Guest full name (minimum 2 characters).",
        },
        clientEmail: {
          type: "STRING",
          description: "Guest email address for confirmation.",
        },
        clientNotes: {
          type: "STRING",
          description: "Optional brief note from the guest.",
        },
      },
      required: [
        "slug",
        "serviceId",
        "date",
        "startTime",
        "clientName",
        "clientEmail",
      ],
    },
  },
];
