// Only the isolated seed fixture. No configurable remote host or service key.
import assert from "node:assert/strict";
import { createClient } from "@supabase/supabase-js";

const db = createClient("http://127.0.0.1:54321", process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY, {
  auth: { persistSession: false, autoRefreshToken: false },
  global: { fetch: (url, init) => fetch(url, { ...init, redirect: "error" }) },
});
const settings = await db.from("store_settings").select("demo_mode").eq("id", 1).single().throwOnError();
assert.equal(settings.data.demo_mode, true, "This test requires demo mode");
async function readItem() {
  const { data } = await db.from("product_variants").select("id,stock_quantity")
    .eq("sku", "MA-1KG-PLAIN").single().throwOnError();
  return data;
}
const item = await readItem();
assert.ok(item.stock_quantity > 0);
const result = await db.rpc("place_order", {
  p_customer_name: "Local Test",
  p_customer_phone: "0821234567",
  p_delivery_method: "collection",
  p_delivery_address: "",
  p_payment_method: "cash_on_delivery",
  p_notes: null,
  p_items: [{ variant_id: item.id, quantity: 1 }],
});
assert.equal(result.error?.code, "P0001");
assert.match(result.error.message, /demo store/i);
assert.equal(result.data, null);
assert.deepEqual(await readItem(), item);
console.log("Local anonymous REST order rejected in demo mode. Stock unchanged.");
