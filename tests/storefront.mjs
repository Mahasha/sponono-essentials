import assert from "node:assert/strict";
import { chromium } from "playwright";
import { AxeBuilder } from "@axe-core/playwright";

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, args: ["--no-sandbox"] });
const context = await browser.newContext({ baseURL: "http://localhost:3100" });
const page = await context.newPage();
page.setDefaultTimeout(5000);
const product = "/products/mango-atchar";
const button = name => page.getByRole("button", { name });
const choose = value => page.locator(`input[value="${value}"] + label`).click();
const items = () => page.evaluate(() => JSON.parse(localStorage.getItem("sponono-cart-v1") || "[]"));
async function visit(path) {
  assert.equal((await page.goto(path)).status(), 200);
  await page.getByText("Demo store", {exact:true}).first().waitFor({state:"attached"});
}
async function layout(width, route) {
  await page.waitForTimeout(150);
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth);
  assert.equal(overflow, 0, route + " overflow at " + width);
}
try {
  for (const width of [320,360,375,390,412,768,1024,1440]) {
    await page.setViewportSize({width,height:850});
    await visit("/");
    await page.getByText("Shop essentials").waitFor();
    await layout(width, "/");
    if (width < 1280) {
      await button("Open menu").click();
      await page.getByRole("dialog").getByText("Church & Religious Wear").first().waitFor();
      await page.keyboard.press("Escape");
    } else await page.getByRole("navigation",{name:"Main"}).getByText("Church & Religious Wear").waitFor();
    await visit(product);
    await layout(width, product);
    if (width < 768) {
      await page.evaluate(() => {
        const badge = document.createElement("iframe");
        badge.style.cssText = "position:fixed;bottom:12px;right:8px;width:162px;height:44px;z-index:500";
        document.body.append(badge);
      });
      await page.locator("html[data-bottom-overlay]").waitFor();
      await page.waitForTimeout(150);
      const add = await button(/Add to cart/).boundingBox();
      assert.ok(add.y + add.height <= (await page.locator("iframe").last().boundingBox()).y);
    }
    await button(/Add to cart/).click();
    await page.getByRole("dialog").waitFor();
    await layout(width,"cart");
    await page.keyboard.press("Escape");
    for (const path of ["/checkout","/track"]) {
      await visit(path);
      await layout(width,path);
    }
    await page.locator("main button[type=submit]").click();
    await page.locator("#orderNumber:focus").waitFor();
    await page.evaluate(()=>localStorage.clear());
    console.log("layout",width);
  }
  await visit("/products/boyne-mabele-maize-meal");
  for (const [weight,price] of [["2kg","38"],["5kg","85"],["10kg","155"],["12.5kg","189"]]) {
    await choose(weight);
    await page.locator(".type-price-lg").filter({hasText:"R "+price+".00"}).waitFor();
    await page.locator('main img[src*="fine-'+weight.replace(".","-")+'.jpg"][alt^="Boyne"]').waitFor();
  }
  await visit("/products/religious-vests?variant=VEST-GREEN-XL");
  await page.getByRole("heading", {name:"Leopard Print Religious Vest"}).waitFor();
  await page.getByText("Currently unavailable").waitFor();
  assert.equal(await page.locator('main input, main [data-buy-bar], main .type-price-lg').count(), 0);
  assert.doesNotMatch(await page.locator("main").innerText(), /cotton-blend|R 150|Green/);
  await visit("/?category=religious-regalia#catalogue");
  await page.getByText("3 products in Church & Religious Wear").waitFor();
  const vest = page.locator("#catalogue li").filter({hasText:"Leopard Print Religious Vest"});
  await vest.getByText("Currently unavailable").waitFor();
  assert.equal(await vest.locator(".type-price").count(), 0);
  await button("All products").click();
  await page.locator("#catalogue-search").fill("extra hot with garlic");
  await page.getByText(/1 product matching/).waitFor();
  await page.getByRole("link",{name:"Mango Atchar",exact:true}).click();
  await page.waitForURL("**/products/mango-atchar");
  await visit(product);
  assert.match(await page.locator('meta[property="og:image"]').getAttribute("content"),/^https:\/\/sponono-essentials\.netlify\.app\/images\/products\/mango-atchar\//);
  for (const [flavour,file] of Object.entries({Plain:"plain", Mild:"mild", "Mild + Garlic":"mild-garlic",Hot:"hot","Hot + Garlic":"hot-garlic","X Hot":"x-hot","X Hot + Garlic":"x-hot-garlic"})) {
    await choose(flavour);
    await page.locator(`main img[alt^="Mango Atchar"][src*="${file}.jpg"]`).waitFor();
  }
  await choose("50kg");
  assert.ok(await button("Out of Stock").isDisabled());
  assert.equal(await page.locator('main img[alt^="Mango Atchar"]').count(),0);
  await choose("20kg");
  await page.getByText(/R 30.00 per kg.*Save R 400.00/).waitFor();
  await page.locator('main img[alt^="Mango Atchar"][src*="bulk-20kg"]').waitFor();
  await choose("Mild + Garlic");
  const share = new URL(await page.getByText("Share on WhatsApp").getAttribute("href"));
  assert.equal(share.host,"wa.me");
  assert.match(share.searchParams.get("text"),/Mango Atchar.*20kg.*Mild with Garlic.*600\.00\s+https:\/\/sponono-essentials\.netlify\.app\/products\/mango-atchar/);
  await page.evaluate(() => Object.defineProperty(navigator,"share",{value:async data=>{window.shared=data}}));
  await button("Share product").click();
  assert.equal(await page.evaluate(()=>window.shared.url),share.searchParams.get("text").split("\n").pop());
  assert.deepEqual(await items(),[]);
  const sharedUrl = new URL(share.searchParams.get("text").split("\n").pop());
  assert.equal(sharedUrl.searchParams.get("variant"), "MA-20KG-MILD-GARLIC");
  await visit(product + "?variant=MA-50KG-XHOT-GARLIC");
  assert.ok(await button("Out of Stock").isDisabled());
  assert.equal(await page.locator('meta[property="og:image"]').count(), 0);
  await visit(product + "?variant=unavailable");
  await page.getByText(/The shared option is unavailable/).waitFor();
  await visit(sharedUrl.pathname + sharedUrl.search);
  assert.ok(await page.locator('input[value="Mild + Garlic"]').isChecked());
  assert.ok(await page.locator('input[value="20kg"]').isChecked());
  assert.match(await page.locator('meta[property="og:image"]').getAttribute("content"), /bulk-20kg\.jpg$/);
  assert.equal(await page.locator('meta[property="og:url"]').getAttribute("content"), sharedUrl.href);
  assert.deepEqual(await items(), []);
  await button("Increase quantity").click();
  await button(/Add to cart.*1,200/).click();
  await page.getByRole("dialog").waitFor();
  assert.equal((await items())[0].quantity,2);
  await page.reload();
  await button(/Open cart, 2/).click();
  const drawer=page.getByRole("dialog");
  await drawer.getByLabel("Decrease quantity").click();
  assert.equal((await items())[0].quantity,1);
  await drawer.getByText(/Outside Ermelo/).first().click();
  await drawer.getByText("Quoted separately").waitFor();
  await drawer.getByText("Local Collection").click();
  await drawer.getByRole("link",{name:"Review your cart"}).click();
  await page.locator("#demo-checkout-heading").waitFor();
  assert.equal(await page.locator("main form").count(),0);
  assert.doesNotMatch(await page.content(), /Example Bank/);
  await button(/Open cart/).click();
  await button(/Remove Mango/).click();
  assert.deepEqual(await items(),[]);
  console.log("catalogue, sharing, cart and demo passed");
  await page.setViewportSize({width:390,height:844});
  for (const path of ["/",product,"/products/religious-vests","/checkout","/track"]) {
    await visit(path);
    const {violations} = await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21a","wcag21aa"]).analyze();
    console.log(path, violations.map(v=>[v.id,v.nodes[0].target.join(" ")]));
    if (violations.length) process.exitCode=1;
  }
} finally { await browser.close(); }
