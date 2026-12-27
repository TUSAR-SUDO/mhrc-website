import hospital from '@data/hospital.json';

const DEFAULT_PHONE = hospital.clientConfirm.whatsappNumber.replace(/\D/g, '');

export interface AppointmentInquiry {
  patientName: string;
  mobile: string;
  service?: string;
  doctor?: string;
  preferredDay?: string;
  notes?: string;
}

/** Build a wa.me link with a pre-filled message. */
export function buildWhatsAppUrl(message: string, phoneDigits: string = DEFAULT_PHONE): string {
  return `https://wa.me/${phoneDigits}?text=${encodeURIComponent(message)}`;
}

/** Build a pre-filled appointment inquiry message from the form fields. */
export function buildAppointmentMessage(inquiry: AppointmentInquiry): string {
  const lines = [
    'Appointment Inquiry — Moon Eye Hospital and Research Centre',
    `Patient Name: ${inquiry.patientName}`,
    `Mobile: ${inquiry.mobile}`,
  ];
  if (inquiry.service) lines.push(`Service / Department: ${inquiry.service}`);
  if (inquiry.doctor) lines.push(`Preferred Doctor: ${inquiry.doctor}`);
  if (inquiry.preferredDay) lines.push(`Preferred Day: ${inquiry.preferredDay}`);
  if (inquiry.notes) lines.push(`Notes: ${inquiry.notes}`);
  return lines.join('\n');
}

/** Default inquiry used by the floating WhatsApp buttons. */
export const DEFAULT_WHATSAPP_URL = buildWhatsAppUrl(
  'Hello, I would like to book an OPD appointment at Moon Eye Hospital and Research Centre.',
);

export const DEFAULT_WHATSAPP_NUMBER = DEFAULT_PHONE;
