# SAMMY — Seguridad y Privacidad

## Principios Firebase

- Deny by default en Firestore/Storage rules.
- Un usuario solo ve familias donde tiene `caregiverMembership`.
- Permisos por rol (`owner`/`caregiver`/`viewer`) y por permiso
  granular (`docs/DATA_MODEL.md`).
- Nunca confiar en campos enviados por el cliente para decidir
  permisos (ej. no confiar en un `role` embebido en el propio
  documento que el cliente intenta escribir).
- Validar ownership (`familyId`/`babyId`) contra membership real antes
  de permitir lectura/escritura.
- Salud y documentos son más restrictivos que datos de rutina.
- Storage aislado por familia/bebé en el path.
- **Prohibido** cualquier regla `allow read, write: if true`.

Reglas versionadas en `firebase/firestore.rules` y
`firebase/storage.rules`, con tests en `tests/security/` usando
Firebase Emulator cuando esté disponible.

## Autenticación

Email/password + Google Sign-In (si la config de Firebase lo permite),
recuperación de contraseña, sesión persistente, cierre de sesión. La
experiencia demo local (modo desarrollo, sin Firebase ni
`GEMINI_API_KEY` configurados — `ai-service.ts` cae al proveedor mock
automáticamente, ADR-010) no debe bloquearse por falta de credenciales.

## Secretos

- Ninguna API key (Gemini, Firebase Admin) se expone en código de
  cliente. Solo variables `NEXT_PUBLIC_*` (config pública de Firebase
  client SDK) llegan al navegador.
- `.env.example` documenta todas las variables sin valores reales.
- `.env.local` nunca se commitea (ver `.gitignore`).

## Logging (observabilidad segura)

**Nunca loggear**: documentos completos, dosis asociadas a un nombre,
notas médicas, resultados clínicos, contenido de conversación con el
proveedor de IA.

**Sí loggear**: código de error, módulo, request id, proveedor,
timing, estado de sync, metadata técnica anonimizada.

## Auditoría

`auditEvents` registra operaciones críticas: indicación creada/editada,
medicamento confirmado, tratamiento modificado, documento borrado,
permisos cambiados, cuidador agregado/eliminado. Cada evento guarda
usuario, timestamp y acción — nunca el documento/contenido completo.

## Privacidad de datos infantiles/médicos

- Consentimiento explícito antes de procesar documentos con IA.
- Política de privacidad (placeholder editable hasta legal la revise).
- Exportar datos de la familia; eliminar cuenta/familia; eliminar
  documentos individuales; revocar cuidadores; borrar caché local.
- "Dispositivo confiable" como gate antes de persistir información
  sensible offline sin cifrado adicional.
- PIN local opcional en la PWA — sin prometer seguridad biométrica que
  el navegador no puede garantizar realmente.
- Sin analytics invasivos; nunca enviar contenido médico a analytics.
- **Excepción conocida y documentada, no un descuido**: el detector de
  llanto (`src/lib/cry-detection/yamnet-provider.ts`, M9-P1-a) usa
  `@mediapipe/tasks-audio` (Google) para correr YAMNet on-device. El
  audio del micrófono nunca sale del dispositivo, pero la librería sí
  manda a Google métricas anónimas de rendimiento/uso (no el audio, no
  su contenido) sin opción de desactivarlo hoy — decisión consciente
  del usuario del proyecto, comunicada en el texto de consentimiento
  antes de activar el micrófono. Ver `docs/DECISIONS.md` (ADR de esta
  integración) para el detalle completo, incluidas las alternativas
  descartadas.

## Almacenamiento de archivos

`FileStorageProvider` desacoplado: `LocalFileProvider` (desarrollo,
sin dependencia de billing) y `FirebaseStorageProvider` (producción).
Si Storage no está habilitado (requiere plan con facturación), la app
sigue funcionando localmente — nunca bloquear el desarrollo por esto
(registrar como bloqueo externo en `docs/PROGRESS.md`).

## PDFs médicos e IA

Nunca se envían PDFs/imágenes médicos al proveedor de IA directamente
desde el cliente con una key expuesta. Siempre a través de un endpoint
server-side propio que posee la key (`GEMINI_API_KEY`, solo servidor).
