import assert from "node:assert/strict";
import { randomBytes } from "node:crypto";
import { test } from "node:test";
import {
  clearSessionCookie,
  setSessionCookie,
} from "../../backend/dist/security/auth.js";

function getSetCookieHeader(writeCookie) {
  let header = "";
  writeCookie({
    append(name, value) {
      assert.equal(name, "Set-Cookie");
      header = value;
    },
  });
  return header;
}

function getCookieAttributes(header) {
  return header.split(";").slice(1).join(";").trim();
}

test("session cookies use cross-site attributes in production and clear consistently", () => {
  const originalNodeEnv = process.env.NODE_ENV;

  try {
    process.env.NODE_ENV = "production";

    const productionCookie = getSetCookieHeader((response) =>
      setSessionCookie(response, randomBytes(32).toString("base64url")),
    );
    assert.equal(productionCookie.startsWith("shopsmart_session="), true);
    assert.equal(
      getCookieAttributes(productionCookie),
      "HttpOnly; SameSite=None; Path=/api; Max-Age=43200; Secure",
    );

    const clearedCookie = getSetCookieHeader(clearSessionCookie);
    assert.equal(clearedCookie.startsWith("shopsmart_session="), true);
    assert.equal(
      getCookieAttributes(clearedCookie),
      "HttpOnly; SameSite=None; Path=/api; Max-Age=0; Secure",
    );

    process.env.NODE_ENV = "development";

    const developmentCookie = getSetCookieHeader((response) =>
      setSessionCookie(response, randomBytes(32).toString("base64url")),
    );
    assert.equal(developmentCookie.startsWith("shopsmart_session="), true);
    assert.equal(
      getCookieAttributes(developmentCookie),
      "HttpOnly; SameSite=Lax; Path=/api; Max-Age=43200",
    );
  } finally {
    if (originalNodeEnv === undefined) {
      delete process.env.NODE_ENV;
    } else {
      process.env.NODE_ENV = originalNodeEnv;
    }
  }
});
