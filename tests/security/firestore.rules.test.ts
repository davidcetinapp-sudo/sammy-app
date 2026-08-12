import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import {
  assertFails,
  assertSucceeds,
  initializeTestEnvironment,
  type RulesTestEnvironment,
} from "@firebase/rules-unit-testing";
import {
  collection,
  doc,
  getDoc,
  getDocs,
  query,
  setDoc,
  deleteDoc,
  where,
} from "firebase/firestore";
import { afterAll, beforeAll, beforeEach, describe, it } from "vitest";

/**
 * Prueba `firebase/firestore.rules` contra el Firebase Emulator
 * (docs/SECURITY.md, M11). Requiere el emulador de Firestore, que a
 * su vez requiere un runtime de Java — no disponible en este entorno
 * de desarrollo (`java` no está instalado, ver docs/PROGRESS.md
 * "Bloqueos externos"). El archivo queda listo para correr en
 * cualquier entorno con Java + `firebase emulators:start
 * --only firestore` sin cambiar nada — se salta automáticamente
 * (`describe.skip`) si el emulador no responde, en vez de fallar el
 * quality gate por un bloqueo externo.
 *
 * Para correrlo de verdad: `npm run test:security` (una vez agregado
 * el script) con el emulador activo en background.
 */

const PROJECT_ID = "sammy-rules-test";
const FIRESTORE_HOST = "127.0.0.1";
const FIRESTORE_PORT = 8080;

async function emulatorIsRunning(): Promise<boolean> {
  try {
    const res = await fetch(`http://${FIRESTORE_HOST}:${FIRESTORE_PORT}/`);
    return res.status < 500;
  } catch {
    return false;
  }
}

const available = await emulatorIsRunning();

describe.skipIf(!available)("firestore.rules", () => {
  let env: RulesTestEnvironment;

  const FAMILY_ID = "fam_1";
  const OWNER_UID = "owner_uid";
  const OTHER_UID = "other_uid";

  beforeAll(async () => {
    env = await initializeTestEnvironment({
      projectId: PROJECT_ID,
      firestore: {
        rules: readFileSync(
          resolve(import.meta.dirname, "../../firebase/firestore.rules"),
          "utf8",
        ),
        host: FIRESTORE_HOST,
        port: FIRESTORE_PORT,
      },
    });
  });

  afterAll(async () => {
    await env.cleanup();
  });

  beforeEach(async () => {
    await env.clearFirestore();
    // Sembrar datos con reglas desactivadas (contexto admin).
    await env.withSecurityRulesDisabled(async (context) => {
      const db = context.firestore();
      await setDoc(doc(db, "families", FAMILY_ID), {
        createdBy: OWNER_UID,
        name: "Familia Demo",
      });
      await setDoc(doc(db, "caregivers", `${FAMILY_ID}_${OWNER_UID}`), {
        familyId: FAMILY_ID,
        userId: OWNER_UID,
        role: "owner",
        permissions: {
          routine: true,
          growth: true,
          health: true,
          documents: true,
          treatments: true,
          settings: true,
        },
      });
    });
  });

  it("denies a signed-out user from reading a family", async () => {
    const unauth = env.unauthenticatedContext();
    await assertFails(getDoc(doc(unauth.firestore(), "families", FAMILY_ID)));
  });

  it("allows the owner to read their own family", async () => {
    const owner = env.authenticatedContext(OWNER_UID);
    await assertSucceeds(getDoc(doc(owner.firestore(), "families", FAMILY_ID)));
  });

  it("denies a non-member from reading the family", async () => {
    const stranger = env.authenticatedContext(OTHER_UID);
    await assertFails(getDoc(doc(stranger.firestore(), "families", FAMILY_ID)));
  });

  it("denies a non-member from creating a caregiver record for themselves in someone else's family", async () => {
    const stranger = env.authenticatedContext(OTHER_UID);
    await assertFails(
      setDoc(doc(stranger.firestore(), "caregivers", `${FAMILY_ID}_${OTHER_UID}`), {
        familyId: FAMILY_ID,
        userId: OTHER_UID,
        role: "owner", // intento de auto-asignarse owner sin invitación
        permissions: {
          routine: true,
          growth: true,
          health: true,
          documents: true,
          treatments: true,
          settings: true,
        },
      }),
    );
  });

  it("allows joining via a real, unused, matching invitation (M11-P1-c)", async () => {
    const INVITATION_ID = "inv_1";
    const permissions = {
      routine: true,
      growth: false,
      health: false,
      documents: false,
      treatments: false,
      settings: false,
    };
    await env.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), "invitations", INVITATION_ID), {
        familyId: FAMILY_ID,
        role: "viewer",
        permissions,
      });
    });

    const invitee = env.authenticatedContext(OTHER_UID);
    await assertSucceeds(
      setDoc(doc(invitee.firestore(), "caregivers", `${FAMILY_ID}_${OTHER_UID}`), {
        familyId: FAMILY_ID,
        userId: OTHER_UID,
        role: "viewer",
        permissions,
        sourceInvitationId: INVITATION_ID,
      }),
    );
  });

  it("denies joining with a role that doesn't match the referenced invitation", async () => {
    const INVITATION_ID = "inv_2";
    const permissions = {
      routine: true,
      growth: false,
      health: false,
      documents: false,
      treatments: false,
      settings: false,
    };
    await env.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), "invitations", INVITATION_ID), {
        familyId: FAMILY_ID,
        role: "viewer",
        permissions,
      });
    });

    const invitee = env.authenticatedContext(OTHER_UID);
    await assertFails(
      setDoc(doc(invitee.firestore(), "caregivers", `${FAMILY_ID}_${OTHER_UID}`), {
        familyId: FAMILY_ID,
        userId: OTHER_UID,
        role: "owner", // escalando el rol respecto a la invitación real
        permissions,
        sourceInvitationId: INVITATION_ID,
      }),
    );
  });

  it("denies joining via an already-used invitation", async () => {
    const INVITATION_ID = "inv_3";
    const permissions = {
      routine: true,
      growth: false,
      health: false,
      documents: false,
      treatments: false,
      settings: false,
    };
    await env.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), "invitations", INVITATION_ID), {
        familyId: FAMILY_ID,
        role: "viewer",
        permissions,
        usedAt: new Date().toISOString(),
        usedByUserId: "someone_else",
      });
    });

    const invitee = env.authenticatedContext(OTHER_UID);
    await assertFails(
      setDoc(doc(invitee.firestore(), "caregivers", `${FAMILY_ID}_${OTHER_UID}`), {
        familyId: FAMILY_ID,
        userId: OTHER_UID,
        role: "viewer",
        permissions,
        sourceInvitationId: INVITATION_ID,
      }),
    );
  });

  it("allows a non-member to read a single invitation by id (join flow, M8-P1-b)", async () => {
    const INVITATION_ID = "inv_join_get";
    await env.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), "invitations", INVITATION_ID), {
        familyId: FAMILY_ID,
        familyName: "Familia Demo",
        role: "viewer",
        permissions: {
          routine: true,
          growth: false,
          health: false,
          documents: false,
          treatments: false,
          settings: false,
        },
      });
    });

    const stranger = env.authenticatedContext(OTHER_UID);
    await assertSucceeds(getDoc(doc(stranger.firestore(), "invitations", INVITATION_ID)));
  });

  it("denies a non-member from listing a family's invitations without the exact id", async () => {
    await env.withSecurityRulesDisabled(async (context) => {
      await setDoc(doc(context.firestore(), "invitations", "inv_join_list"), {
        familyId: FAMILY_ID,
        familyName: "Familia Demo",
        role: "viewer",
        permissions: {
          routine: true,
          growth: false,
          health: false,
          documents: false,
          treatments: false,
          settings: false,
        },
      });
    });

    const stranger = env.authenticatedContext(OTHER_UID);
    await assertFails(
      getDocs(
        query(
          collection(stranger.firestore(), "invitations"),
          where("familyId", "==", FAMILY_ID),
        ),
      ),
    );
  });

  it("denies the owner from deleting their own caregiver record (no orphaned family)", async () => {
    const owner = env.authenticatedContext(OWNER_UID);
    await assertFails(
      deleteDoc(doc(owner.firestore(), "caregivers", `${FAMILY_ID}_${OWNER_UID}`)),
    );
  });

  it("denies write access to a collection with no rule block (deny-by-default catch-all)", async () => {
    const owner = env.authenticatedContext(OWNER_UID);
    await assertFails(
      setDoc(doc(owner.firestore(), "somethingNotInTheRules", "doc1"), {
        familyId: FAMILY_ID,
      }),
    );
  });
});
