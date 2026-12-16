import assert from "node:assert/strict";
import test from "node:test";
import { bulkValue, matchesListing, variantPhoto } from "../src/lib/storefront.ts";
import { availablePaymentMethods, paymentAllowed } from "../src/lib/payment.ts";
import { deliveryOptions, needsAddress } from "../src/lib/delivery.ts";

test("no demo payments, live configuration and courier restrictions", () => {
  const configured = {whatsappNumber: true, eft: true};
  assert.deepEqual(availablePaymentMethods({...configured, demoMode:true}), []);
  assert.deepEqual(availablePaymentMethods({demoMode:false}), ["cash_on_delivery"]);
  assert.deepEqual(availablePaymentMethods(configured), ["whatsapp","manual_eft","cash_on_delivery"]);
  assert.equal(paymentAllowed("cash_on_delivery","outside_area_quote"),false);
  assert.equal(paymentAllowed("cash_on_delivery","collection"),true);
  assert.deepEqual(deliveryOptions("Ermelo").map(o=>[o.totalLabel,needsAddress(o.value)]),
    [["Free",true],["Free",false],["Quoted separately",true]]);
});

test("mismatched printed prices, flavours and weights never qualify", () => {
  const url="/images/products/mango-atchar/mild.jpg";
  assert.equal(variantPhoto(url,{weight:"1kg",flavour:"Mild"},51),null);
  assert.equal(variantPhoto(url,{weight:"1kg",flavour:"Hot"},50),null);
  assert.equal(variantPhoto(url,{weight:"50kg",flavour:"Mild"},50),null);
  assert.equal(variantPhoto(url,{weight:"1kg",flavour:"Mild"},50),url);
});

test("bulk comparisons require the same flavour and an available single", () => {
  const bulk={attributes:{weight:"20kg",flavour:"Mild"},priceZar:720};
  const single={attributes:{weight:"1kg",flavour:"Mild"},priceZar:45,stockQuantity:1};
  assert.deepEqual(bulkValue(bulk,[single]),{kg:20,perKg:36,saving:180});
  assert.equal(bulkValue(bulk,[{...single,stockQuantity:0}]).saving,0);
  assert.equal(bulkValue(bulk,[{...single,attributes:{weight:"1kg",flavour:"Hot"}}]).saving,0);
});

test("draft and invalid content stays private",async()=>{
  process.env.STORE_CONTENT_JSON=JSON.stringify({
    sections:{privacy:{approved:false,body:"test"},faq:{approved:true,body:"test"}},
    support:{approved:true,email:"invalid"},
    products:{draft:{ingredients:"test"},verified:{approved:true,sizeGuide:[{size:"test",measurements:"test"}]}},
  });
  const {sections,contacts,productInfo}=await import("../src/lib/approved-content.ts");
  assert.deepEqual(sections.map(s=>s.id),["faq"]);
  assert.equal(contacts,undefined);
  assert.equal(productInfo("draft"),undefined);
  assert.equal(productInfo("verified").sizeGuide.length,1);
});

test("only leopard-print options belong to the replacement vest", () => {
  for (const colour of ["White", "Green"]) {
    assert.equal(matchesListing("religious-vests", {colour, size:"XL"}), false);
  }
  assert.equal(matchesListing("religious-vests", {pattern:"Leopard Print"}), true);
  assert.equal(matchesListing("church-boots", {colour:"White"}), true);
});
