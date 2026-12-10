import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
import { test } from "node:test";
import { PGlite } from "@electric-sql/pglite";

const ids = {
  admin: "c9a7ab47-76cd-4414-bc32-826a74af95b0",
  reception: "c9a7ab47-76cd-4414-bc32-826a74af95b1",
  mechanic: "c9a7ab47-76cd-4414-bc32-826a74af95b2",
  absent: "c9a7ab47-76cd-4414-bc32-826a74af95b3",
  request: "c9a7ab47-76cd-4414-bc32-826a74af95b4",
  stock: "c9a7ab47-76cd-4414-bc32-826a74af95b5",
  payment: "c9a7ab47-76cd-4414-bc32-826a74af95b6",
};

async function loadedDb() {
  const db = new PGlite();
  await db.exec(`
    create role anon;
    create role authenticated;
    create role service_role bypassrls;
    create schema auth;
    create schema storage;
    create table auth.users(id uuid primary key);
    create function auth.uid() returns uuid language sql stable as
      $$select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid$$;
    grant usage on schema auth to authenticated;
    create table storage.buckets (id text primary key, name text, public boolean, file_size_limit integer, allowed_mime_types text[]);
    create table storage.objects (id uuid primary key, bucket_id text references storage.buckets(id), name text not null);
    alter table storage.objects enable row level security;
    grant usage on schema storage to authenticated;
    grant select, insert, delete on storage.objects to authenticated;
  `);
  for (const file of [
    "migrations/20261210020141_motorflow_schema.sql",
    "migrations/20261210021404_workshop_workflow.sql",
    "migrations/20261210024109_appointments_and_billing.sql",
    "migrations/20261210024720_inventory_catalogs.sql",
    "migrations/20261210064520_workspace_search.sql",
    "migrations/20261210123122_restrict_workshop_finance.sql",
    "seed.sql",
  ]) {
    await db.exec(
      await readFile(new URL("../supabase/" + file, import.meta.url), "utf8"),
    );
  }
  for (const role of ["admin", "reception", "mechanic", "absent"]) {
    await db.query("insert into auth.users(id) values ($1)", [ids[role]]);
    if (role !== "absent")
      await db.query(
        "insert into public.profiles(id,full_name,role) values ($1,$2,$3)",
        [ids[role], "Usuario " + role, role],
      );
  }
  await db.query(
    "update public.mechanics set profile_id=$1 where document='MEC-001'",
    [ids.mechanic],
  );
  return db;
}

async function actAs(db, role) {
  await db.exec("reset role");
  await db.query("select set_config('request.jwt.claim.sub',$1,false)", [
    ids[role] ?? "",
  ]);
  await db.exec(role === "anon" ? "set role anon" : "set role authenticated");
}

test("versioned schema enforces roles, ownership, inventory, payments and work-order history", async () => {
  const db = await loadedDb();
  try {
    const all = await db.query(
      `select count(*) from pg_tables where schemaname='public' and not rowsecurity`,
    );
    assert.equal(Number(all.rows[0].count), 0);
    const v = (
      await db.query(
        "select id, customer_id from public.vehicles where plate='HAA2481'",
      )
    ).rows[0];
    const m = (
      await db.query("select id from public.mechanics where document='MEC-001'")
    ).rows[0];
    const part = (
      await db.query("select id,stock from public.parts where sku='REP-021'")
    ).rows[0];
    const invoice = (
      await db.query(
        "select id,total from public.invoices where status='partial'",
      )
    ).rows[0];

    await actAs(db, "anon");
    await assert.rejects(db.query("select * from public.customers"), {
      code: "42501",
    });

    await actAs(db, "absent");
    assert.equal(
      (await db.query("select * from public.customers")).rows.length,
      0,
    );

    await actAs(db, "mechanic");
    const visible = await db.query("select reason from public.work_orders");
    assert.deepEqual(
      visible.rows.map((row) => row.reason),
      ["Cambio de frenos"],
    );
    assert.equal(
      (await db.query("select * from public.customers")).rows.length,
      0,
    );
    assert.equal(
      (
        await db.query(
          "update public.profiles set role='admin' where id=$1 returning id",
          [ids.mechanic],
        )
      ).rows.length,
      0,
    );
    await assert.rejects(
      db.query(
        "select public.open_work_order($1,$2,'Prueba de ingreso','normal')",
        [ids.request, v.id],
      ),
      { code: "42501" },
    );

    await actAs(db, "reception");
    await assert.rejects(
      db.query(
        "insert into public.services(name,category,base_price,duration_minutes) values ('Servicio nuevo','Mecánica',12,30)",
      ),
      { code: "42501" },
    );
    const owner = (
      await db.query(
        "insert into public.customers(full_name,phone) values ('Propietaria QA','+504 9999-0000') returning id",
      )
    ).rows[0];
    const vehicle = (
      await db.query(
        "insert into public.vehicles(customer_id,plate,make,model,model_year,mileage) values ($1,'QATEST','Mazda','CX-5',2023,5000) returning id",
        [owner.id],
      )
    ).rows[0];
    await db.query("update public.vehicles set mileage=5020 where id=$1", [
      vehicle.id,
    ]);
    await assert.rejects(
      db.query("update public.vehicles set mileage=4999 where id=$1", [
        vehicle.id,
      ]),
      { code: "23514" },
    );
    assert.equal(
      (
        await db.query(
          "select mileage from public.vehicle_mileage where vehicle_id=$1",
          [vehicle.id],
        )
      ).rows.length,
      2,
    );
    await db.query("update public.customers set active=false where id=$1", [
      owner.id,
    ]);
    await assert.rejects(
      db.query(
        "insert into public.vehicles(customer_id,plate,make,model,model_year) values ($1,'QATEST2','Mazda','CX-5',2023)",
        [owner.id],
      ),
      { code: "23514" },
    );
    const opening =
      "select public.open_work_order($1,$2,'Prueba de ingreso','normal',$3) as id";
    assert.equal(
      (await db.query(opening, [ids.request, v.id, m.id])).rows[0].id,
      ids.request,
    );
    assert.equal(
      (await db.query(opening, [ids.request, v.id, m.id])).rows[0].id,
      ids.request,
    );
    assert.equal(
      (
        await db.query("select id from public.work_orders where id=$1", [
          ids.request,
        ])
      ).rows.length,
      1,
    );
    await assert.rejects(
      db.query("select public.record_payment($1,$2,$3,'cash')", [
        ids.payment,
        invoice.id,
        Number(invoice.total),
      ]),
      { code: "23514" },
    );
    const payment = "select public.record_payment($1,$2,100,'cash') as id";
    assert.equal(
      (await db.query(payment, [ids.payment, invoice.id])).rows[0].id,
      ids.payment,
    );
    assert.equal(
      (await db.query(payment, [ids.payment, invoice.id])).rows[0].id,
      ids.payment,
    );
    assert.equal(
      (
        await db.query("select id from public.payments where id=$1", [
          ids.payment,
        ])
      ).rows.length,
      1,
    );

    await actAs(db, "mechanic");
    const step =
      "select public.update_work_order($1,'received',$2,'Inspección inicial',10::smallint,'Revisión')";
    await assert.rejects(db.query(step, [ids.request, "done"]), {
      code: "23514",
    });
    await db.query(step, [ids.request, "diagnosis"]);
    await assert.rejects(db.query(step, [ids.request, "diagnosis"]), {
      code: "40001",
    });
    assert.equal(
      (
        await db.query(
          "select id from public.work_order_history where order_id=$1",
          [ids.request],
        )
      ).rows.length,
      2,
    );

    await actAs(db, "reception");
    const service = (
      await db.query(
        "select id from public.services where name='Cambio de frenos'",
      )
    ).rows[0];
    await db.query("select public.add_order_service($1,$2,2)", [
      ids.request,
      service.id,
    ]);
    await actAs(db, "admin");
    await assert.rejects(
      db.query("update public.parts set stock=999 where id=$1", [part.id]),
      { code: "42501" },
    );
    const line = (
      await db.query("select public.add_order_part($1,$2,1) as id", [
        ids.request,
        part.id,
      ])
    ).rows[0];
    await actAs(db, "reception");
    const estimate = (
      await db.query("select public.issue_estimate($1,15) as id", [ids.request])
    ).rows[0];
    await db.query("select public.decide_estimate($1,'approved')", [
      estimate.id,
    ]);
    await db.query(
      "select public.update_work_order($1,'approved','repair','Diagnóstico',45::smallint,'')",
      [ids.request],
    );
    await actAs(db, "admin");
    await db.query("select public.consume_order_part($1)", [line.id]);
    await db.query("select public.consume_order_part($1)", [line.id]);
    await actAs(db, "reception");
    await db.query(
      "select public.update_work_order($1,'repair','ready','Diagnóstico',90::smallint,'')",
      [ids.request],
    );
    const billed = (
      await db.query("select public.issue_invoice($1) as id", [ids.request])
    ).rows[0];
    assert.equal(
      (await db.query("select public.issue_invoice($1) as id", [ids.request]))
        .rows[0].id,
      billed.id,
    );
    assert.equal(
      Number(
        (
          await db.query("select total from public.invoices where id=$1", [
            billed.id,
          ])
        ).rows[0].total,
      ),
      6612.5,
    );
    const scheduled = (
      await db.query(
        "insert into public.appointments(vehicle_id,service_id,starts_at,duration_minutes) values ($1,$2,'2099-01-01T15:00:00Z',60) returning id",
        [v.id, service.id],
      )
    ).rows[0];
    await assert.rejects(
      db.query(
        "insert into public.appointments(vehicle_id,service_id,starts_at,duration_minutes) values ($1,$2,'2099-01-01T15:15:00Z',30)",
        [v.id, service.id],
      ),
      { code: "23514" },
    );
    const converted = (
      await db.query("select public.convert_appointment($1) as id", [
        scheduled.id,
      ])
    ).rows[0];
    assert.equal(
      (
        await db.query("select public.convert_appointment($1) as id", [
          scheduled.id,
        ])
      ).rows[0].id,
      converted.id,
    );
    await actAs(db, "admin");
    const stock = "select public.move_inventory($1,$2,'exit',$3)";
    await assert.rejects(db.query(stock, [ids.stock, part.id, -99]), {
      code: "23514",
    });
    await db.query(stock, [ids.stock, part.id, -1]);
    await db.query(stock, [ids.stock, part.id, -1]);
    assert.equal(
      (await db.query("select stock from public.parts where id=$1", [part.id]))
        .rows[0].stock,
      part.stock - 2,
    );
    assert.ok(
      (
        await db.query("select id from public.audit_logs where actor_id=$1", [
          ids.reception,
        ])
      ).rows.length > 0,
    );
    const finance =
      "select * from public.dashboard_finance(current_date-2,current_date+2,'day')";
    assert.ok((await db.query(finance)).rows.length > 0);
    for (const role of ["reception", "mechanic"]) {
      await actAs(db, role);
      for (const sql of [
        finance,
        "select * from public.dashboard_alerts()",
        "select unit_cost from public.parts",
        "select unit_cost from public.inventory_movements",
        "select id from public.suppliers",
      ]) {
        assert.equal((await db.query(sql)).rows.length, 0, role + ": " + sql);
      }
    }
  } finally {
    await db.close();
  }
});
