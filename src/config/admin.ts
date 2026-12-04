export const ADMIN_EMAILS = [
  'artes.grupoorganico@gmail.com',
  'mavalos622862@gmail.com'
];

export const isAdminEmail = (email?: string | null): boolean => {
  if (!email) return false;
  return ADMIN_EMAILS.includes(email.trim().toLowerCase());
};
