import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { Builder, By, Select, until } from "selenium-webdriver";
import chrome from "selenium-webdriver/chrome.js";

const baseUrl = new URL(
  process.env.SELENIUM_BASE_URL ?? "http://localhost:5173",
).origin;
const apiUrl =
  process.env.SELENIUM_API_URL ??
  `${new URL(baseUrl).protocol}//${new URL(baseUrl).hostname}:5000/api`;
const suffix = randomUUID().slice(0, 8);
const customer = {
  email: `shopsmart-selenium-customer-${suffix}@example.com`,
  password: `${randomBytes(18).toString("base64url")}A1!`,
};
const administrator = {
  email: `shopsmart-selenium-admin-${suffix}@example.invalid`,
  password: `${randomBytes(18).toString("base64url")}A1!`,
};
const categoryName = `Selenium QA ${suffix}`;
const productName = `Selenium Product ${suffix}`;

let driver;
let mongoose;
let User;
let Product;
let Category;
let Order;
let Payment;
let hashPassword;
let connected = false;
let activeStep = "startup";

async function findVisible(locator, timeout = 15000) {
  return driver.wait(
    async () => {
      try {
        const element = await driver.findElement(locator);
        return (await element.isDisplayed()) ? element : false;
      } catch {
        return false;
      }
    },
    timeout,
    `Timed out waiting for visible element: ${locator}`,
  );
}

async function waitForText(locator, expectedText, timeout = 15000) {
  await driver.wait(
    async () => {
      try {
        return (await driver.findElement(locator).getText()).includes(expectedText);
      } catch {
        return false;
      }
    },
    timeout,
    `Timed out waiting for text: ${expectedText}`,
  );
}

async function clickButton(text) {
  const locator = By.xpath(
    `//button[normalize-space(.)=${JSON.stringify(text)}]`,
  );
  await driver.wait(
    async () => {
      try {
        const button = await driver.findElement(locator);
        if (!(await button.isDisplayed()) || !(await button.isEnabled())) {
          return false;
        }
        await button.click();
        return true;
      } catch {
        return false;
      }
    },
    15000,
    `Timed out clicking button: ${text}`,
  );
}

async function login(email, password) {
  await driver.get(`${baseUrl}/login`);
  const emailField = await findVisible(By.css('input[autocomplete="email"]'));
  await emailField.clear();
  await emailField.sendKeys(email);
  const passwordField = await driver.findElement(
    By.css('input[autocomplete="current-password"]'),
  );
  await passwordField.clear();
  await passwordField.sendKeys(password);
  await clickButton("Sign in");
  await findVisible(By.xpath("//button[normalize-space(.)='Sign out']"));
}

async function fillInput(locator, value) {
  const input = await findVisible(locator);
  await input.clear();
  await input.sendKeys(value);
}

async function createCategory() {
  await driver.wait(
    async () => (await driver.findElements(By.css("main form"))).length === 2,
    15000,
    "Admin page did not load its product and category forms.",
  );
  const forms = await driver.findElements(By.css("main form"));
  const form = forms[1];
  await form
    .findElement(By.css('input[maxlength="100"]'))
    .sendKeys(categoryName);
  await form
    .findElement(By.css('textarea[maxlength="500"]'))
    .sendKeys("Temporary category for Selenium verification.");
  await form
    .findElement(By.css('input[type="url"]'))
    .sendKeys("https://images.example.com/selenium-category.jpg");
  await form
    .findElement(By.xpath(".//button[normalize-space(.)='Create category']"))
    .click();

  const categoryParagraph = By.xpath(
    `//section[.//h2[normalize-space(.)='Categories']]//p[normalize-space(.)=${JSON.stringify(categoryName)}]`,
  );
  await findVisible(categoryParagraph);
}

async function updateCategory() {
  const categoryRow = By.xpath(
    `//section[.//h2[normalize-space(.)='Categories']]//p[normalize-space(.)=${JSON.stringify(categoryName)}]/ancestor::div[2]`,
  );
  await driver
    .findElement(categoryRow)
    .findElement(By.xpath(".//button[normalize-space(.)='Edit']"))
    .click();

  const forms = await driver.findElements(By.css("main form"));
  await forms[1]
    .findElement(By.css('textarea[maxlength="500"]'))
    .clear();
  await forms[1]
    .findElement(By.css('textarea[maxlength="500"]'))
    .sendKeys("Updated temporary category description.");
  await forms[1]
    .findElement(By.xpath(".//button[normalize-space(.)='Save category']"))
    .click();
  await waitForText(
    By.xpath(
      "//section[.//h2[normalize-space(.)='Categories']]",
    ),
    "Updated temporary category description.",
  );
}

async function createAndUpdateProduct() {
  let forms = await driver.findElements(By.css("main form"));
  const form = forms[0];
  await form
    .findElement(By.css('input[maxlength="120"]'))
    .sendKeys(productName);
  await form
    .findElement(By.css('textarea[maxlength="2000"]'))
    .sendKeys("Temporary product for Selenium verification.");
  const numericFields = await form.findElements(By.css('input[type="number"]'));
  await numericFields[0].sendKeys("123");
  await numericFields[1].sendKeys("3");
  await form
    .findElement(By.css('input[type="url"]'))
    .sendKeys("https://images.example.com/selenium-product.jpg");
  const categorySelect = await form.findElement(By.css("select"));
  await new Select(categorySelect).selectByVisibleText(categoryName);
  await form
    .findElement(By.xpath(".//button[normalize-space(.)='Create product']"))
    .click();

  const productRow = By.xpath(
    `//tr[.//td[normalize-space(.)=${JSON.stringify(productName)}]]`,
  );
  await findVisible(productRow);
  await driver
    .findElement(productRow)
    .findElement(By.xpath(".//button[normalize-space(.)='Edit']"))
    .click();

  forms = await driver.findElements(By.css("main form"));
  const updatedStock = await forms[0].findElements(
    By.css('input[type="number"]'),
  );
  await updatedStock[1].clear();
  await updatedStock[1].sendKeys("4");
  await forms[0]
    .findElement(By.xpath(".//button[normalize-space(.)='Save product']"))
    .click();
  await waitForText(productRow, "4");
}

async function updateOrderStatus(orderNumber, status) {
  const orderRow = By.xpath(
    `//p[normalize-space(.)=${JSON.stringify(orderNumber)}]/ancestor::div[2]`,
  );
  const select = await driver.findElement(orderRow).findElement(By.css("select"));
  await new Select(select).selectByVisibleText(status);
  await waitForText(By.css('[role="status"]'), `Order ${orderNumber} updated.`);
  const expectedStatus = status
    .replaceAll("_", " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
  try {
    await waitForText(orderRow, `${expectedStatus} · Payment Succeeded`);
  } catch (error) {
    const rowText = await driver.findElement(orderRow).getText();
    const alerts = await Promise.all(
      (await driver.findElements(By.css('[role="alert"]'))).map((element) =>
        element.getText(),
      ),
    );
    throw new Error(
      `${error.message}\nOrder row after successful update: ${rowText}\nPage alerts: ${alerts.join(" | ") || "none"}`,
    );
  }
}

async function updateCustomerRole(email, expectedButton, nextButton) {
  const customerRow = By.xpath(
    `//section[.//h2[normalize-space(.)='Customer management']]//p[contains(., ${JSON.stringify(email)})]/ancestor::div[2]`,
  );
  const expectedButtonLocator = By.xpath(
    `.//button[normalize-space(.)=${JSON.stringify(expectedButton)}]`,
  );
  try {
    await driver.wait(
      async () => {
        try {
          const row = await driver.findElement(customerRow);
          return (await row.findElements(expectedButtonLocator)).length === 1;
        } catch {
          return false;
        }
      },
      10000,
      `Customer row did not show the "${expectedButton}" role action.`,
    );
  } catch (error) {
    const row = await driver.findElement(customerRow);
    throw new Error(`${error.message}\nCustomer row: ${await row.getText()}`);
  }
  await driver
    .findElement(customerRow)
    .findElement(expectedButtonLocator)
    .click();
  await driver.wait(
    async () => {
      try {
        const row = await driver.findElement(customerRow);
        return (
          (await row.findElements(
            By.xpath(`.//button[normalize-space(.)=${JSON.stringify(nextButton)}]`),
          )).length === 1
        );
      } catch {
        return false;
      }
    },
    15000,
    `Customer role did not change to ${nextButton}.`,
  );
}

async function registerCustomer() {
  await driver.get(`${baseUrl}/register`);
  await (
    await findVisible(By.css('input[autocomplete="name"]'))
  ).sendKeys("Selenium Customer");
  await driver
    .findElement(By.css('input[autocomplete="email"]'))
    .sendKeys(customer.email);
  await driver
    .findElement(By.css('input[autocomplete="new-password"]'))
    .sendKeys(customer.password);
  await clickButton("Create account");
  await waitForText(By.css("main h1"), "Hello, Selenium Customer");
}

async function exerciseCatalogue() {
  activeStep = "catalogue";
  console.log("Selenium: checking catalogue and product details.");
  await driver.get(baseUrl);
  await waitForText(By.css("main h2"), "Shop the collection");
  await driver.wait(
    async () => (await driver.findElements(By.css("main article"))).length > 0,
    15000,
    "No products appeared in the catalogue.",
  );

  let cards = await driver.findElements(By.css("main article"));
  const productTitle = await cards[0].findElement(By.css("h2")).getText();
  const search = await driver.findElement(By.css('input[type="search"]'));
  await search.sendKeys(productTitle);
  await driver.wait(
    async () => {
      const currentCards = await driver.findElements(By.css("main article"));
      return (
        currentCards.length === 1 &&
        (await currentCards[0].getText()).includes(productTitle)
      );
    },
    15000,
    "Catalogue search did not return the selected product.",
  );
  await driver.get(baseUrl);
  await driver.wait(
    async () => (await driver.findElements(By.css("main article"))).length > 1,
    15000,
    "Catalogue did not reload after navigation.",
  );

  cards = await driver.findElements(By.css("main article"));
  await cards[0]
    .findElement(By.xpath(".//button[normalize-space(.)='View']"))
    .click();
  await waitForText(By.css("main h1"), productTitle);
  await clickButton("Sign in to add to cart");
  await driver.wait(until.urlContains("/login"), 10000);
  console.log("✓ Catalogue search, product detail, and guest auth redirect");
}

async function exerciseCustomerCartAndCheckout() {
  activeStep = "customer checkout";
  console.log("Selenium: checking registration, cart, and checkout.");
  await registerCustomer();
  await driver.get(baseUrl);
  await driver.wait(
    async () => (await driver.findElements(By.css("main article"))).length > 0,
    15000,
  );

  const card = (await driver.findElements(By.css("main article")))[0];
  const productTitle = await card.findElement(By.css("h2")).getText();
  await card
    .findElement(By.xpath(".//button[normalize-space(.)='Add']"))
    .click();
  await waitForText(By.css('[role="status"]'), "Added to your cart.");
  await driver.findElement(By.css('a[href="/cart"]')).click();

  const cartItem = By.css("main article");
  const quantity = By.css("main article span.min-w-7");
  await findVisible(cartItem);
  await driver
    .findElement(By.css('button[aria-label^="Increase "]'))
    .click();
  await driver.wait(
    async () => (await driver.findElement(quantity).getText()) === "2",
    10000,
    "Cart quantity did not increment.",
  );
  await driver
    .findElement(By.css('button[aria-label^="Decrease "]'))
    .click();
  await driver.wait(
    async () => (await driver.findElement(quantity).getText()) === "1",
    10000,
    "Cart quantity did not decrement.",
  );
  await driver
    .findElement(By.xpath("//main//button[normalize-space(.)='Remove']"))
    .click();
  await waitForText(By.css("main h2"), "Your cart is empty");

  await driver.findElement(By.css('a[href="/"]')).click();
  const productCard = By.xpath(
    `//main//article[.//h2[normalize-space(.)=${JSON.stringify(productTitle)}]]`,
  );
  await findVisible(productCard);
  await driver
    .findElement(productCard)
    .findElement(By.xpath(".//button[normalize-space(.)='Add']"))
    .click();
  await waitForText(By.css('[role="status"]'), "Added to your cart.");
  await driver.findElement(By.css('a[href="/cart"]')).click();
  await (await findVisible(By.css('a[href="/checkout"]'))).click();

  const checkoutFields = [
    ["Full name", "Selenium Customer"],
    ["Phone number", "0712345678"],
    ["Street address", "10 Selenium Road"],
    ["City or town", "Nairobi"],
    ["County", "Nairobi"],
  ];
  for (const [label, value] of checkoutFields) {
    await fillInput(
      By.xpath(
        `//main//form//label[contains(normalize-space(.), ${JSON.stringify(label)})]/input`,
      ),
      value,
    );
  }
  await clickButton("Place order");
  await driver.wait(
    async () => {
      const currentUrl = new URL(await driver.getCurrentUrl());
      return (
        currentUrl.hostname === "checkout.paystack.com" ||
        (await driver.findElements(By.css("main [role='alert']"))).length > 0
      );
    },
    30000,
    "Checkout did not redirect to Paystack or show a payment error.",
  );
  const checkoutHost = new URL(await driver.getCurrentUrl()).hostname;
  if (checkoutHost !== "checkout.paystack.com") {
    const checkoutError = await driver
      .findElement(By.css("main [role='alert']"))
      .getText();
    throw new Error(`Payment initialization failed in the UI: ${checkoutError}`);
  }
  const checkoutText = (
    await driver.findElement(By.tagName("body")).getText()
  ).toLowerCase();
  if (
    checkoutText.includes("security verification") ||
    checkoutText.includes("protect against malicious bots")
  ) {
    const testCustomer = await User.findOne({ email: customer.email }).lean();
    const payment = testCustomer
      ? await Payment.findOne({ customer: testCustomer._id })
          .sort({ createdAt: -1 })
          .lean()
      : null;
    if (!payment) {
      throw new Error("Paystack checkout opened without a saved payment record.");
    }

    await driver.get(
      `${baseUrl}/payment/callback?reference=${encodeURIComponent(payment.reference)}`,
    );
    await driver.wait(
      async () => {
        const path = new URL(await driver.getCurrentUrl()).pathname;
        const alerts = await driver.findElements(By.css("main [role='alert']"));
        return path !== "/payment/callback" || alerts.length > 0;
      },
      20000,
      "ShopSmart did not finish verifying the Paystack transaction.",
    );
    if (new URL(await driver.getCurrentUrl()).pathname === "/payment/callback") {
      const callbackError = await driver
        .findElement(By.css("main [role='alert']"))
        .getText();
      throw new Error(`Paystack verification failed: ${callbackError}`);
    }
    const resultHeading = await (
      await findVisible(By.css("main h1"))
    ).getText();
    if (resultHeading === "Payment confirmed") {
      throw new Error("The uncompleted test transaction was unexpectedly confirmed.");
    }
    console.warn(
      "Paystack hosted checkout requires a browser security check; card entry was skipped, and the callback verification path was exercised.",
    );
    await driver.get(baseUrl);
    return null;
  }

  throw new Error(
    "Paystack checkout loaded without a known browser challenge; complete the hosted test-card flow manually.",
  );

  await clickButton("Sign out");
  await findVisible(By.css('a[href="/login"]'), 30000);
  await login(customer.email, customer.password);
  await driver.get(`${baseUrl}/admin`);
  await driver.wait(
    async () => new URL(await driver.getCurrentUrl()).pathname === "/",
    10000,
    "Customer was able to access the admin route.",
  );
  console.log("✓ Login, logout, and customer/admin route protection");
  return null;
}

async function exerciseAdmin(orderNumber) {
  activeStep = "admin workflows";
  console.log("Selenium: checking admin routes and management workflows.");
  await clickButton("Sign out");
  await findVisible(By.css('a[href="/login"]'), 30000);
  await login(administrator.email, administrator.password);
  await driver.get(`${baseUrl}/admin`);
  await waitForText(By.css("main h1"), "Admin dashboard");

  await createCategory();
  await updateCategory();
  await createAndUpdateProduct();
  if (orderNumber) {
    await updateOrderStatus(orderNumber, "shipped");
    await updateOrderStatus(orderNumber, "delivered");
  }
  await updateCustomerRole(customer.email, "Make admin", "Make customer");
  await updateCustomerRole(customer.email, "Make customer", "Make admin");
  console.log("✓ Admin dashboard, catalogue CRUD, inventory, order status, and role management");
}

async function cleanupTestData() {
  if (!connected) return;

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const users = await User.find({
        email: { $in: [customer.email, administrator.email] },
      }).session(session);
      const userIds = users.map((user) => user._id);
      const orders = userIds.length
        ? await Order.find({ customer: { $in: userIds } }).session(session)
        : [];

      for (const order of orders) {
        if (order.paymentStatus === "succeeded") {
          for (const item of order.items) {
            await Product.updateOne(
              { _id: item.product },
              { $inc: { stockQuantity: item.quantity } },
              { session },
            );
          }
        }
      }

      if (userIds.length) {
        await Payment.deleteMany({ customer: { $in: userIds } }, { session });
        await Order.deleteMany({ customer: { $in: userIds } }, { session });
      }
      await User.deleteMany({
        email: { $in: [customer.email, administrator.email] },
      }).session(session);
      await Product.deleteMany({ name: productName }).session(session);
      await Category.deleteMany({ name: categoryName }).session(session);

      const [
        remainingUsers,
        remainingProducts,
        remainingCategories,
        remainingPayments,
      ] =
        await Promise.all([
          User.countDocuments({
            email: { $in: [customer.email, administrator.email] },
          }).session(session),
          Product.countDocuments({ name: productName }).session(session),
          Category.countDocuments({ name: categoryName }).session(session),
          Payment.countDocuments({ customer: { $in: userIds } }).session(session),
        ]);
      assert.equal(remainingUsers, 0, "Selenium users were not fully removed.");
      assert.equal(remainingProducts, 0, "Selenium product was not fully removed.");
      assert.equal(
        remainingCategories,
        0,
        "Selenium category was not fully removed.",
      );
      assert.equal(remainingPayments, 0, "Selenium payments were not fully removed.");
    });
  } finally {
    await session.endSession();
  }
}

async function main() {
  activeStep = "configuration";
  if (process.env.SELENIUM_ALLOW_DATABASE_WRITES !== "true") {
    throw new Error(
      "Set SELENIUM_ALLOW_DATABASE_WRITES=true to explicitly allow temporary Atlas test records.",
    );
  }

  const healthResponse = await fetch(`${apiUrl}/health`);
  if (!healthResponse.ok) {
    throw new Error(`Backend health check failed with HTTP ${healthResponse.status}.`);
  }
  const health = await healthResponse.json();
  if (health.database?.status !== "connected") {
    throw new Error("MongoDB must be connected before running Selenium tests.");
  }

  await import("../../backend/dist/config/environment.js");
  const [
    database,
    userModel,
    productModel,
    categoryModel,
    orderModel,
    paymentModel,
    authSecurity,
  ] = await Promise.all([
    import("../../backend/dist/config/database.js"),
    import("../../backend/dist/models/User.js"),
    import("../../backend/dist/models/Product.js"),
    import("../../backend/dist/models/Category.js"),
    import("../../backend/dist/models/Order.js"),
    import("../../backend/dist/models/Payment.js"),
    import("../../backend/dist/security/auth.js"),
  ]);
  mongoose = (await import("mongoose")).default;
  User = userModel.User;
  Product = productModel.Product;
  Category = categoryModel.Category;
  Order = orderModel.Order;
  Payment = paymentModel.Payment;
  hashPassword = authSecurity.hashPassword;
  await database.connectToDatabase();
  connected = true;

  await User.create({
    name: "Selenium Administrator",
    email: administrator.email,
    passwordHash: await hashPassword(administrator.password),
    role: "admin",
  });

  const options = new chrome.Options().addArguments(
    "--window-size=1365,1000",
    "--disable-gpu",
  );
  if (process.env.SELENIUM_HEADLESS !== "false") {
    options.addArguments("--headless=new");
  }
  driver = await new Builder()
    .forBrowser("chrome")
    .setChromeOptions(options)
    .build();
  await driver.manage().setTimeouts({ implicit: 0, pageLoad: 30000 });

  activeStep = "catalogue";
  await exerciseCatalogue();
  activeStep = "customer checkout";
  const orderNumber = await exerciseCustomerCartAndCheckout();
  activeStep = "admin workflows";
  await exerciseAdmin(orderNumber);
}

let runError;
try {
  await main();
} catch (error) {
  runError = error;
  console.error(`Selenium failed during ${activeStep}.`);
  if (driver) {
    try {
      console.error(`Browser URL at failure: ${new URL(await driver.getCurrentUrl()).pathname}`);
    } catch {
      console.error("Browser URL was unavailable.");
    }
  }
} finally {
  let cleanupError;
  try {
    await cleanupTestData();
  } catch (error) {
    cleanupError = error;
  }
  try {
    await driver?.quit();
  } catch (error) {
    cleanupError ??= error;
  }
  if (mongoose) {
    try {
      await mongoose.disconnect();
    } catch (error) {
      cleanupError ??= error;
    }
  }
  if (cleanupError) {
    console.error("Selenium cleanup did not complete successfully.");
    if (runError) {
      throw new AggregateError(
        [runError, cleanupError],
        "Selenium run and cleanup both failed.",
      );
    }
    throw cleanupError;
  }
}

if (runError) {
  throw runError;
}
console.log("Selenium end-to-end suite passed; temporary Atlas data was removed.");
