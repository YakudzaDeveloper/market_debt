import { sql } from "./db";
import { addDays, todayStr } from "./dates";
import crypto from "crypto";

const NAMES = [
  "Ájiniyaz Berdaqov", "Gúlnara Seytmuratova", "Aybek Qudaybergenov", "Dilfuza Jumabaeva", "Jaqsılıq Erejepov",
  "Sarbinaz Allambergenova", "Áliysher Tájimuratov", "Gúlshat Kalbaeva", "Nurlan Esemuratov", "Saltanat Orınbaeva",
  "Dáwlet Begimbetov", "Raxila Ótebaeva", "Baxtiyar Nurımbetov", "Aqgúl Seytjanova", "Mádiyar Joldasbaev",
  "Zamira Xojaniyazova", "Pirnazar Abdiraxmanov", "Shaxnoza Matjanova", "Erkin Utepbergenov", "Bibigúl Sultanova",
];
const VILLAGES = ["Kegeyli", "Xalqabad", "Doslıq máhállesi", "Jańa jol máhállesi", "Bereket máhállesi", "Kók ózek awılı"];
const LANDMARKS = ["Mektep janında", "Bazar qasında", "Meshit aldında", "Poliklinika artında", "Avtobekat janında", ""];
const GOODS = [["Un 50 kg", 1, 320000], ["Gúrish 5 kg", 2, 65000], ["Ósimlik mayı 5 l", 1, 98000], ["Shay 1 kg", 1, 54000], ["Qant 10 kg", 1, 115000], ["Sabın", 4, 9000]];

function rnd(seed: number) {
  let s = seed;
  return () => {
    s = (s * 9301 + 49297) % 233280;
    return s / 233280;
  };
}

/** 20 ta namunaviy mijoz va turli muddatdagi qarzlar. */
export async function loadDemo(shopId: number, userId: number) {
  const r = rnd(shopId * 7 + 13);
  const today = todayStr();
  const ts = (d: string) => d + "T06:30:00Z";
  for (let i = 0; i < NAMES.length; i++) {
    const phone = "99890" + String(1000000 + Math.floor(r() * 8999999)).slice(0, 7);
    const [c] = await sql`insert into customers (shop_id, name, phone, village, landmark, credit_limit, link_token, is_demo, use_count, last_used_at, created_by, trust_manual)
      values (${shopId}, ${NAMES[i]}, ${phone}, ${VILLAGES[i % VILLAGES.length]}, ${LANDMARKS[i % LANDMARKS.length] || null},
        ${i % 4 === 0 ? 2000000 : null}, ${crypto.randomBytes(9).toString("base64url")}, true, ${Math.floor(r() * 30)}, now(), ${userId},
        ${i === 7 ? "red" : null})
      returning id`;
    // senariy: har mijozga 1–3 qarz
    const scenario = i % 7; // 0: muddati o'tgan 60+, 1: o'tgan 31–60, 2: o'tgan 1–30, 3: bugun, 4: shu hafta, 5: bo'lib to'lash, 6: to'langan
    const nDebts = 1 + Math.floor(r() * 2);
    for (let k = 0; k < nDebts; k++) {
      const goods = GOODS[Math.floor(r() * GOODS.length)];
      const amount = Math.round((150000 + r() * 1200000) / 1000) * 1000;
      let given: string, due: string;
      if (scenario === 0) { given = addDays(today, -110 - k * 10); due = addDays(today, -70 - k * 5); }
      else if (scenario === 1) { given = addDays(today, -75); due = addDays(today, -40 - k * 3); }
      else if (scenario === 2) { given = addDays(today, -30); due = addDays(today, -5 - k * 4); }
      else if (scenario === 3) { given = addDays(today, -14); due = today; }
      else if (scenario === 4) { given = addDays(today, -10 - k); due = addDays(today, 2 + k * 2); }
      else if (scenario === 5) { given = addDays(today, -40); due = addDays(today, -10); }
      else { given = addDays(today, -150 + k * 20); due = addDays(given, 14); }
      const items = k === 0 ? [{ name: goods[0], qty: goods[1], price: Math.round(amount / Number(goods[1]) / 1000) * 1000 }] : null;
      const total = items ? Number(items[0].qty) * Number(items[0].price) : amount;
      const confirm = r() > 0.5 ? "confirmed" : "none";
      const [d] = await sql`insert into debts (shop_id, customer_id, currency, amount, items, given_at, confirm_status, created_by, created_at)
        values (${shopId}, ${c.id}, 'UZS', ${total}, ${items ? sql.json(items) : null}, ${ts(given)}, ${confirm}, ${userId}, ${ts(given)}) returning id`;
      const parts: { due: string; amount: number }[] = [];
      if (scenario === 5 && k === 0) {
        const per = Math.round(total / 4 / 1000) * 1000;
        for (let p = 0; p < 4; p++) parts.push({ due: addDays(due, p * 30), amount: p === 3 ? total - per * 3 : per });
      } else parts.push({ due, amount: total });
      let seq = 1;
      for (const p of parts) {
        const [inst] = await sql`insert into installments (debt_id, shop_id, customer_id, seq, due_date, amount, reminder_stage)
          values (${d.id}, ${shopId}, ${c.id}, ${seq++}, ${p.due}, ${p.amount}, 999) returning id`;
        // to'lovlar
        let payAmt = 0;
        let payDate = addDays(p.due, -2);
        if (scenario === 6) { payAmt = p.amount; payDate = addDays(p.due, Math.floor(r() * 3) - 1); }
        else if (scenario === 5 && seq === 2) { payAmt = p.amount; }
        else if (scenario === 2 && k === 0) { payAmt = Math.round((p.amount * 0.4) / 1000) * 1000; payDate = addDays(given, 7); }
        else if (scenario === 0 && k === 0) { payAmt = Math.round((p.amount * 0.25) / 1000) * 1000; payDate = addDays(given, 20); }
        if (payAmt > 0 && payDate <= today) {
          const method = ["cash", "card", "click", "payme", "cash"][Math.floor(r() * 5)];
          const [pay] = await sql`insert into payments (shop_id, customer_id, currency, amount, method, paid_at, created_by, created_at)
            values (${shopId}, ${c.id}, 'UZS', ${payAmt}, ${method}, ${ts(payDate)}, ${userId}, ${ts(payDate)}) returning id`;
          await sql`insert into allocations (payment_id, installment_id, amount) values (${pay.id}, ${inst.id}, ${payAmt})`;
          await sql`update installments set paid = ${payAmt} where id = ${inst.id}`;
        }
      }
    }
  }
  // ta'minotchi
  const [s] = await sql`insert into suppliers (shop_id, name, phone) values (${shopId}, 'Nókis Ulgurji Bazası', '998612223344') returning id`;
  await sql`insert into supplier_debts (shop_id, supplier_id, amount, due_date, note, created_by) values
    (${shopId}, ${s.id}, 4500000, ${addDays(today, 5)}, 'Un, qant', ${userId}),
    (${shopId}, ${s.id}, 1800000, ${addDays(today, 1)}, 'Ósimlik mayı', ${userId})`;
  await sql`update supplier_debts set reminder_stage = -3 where shop_id=${shopId} and supplier_id=${s.id} and due_date = ${addDays(today, 1)}`;
  await sql`update shops set settings = settings || '{"demoLoaded": true}'::jsonb where id=${shopId}`;
  const { recomputeTrustShop } = await import("./daily");
  await recomputeTrustShop(shopId, today);
}

export async function clearDemo(shopId: number) {
  await sql`delete from customers where shop_id=${shopId} and is_demo = true`;
  await sql`delete from suppliers where shop_id=${shopId} and name = 'Nókis Ulgurji Bazası'`;
  await sql`update shops set settings = settings - 'demoLoaded' where id=${shopId}`;
}
