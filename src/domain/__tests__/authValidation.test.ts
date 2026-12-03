import {
  isValidEmail,
  isValidPassword,
  normalizeEmail,
  passwordsMatch,
} from "../authValidation";

describe("normalizeEmail", () => {
  it("trims whitespace and lowercases", () => {
    expect(normalizeEmail("  User@Example.com  ")).toBe("user@example.com");
  });
});

describe("isValidEmail", () => {
  it("accepts a well-formed email", () => {
    expect(isValidEmail("a@b.co")).toBe(true);
  });

  it("accepts an email with surrounding whitespace and mixed case", () => {
    expect(isValidEmail("  Name@Example.COM  ")).toBe(true);
  });

  it("rejects a string with no @", () => {
    expect(isValidEmail("name.example.com")).toBe(false);
  });

  it("rejects a string with no dot", () => {
    expect(isValidEmail("name@examplecom")).toBe(false);
  });

  it("rejects a string that is too short", () => {
    expect(isValidEmail("a@.c")).toBe(false);
  });

  it("rejects an empty string", () => {
    expect(isValidEmail("")).toBe(false);
  });

  it("rejects multiple @ characters", () => {
    expect(isValidEmail("a@b@c.com")).toBe(false);
  });

  it("rejects internal whitespace within the local part", () => {
    expect(isValidEmail("na me@example.com")).toBe(false);
  });

  it("rejects internal whitespace within the domain", () => {
    expect(isValidEmail("name@exam ple.com")).toBe(false);
  });

  it("rejects a missing local part", () => {
    expect(isValidEmail("@example.com")).toBe(false);
  });

  it("rejects a missing domain entirely", () => {
    expect(isValidEmail("name@")).toBe(false);
  });

  it("rejects a domain with no dot", () => {
    expect(isValidEmail("name@examplecom")).toBe(false);
  });

  it("accepts a legitimate plus-addressed email", () => {
    expect(isValidEmail("name+tag@example.com")).toBe(true);
  });

  it("accepts a legitimate subdomain", () => {
    expect(isValidEmail("name@mail.example.co.uk")).toBe(true);
  });
});

describe("isValidPassword", () => {
  it("rejects passwords shorter than the minimum", () => {
    expect(isValidPassword("12345")).toBe(false);
  });

  it("accepts a password at exactly the minimum length", () => {
    expect(isValidPassword("123456")).toBe(true);
  });

  it("accepts a longer password", () => {
    expect(isValidPassword("a-much-longer-password")).toBe(true);
  });
});

describe("passwordsMatch", () => {
  it("returns true when both fields are identical and non-empty", () => {
    expect(passwordsMatch("secret1", "secret1")).toBe(true);
  });

  it("returns false when the fields differ", () => {
    expect(passwordsMatch("secret1", "secret2")).toBe(false);
  });

  it("returns false when both fields are empty", () => {
    expect(passwordsMatch("", "")).toBe(false);
  });
});
