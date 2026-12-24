/** Credencial pública, exibida na própria tela de login da demo. */
export const admin = { username: 'Admin', password: 'admin123' };

export type Credentials = typeof admin;

/** Chave única de 9 caracteres. O campo Employee Id aceita no máximo 10. */
export function uniqueKey() {
  const time = Date.now().toString(36).slice(-6);
  const random = Math.random().toString(36).slice(2, 5).padEnd(3, '0');
  return time + random;
}

/** Terça-feira e sábado daqui a pelo menos quatro semanas, em formato ISO. */
export function futureDates() {
  const day = new Date();
  day.setUTCDate(day.getUTCDate() + 28 + ((9 - day.getUTCDay()) % 7));
  const plus = (days: number) => new Date(day.getTime() + days * 86_400_000).toISOString().slice(0, 10);
  return { tuesday: plus(0), wednesday: plus(1), nextTuesday: plus(7), saturday: plus(4) };
}

/** Dados fictícios. Todos levam a chave, para a limpeza encontrar o que o teste criou. */
export const buildEmployee = (key: string) => ({ firstName: `QA${key}`, lastName: 'Teste', employeeId: key });
export const buildCredentials = (key: string): Credentials => ({ username: `qa${key}`, password: `Qa!teste${key}1` });
export const buildCandidate = (key: string) => ({ firstName: `QA${key}`, lastName: 'Teste', email: `qa.${key}@example.com` });
