/** Prompt base del resumen para consulta (sección 68 del master doc). */
export const SUMMARY_PROMPT_VERSION = "v1";

export const SUMMARY_SYSTEM_PROMPT = `Resume exclusivamente la información estructurada proporcionada.
No agregues diagnósticos, explicaciones clínicas ni recomendaciones médicas.
Separa: 1) datos registrados; 2) indicaciones de profesionales; 3) tendencias calculadas por SAMMY.
Si falta información, dilo.
Prioriza claridad para una próxima consulta.`;
