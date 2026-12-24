/** Credencial pública, exibida na própria tela de login da demo. */
export const admin = { username: 'Admin', password: 'admin123' };

export type Credentials = typeof admin;

/** Chave única de 9 caracteres. O campo Employee Id aceita no máximo 10. */
export function uniqueKey() {
  const time = Date.now().toString(36).slice(-6);
  const random = Math.random().toString(36).slice(2, 5).padEnd(3, '0');
  return time + random;
}

/** Dados fictícios. Todos levam a chave, para a limpeza encontrar o que o teste criou. */
export const buildEmployee = (key: string) => ({ firstName: `QA${key}`, lastName: 'Teste', employeeId: key });
export const buildCredentials = (key: string): Credentials => ({ username: `qa${key}`, password: `Qa!teste${key}1` });
export const buildCandidate = (key: string) => ({ firstName: `QA${key}`, lastName: 'Teste', email: `qa.${key}@example.com` });
