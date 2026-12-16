import assert from "node:assert/strict";
import test from "node:test";
import { cataloguePhoto, stylePhoto, pricePerKg, bulkValue, matchesListing, storefrontPhoto, galleryLabel } from "../src/lib/storefront.ts";
import { availablePaymentMethods, paymentAllowed } from "../src/lib/payment.ts";
import { deliveryOptions, needsAddress } from "../src/lib/delivery.ts";

test("no demo payments, live configuration and courier restrictions", () => {
  const configured = {whatsappNumber: true, eft: true};
  assert.deepEqual(availablePaymentMethods({eft:true, whatsappNumber:null}), ["cash_on_delivery"]);
  assert.deepEqual(availablePaymentMethods({...configured, demoMode:true}), []);
  assert.deepEqual(availablePaymentMethods({demoMode:false}), ["cash_on_delivery"]);
  assert.deepEqual(availablePaymentMethods(configured), ["whatsapp","manual_eft","cash_on_delivery"]);
  assert.equal(paymentAllowed("cash_on_delivery","outside_area_quote"),false);
  assert.equal(paymentAllowed("cash_on_delivery","collection"),true);
  assert.deepEqual(deliveryOptions("Ermelo").map(o=>[o.totalLabel,needsAddress(o.value)]),
    [["Free",true],["Free",false],["Quoted separately",true]]);
});

test("disputed artwork is withheld while replacement uploads can render", () => {
  for (const asset of ["mango-atchar/mild", "church-boots/boots", "religious-dust-coats/red", "boyne-mabele-maize-meal/fine-2kg"]) {
    assert.equal(storefrontPhoto("/images/products/" + asset + ".jpg"), null);
  }
  const replacement = "/storage/v1/object/public/product-images/verified.webp";
  assert.equal(storefrontPhoto(replacement), replacement);
});

test("gallery distinguishes flavours and shared bulk photos", () => {
  const flavours = ["Plain","Mild","Mild + Garlic","Hot","Hot + Garlic","X Hot","X Hot + Garlic"];
  const tubs = flavours.map(flavour => ({attributes:{flavour, weight:"1kg"}}));
  const labels = tubs.map(tub => galleryLabel([tub]));
  assert.equal(new Set(labels).size, 7);
  assert.equal(labels[4], "Hot with Garlic, 1kg");
  assert.equal(labels[6], "Extra Hot with Garlic, 1kg");
  assert.equal(galleryLabel(flavours.map(flavour => ({attributes:{flavour, weight:"20kg"}}))), "20kg");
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

test("gallery includes all unique attributes", () => {
  assert.equal(galleryLabel([{attributes:{colour:"Black", size:"UK5"}}]), "Black, UK5");
});

test("unit price follows weight including fractional kg and grams", () => {
  assert.equal(pricePerKg("12.5kg",189),15.12);
  assert.equal(pricePerKg("500 g",25),50);
  assert.equal(pricePerKg("50kg",1200),24);
  assert.equal(pricePerKg("0kg",20),null);
  assert.equal(pricePerKg("UK5",20),null);
});

test("demo photos require the correct product, size, flavour and printed price", () => {
  const tub = { weight: "1kg", flavour: "Mild + Garlic" };
  assert.match(cataloguePhoto(true, "mango-atchar", tub, 50), /mild-garlic.jpg$/);
  assert.equal(cataloguePhoto(false, "mango-atchar", tub, 50), null);
  assert.equal(cataloguePhoto(true, "mango-atchar", tub, 55), null);
  assert.equal(stylePhoto(false, "church-boots"), null);
  assert.match(cataloguePhoto(true, "boyne-mabele-maize-meal", { weight: "12.5kg" }, 189), /fine-12-5kg.jpg$/);
  for (const weight of ["20kg","50kg"]) {
    assert.equal(matchesListing("mango-atchar", {weight, flavour:"Plain"}), true);
    assert.equal(matchesListing("mango-atchar", {weight, flavour:"Hot"}), false);
    assert.equal(cataloguePhoto(true, "mango-atchar", {weight, flavour:"Plain"}, 600), null);
  }
});
