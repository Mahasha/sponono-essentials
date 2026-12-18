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
  await page.getByRole("heading", { name: "Customer care" }).waitFor({ state: "attached" });
  assert.equal(await page.getByText(/demo store|isn.t open/i).count(), 0, path + " shows demo wording");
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
    } else await page.getByRole("navigation",{name:"Main"}).getByText("Church Wear").waitFor();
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
      // The document keeps scrolling (Back restores the position), and a product with
      // choices keeps its buy bar below the options instead of floating over them.
      assert.equal(await page.evaluate(() => getComputedStyle(document.documentElement).overflowY), "visible");
      assert.equal(await page.locator("[data-buy-bar]").evaluate(bar => getComputedStyle(bar).position), "static");
      await button(/Add to cart/).evaluate(add => add.scrollIntoView({ block: "center" }));
      const add = await button(/Add to cart/).boundingBox();
      assert.ok(add.y + add.height <= (await page.locator("iframe").last().boundingBox()).y);
      const [padding, overlay] = await page.locator("footer").evaluate(el => [getComputedStyle(el).paddingBottom,
        getComputedStyle(document.documentElement).getPropertyValue("--bottom-overlay-height").trim()]);
      assert.equal(padding, overlay, "the end of the page clears the badge");
    }
    await button(/Add to cart/).click();
    await page.getByRole("dialog").waitFor();
    await layout(width,"cart");
    await page.keyboard.press("Escape");
    for (const path of ["/checkout","/track"]) {
      await visit(path);
      await layout(width,path);
      if (path === "/checkout") {
        await page.evaluate(() => {
          const badge = document.createElement("iframe");
          badge.style.cssText = "position:fixed;bottom:12px;right:8px;width:162px;height:44px;z-index:500";
          document.body.append(badge);
        });
        await page.locator("html[data-bottom-overlay]").waitFor();
        const line = page.locator("aside li").first();
        await line.evaluate(el => el.scrollIntoView({ block: "center" }));
        const row = await line.boundingBox();
        const badge = await page.locator("iframe").last().boundingBox();
        assert.ok(row.y + row.height <= badge.y, "line total clear at " + width);
      }
    }
    assert.equal(await page.locator("main input[type=tel]").count(), 0);
    await page.evaluate(()=>localStorage.clear());
    console.log("layout",width);
  }
  await page.goto("/missing-page");
  assert.equal(await page.title(), "Page not found | Sponono Essentials");
  await page.goto("/");
  await page.locator('header a[href="/#school"]').filter({hasText:/Coming soon/}).first().waitFor();
  await visit("/?category=school-everyday-essentials#catalogue");
  await page.getByText("No products are available in this category yet.").waitFor();
  assert.equal(await page.locator("main").getByText(/Coming soon/i).count(), 1);
  assert.equal(await page.locator('nav a[href*="school-everyday"]').count(), 0);
  await button("Show all products").click();
  for (const query of ["pap", "mielie meal", "sorghum"]) {
    await page.locator("#catalogue-search").fill(query);
    await page.getByText("1 product matching \"" + query + "\"").waitFor();
    await page.getByRole("link",{name:"Boyne Roller Mills Mabele Fine"}).waitFor();
  }
  for (const query of ["achar", "achaar", "pickle"]) {
    await page.locator("#catalogue-search").fill(query);
    await page.getByRole("link",{name:"Mango Atchar",exact:true}).waitFor();
  }
  await visit("/products/boyne-mabele-maize-meal");
  for (const [weight,price] of [["2kg","38"],["5kg","85"],["10kg","155"],["12.5kg","189"]]) {
    await choose(weight);
    await page.locator(".type-price-lg").filter({hasText:"R"+price+".00"}).waitFor();
    const unit = (Number(price) / parseFloat(weight)).toFixed(2);
    await page.getByText("R" + unit + " per kg").waitFor();
    await page.getByText("R" + unit + "/kg", {exact:true}).waitFor();
  }
  await page.goto("/products/religious-vests?variant=VEST-GREEN-XL");
  await page.getByText("Error 404").waitFor();
  assert.equal(await page.title(), "Page not found | Sponono Essentials");
  await visit("/?category=religious-regalia#catalogue");
  await page.getByText("2 products in Church & Religious Wear").waitFor();
  await page.getByRole("link", { name: "Church Boots", exact: true }).waitFor();
  await page.getByRole("link", { name: "Religious Dust Coats", exact: true }).waitFor();
  assert.doesNotMatch(await page.locator("main").innerText(), /vest/i);
  await button("All products").click();
  await page.locator("#catalogue-search").fill("vest");
  await page.getByText(/0 products matching/).waitFor();
  await page.locator("#catalogue-search").fill("extra hot with garlic");
  await page.getByText(/1 product matching/).waitFor();
  await page.getByRole("link",{name:"Mango Atchar",exact:true}).click();
  await page.waitForURL("**/products/mango-atchar");
  await page.locator("main h1").waitFor();
  assert.match(await page.title(), /Mango Atchar/);
  assert.equal(await page.locator('meta[property="og:image"]').count(), 0);
  for (const flavour of ["Plain","Mild","Mild + Garlic","Hot","Hot + Garlic","X Hot","X Hot + Garlic"]) {
    await choose(flavour);
    assert.ok(await page.locator(`input[value="${flavour}"]`).isChecked());
  }
  await button("Show Hot with Garlic, 1kg").click();
  assert.equal(new URL(page.url()).searchParams.get("variant"), "MA-1KG-HOT-GARLIC");
  await page.reload();
  await page.locator('input[value="Hot + Garlic"]:checked').waitFor({state:"attached"});
  for (const weight of ["50kg", "20kg"]) {
    await choose(weight);
    assert.equal(await page.locator('input[value="Mild"]').count(), 0);
    assert.equal(new URL(page.url()).searchParams.get("variant"), "MA-" + weight.toUpperCase() + "-PLAIN");
    await page.getByText(/Bulk bags are plain/).waitFor();
    await page.getByText("Plain Mango Atchar", {exact:true}).waitFor();
    await page.getByText("Bulk bag", { exact: true }).waitFor();
    assert.equal(await page.locator('main img[alt^="Mango Atchar"]').count(),0);
  }
  await page.getByText(/R30.00 per kg.*Save R400.00/).waitFor();
  await page.reload();
  await page.locator('input[value="20kg"]:checked').waitFor({state:"attached"});
  const share = new URL(await page.getByText("Share on WhatsApp").getAttribute("href"));
  assert.equal(share.host,"wa.me");
  assert.match(share.searchParams.get("text"),/Mango Atchar.*20kg.*Plain.*600\.00\s+https:\/\/sponono-essentials\.netlify\.app\/products\/mango-atchar/);
  await page.evaluate(() => Object.defineProperty(navigator,"share",{value:async data=>{window.shared=data}}));
  await button("Share product").click();
  assert.equal(await page.evaluate(()=>window.shared.url),share.searchParams.get("text").split("\n").pop());
  assert.deepEqual(await items(),[]);
  const sharedUrl = new URL(share.searchParams.get("text").split("\n").pop());
  assert.equal(sharedUrl.searchParams.get("variant"), "MA-20KG-PLAIN");
  await visit(product + "?variant=MA-50KG-XHOT-GARLIC");
  await page.getByText(/The shared option is unavailable/).waitFor();
  assert.equal(await page.locator('meta[property="og:image"]').count(), 0);
  await visit(product + "?variant=unavailable");
  await page.getByText(/The shared option is unavailable/).waitFor();
  await visit(sharedUrl.pathname + sharedUrl.search);
  assert.equal(await page.locator('input[value="Mild + Garlic"]').count(), 0);
  assert.ok(await page.locator('input[value="20kg"]').isChecked());
  assert.equal(await page.locator('meta[property="og:image"]').count(), 0);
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
  await drawer.getByText("Quoted separately", { exact: true }).waitFor();
  await drawer.getByText("Local Collection").click();
  await drawer.getByRole("link",{name:"Review order"}).click();
  await page.locator("#demo-checkout-heading").waitFor();
  assert.equal(await page.locator("main form").count(),0);
  assert.doesNotMatch(await page.content(), /Example Bank/);
  await button(/Open cart/).click();
  await button(/Remove Mango/).click();
  assert.deepEqual(await items(),[]);
  await page.setViewportSize({width:320,height:640});
  await visit("/products/church-boots?variant=BOOT-BLACK-UK5");
  await button("Increase quantity").click();
  await button("Increase quantity").click();
  await button(/Add to cart/).click();
  await drawer.waitFor();
  assert.equal((await items())[0].quantity,3);
  const change = await button("Change delivery").boundingBox();
  assert.ok(change && change.y >= 0 && change.y + change.height <= 640);
  await page.keyboard.press("Escape");
  await page.getByText("All available stock is in your cart").first().waitFor();
  await button(/Open cart/).click();
  await button(/Remove Church Boots/).click();
  assert.deepEqual(await items(),[]);
  console.log("catalogue, sharing, cart and demo passed");
  await page.setViewportSize({width:390,height:844});
  for (const path of ["/",product,"/products/church-boots","/checkout","/track"]) {
    await visit(path);
    const {violations} = await new AxeBuilder({page}).withTags(["wcag2a","wcag2aa","wcag21a","wcag21aa"]).analyze();
    console.log(path, violations.map(v=>[v.id,v.nodes[0].target.join(" ")]));
    if (violations.length) process.exitCode=1;
  }
} finally { await browser.close(); }
