export const normalizePhoneInput = (value: string) =>
  value.replace(/\D/g, '').replace(/^91(?=\d{10}$)/, '').slice(0, 10);

export const secondsUntil = (value?: string) =>
  value ? Math.max(0, Math.ceil((new Date(value).getTime() - Date.now()) / 1000)) : 0;
