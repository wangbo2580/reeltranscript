import { test, expect } from "vitest";
import { measurementResponse, requiresChoice } from "./measurement-policy";

test("ordinary locations measure without a prompt", () => {
  for (const country of ["US", "IN", "AU", "JP", "SG", "NZ", "MX"]) {
    expect(requiresChoice({ country })).toBe(false);
  }
  expect(requiresChoice({country:"CA", regionCode:"ON"})).toBe(false);
});

test("positive region evidence takes precedence over missing country data", () => {
  for (const country of ["DE", "es", "FR", "IS", "NO", "LI", "GB", "CH", "TR", "CN", "VN"]) {
    expect(requiresChoice({ country })).toBe(true);
  }
  expect(requiresChoice({ country: "XX", isEUCountry: "1" })).toBe(true);
  expect(requiresChoice({ isEUCountry: true })).toBe(true);
  expect(requiresChoice({country:"CA",regionCode:"QC"})).toBe(true);
  expect(requiresChoice({country:"US",isEUCountry:"1"})).toBe(true);
});

test("unknown country or missing subdivision defaults to visit measurement", () => {
  expect(requiresChoice()).toBe(false);
  for (const country of ["", "T1", "XX", "ZZ", "CA"]) {
    expect(requiresChoice({ country })).toBe(false);
  }
});

test("no location data or shared cache on the public policy response", async () => {
  const response = measurementResponse({ country: "US", regionCode: "NY" });
  expect(await response.json()).toEqual({ ask: false });
  expect(response.headers.get("cache-control")).toContain("no-store");
  expect(response.headers.get("set-cookie")).toBeNull();
  expect(await measurementResponse().json()).toEqual({ ask: false });
});
