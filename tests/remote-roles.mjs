import { randomBytes, randomUUID } from "node:crypto";
import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL;
assert.equal(url, "https://bpdyegwtnzcuufotbylv.supabase.co");
const auth = { autoRefreshToken: false, persistSession: false };
const publicKey = process.env.SUPABASE_PUBLISHABLE_KEY;
const adminApi = createClient(url, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth,
});
const admin = createClient(url, publicKey, { auth });
const authUsers = [];
let linkedMechanic;
function requireData(result) {
  if (result.error) throw new Error(result.error.message);
  return result.data;
}
async function clientFor(role) {
  const db = createClient(url, publicKey, { auth });
  const email = "qa-" + randomUUID() + "@motorflow.test";
  const password = "Qa!97" + randomBytes(24).toString("hex");
  const { user } = requireData(
    await adminApi.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    }),
  );
  authUsers.push(user.id);
  requireData(
    await adminApi
      .from("profiles")
      .insert({ id: user.id, full_name: "Verificación MotorFlow", role }),
  );
  requireData(await db.auth.signInWithPassword({ email, password }));
  return { db, id: user.id };
}
try {
  const publicSettings = await fetch(url + "/auth/v1/settings", {
    headers: { apikey: publicKey },
  }).then((response) => response.json());
  assert.equal(publicSettings.disable_signup, true);
  const anonymous = createClient(url, publicKey, { auth });
  assert.equal(
    (await anonymous.from("customers").select("id")).error?.code,
    "42501",
  );

  requireData(
    await admin.auth.signInWithPassword({
      email: process.env.MOTORFLOW_E2E_EMAIL,
      password: process.env.MOTORFLOW_E2E_PASSWORD,
    }),
  );
  const { db: reception, id: receptionId } = await clientFor("reception");
  const { db: mechanic, id: mechanicId } = await clientFor("mechanic");
  const seed = requireData(
    await admin
      .from("mechanics")
      .select("id")
      .eq("document", "MEC-001")
      .is("profile_id", null)
      .single(),
  );
  const association = await admin
    .from("mechanics")
    .update({ profile_id: mechanicId })
    .eq("id", seed.id)
    .is("profile_id", null)
    .select("id")
    .single();
  linkedMechanic = requireData(association).id;

  assert.ok(
    requireData(await reception.from("customers").select("id")).length >= 5,
  );
  assert.deepEqual(
    requireData(await mechanic.from("customers").select("id")),
    [],
  );
  const orders = requireData(
    await mechanic.from("work_orders").select("reason"),
  );
  assert.deepEqual(
    orders.map(({ reason }) => reason),
    ["Cambio de frenos"],
  );
  assert.deepEqual(
    requireData(
      await mechanic
        .from("profiles")
        .update({ role: "admin" })
        .eq("id", mechanicId)
        .select("id"),
    ),
    [],
  );
  assert.equal(
    (
      await reception
        .from("services")
        .insert({
          name: "Verificación MotorFlow",
          category: "Prueba",
          base_price: 0,
          duration_minutes: 1,
        })
    ).error?.code,
    "42501",
  );
  requireData(
    await admin
      .from("profiles")
      .update({ active: false })
      .eq("id", receptionId),
  );
  assert.deepEqual(
    requireData(await reception.from("customers").select("id")),
    [],
  );
  const photos = requireData(
    await adminApi.storage.getBucket("vehicle-photos"),
  );
  assert.equal(photos.public, false);
  console.log(
    "Supabase remoto: registro público desactivado; RLS verificada para anónimo, administrador, recepción, mecánico y cuenta desactivada; bucket privado verificado.",
  );
} finally {
  if (linkedMechanic)
    requireData(
      await admin
        .from("mechanics")
        .update({ profile_id: null })
        .eq("id", linkedMechanic)
        .select("id")
        .single(),
    );
  for (const id of authUsers)
    requireData(await adminApi.auth.admin.deleteUser(id));
}
