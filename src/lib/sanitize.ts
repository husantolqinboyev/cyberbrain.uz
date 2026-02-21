// XSS Protection and Input Sanitization utilities

/**
 * Sanitizes a string by escaping HTML special characters
 */
export const escapeHtml = (str: string): string => {
  const htmlEscapes: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#x27;',
    '/': '&#x2F;',
    '`': '&#x60;',
    '=': '&#x3D;',
  };
  
  return str.replace(/[&<>"'`=/]/g, (char) => htmlEscapes[char] || char);
};

/**
 * Removes potentially dangerous characters and scripts
 */
export const sanitizeInput = (input: string): string => {
  if (typeof input !== 'string') return '';
  
  // Remove script tags and their contents
  let sanitized = input.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '');
  
  // Remove event handlers
  sanitized = sanitized.replace(/on\w+\s*=\s*["'][^"']*["']/gi, '');
  sanitized = sanitized.replace(/on\w+\s*=\s*[^\s>]*/gi, '');
  
  // Remove javascript: protocol
  sanitized = sanitized.replace(/javascript:/gi, '');
  
  // Remove data: protocol (except for images we control)
  sanitized = sanitized.replace(/data:(?!image\/)/gi, '');
  
  // Trim whitespace
  sanitized = sanitized.trim();
  
  return sanitized;
};

/**
 * Validates and sanitizes a nickname
 */
export const sanitizeNickname = (nickname: string): { sanitized: string; isValid: boolean; error?: string } => {
  if (!nickname || typeof nickname !== 'string') {
    return { sanitized: '', isValid: false, error: 'Nickname kiritilishi shart' };
  }
  
  const sanitized = sanitizeInput(nickname).substring(0, 20);
  
  if (sanitized.length < 2) {
    return { sanitized, isValid: false, error: 'Nickname kamida 2 ta belgidan iborat bo\'lishi kerak' };
  }
  
  // Only allow alphanumeric, spaces, and some safe characters
  const safeNickname = sanitized.replace(/[^a-zA-Z0-9\s\-_\\u0400-\\u04FF]/g, '');
  
  if (safeNickname.length < 2) {
    return { sanitized: safeNickname, isValid: false, error: 'Nickname faqat harflar va raqamlardan iborat bo\'lishi kerak' };
  }
  
  return { sanitized: safeNickname, isValid: true };
};

/**
 * Validates and sanitizes a PIN code
 */
export const sanitizePin = (pin: string): { sanitized: string; isValid: boolean; error?: string } => {
  if (!pin || typeof pin !== 'string') {
    return { sanitized: '', isValid: false, error: 'PIN kiritilishi shart' };
  }
  
  // Only keep digits
  const sanitized = pin.replace(/\D/g, '').substring(0, 6);
  
  if (sanitized.length !== 6) {
    return { sanitized, isValid: false, error: 'PIN 6 ta raqamdan iborat bo\'lishi kerak' };
  }
  
  return { sanitized, isValid: true };
};

/**
 * Validates and sanitizes question text
 */
export const sanitizeQuestionText = (text: string): string => {
  if (!text || typeof text !== 'string') return '';
  return escapeHtml(sanitizeInput(text)).substring(0, 500);
};

/**
 * Validates and sanitizes option text
 */
export const sanitizeOptionText = (text: string): string => {
  if (!text || typeof text !== 'string') return '';
  return escapeHtml(sanitizeInput(text)).substring(0, 200);
};
