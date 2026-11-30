// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { officeTypeOf, isHotline, tierOf, duplicateKey } = require("./offices");

const r = (name, type, municipality, phone = "0917") => ({ name, type, municipality, phone });

test("old free-text tags map onto the Refer-to-office types", () => {
  assert.equal(officeTypeOf(r("Bambang Rescue", "mdrrmo", "Bambang")), "MDRRMO");
  assert.equal(officeTypeOf(r("Bambang Rescue", "disaster", "Bambang")), "MDRRMO");
  assert.equal(officeTypeOf(r("Bambang Station", "fire", "Bambang")), "BFP");
  assert.equal(officeTypeOf(r("Bambang Station", "police", "Bambang")), "PNP");
  assert.equal(officeTypeOf(r("NV Provincial Hospital", "medical", "Bambang")), "MHO");
  assert.equal(officeTypeOf(r("Rural clinic", "health", "Bambang")), "MHO");
  assert.equal(officeTypeOf(r("Town engineering", "infrastructure", "Bambang")), "MEO");
  assert.equal(officeTypeOf(r("DPWH Nueva Vizcaya DEO", "infrastructure", "All")), "DPWH");
  assert.equal(officeTypeOf(r("National Emergency Hotline", "general", "All")), "Other");
  assert.equal(officeTypeOf(r("Something", "", "Bambang")), "Other");
});

test("the abbreviation in the name wins; an explicit officeType wins over both", () => {
  assert.equal(officeTypeOf(r("MDRRMO / PDRRMO", "disaster", "Aritao")), "MDRRMO");
  assert.equal(officeTypeOf(r("PDRRMO Nueva Vizcaya", "disaster", "All")), "PDRRMO");
  assert.equal(officeTypeOf(r("NDRRMC Operations Center", "disaster", "All")), "Other");
  assert.equal(officeTypeOf(r("BFP Bambang Fire Station", "general", "Bambang")), "BFP");
  assert.equal(officeTypeOf({ ...r("Bambang Fire", "fire", "Bambang"), officeType: "MSWDO" }), "MSWDO");
  assert.equal(officeTypeOf({ ...r("x", "bfp", "Bambang") }), "BFP");
});

test("hotlines are told apart from offices", () => {
  assert.equal(isHotline(r("NDRRMC Hotline", "disaster", "All")), true);
  assert.equal(isHotline(r("National Emergency Hotline", "general", "All", "911")), true);
  assert.equal(isHotline(r("DPWH – Region II Hotline", "infrastructure", "All")), true);
  assert.equal(isHotline(r("NDRRMC Operations Center", "disaster", "All")), false);
  assert.equal(isHotline(r("BFP Bambang", "fire", "Bambang")), false);
});

test("tiers: the town's own offices, provincial, regional / national", () => {
  assert.equal(tierOf(r("BFP Bambang", "fire", "Bambang")), "municipal");
  assert.equal(tierOf(r("MDRRMO / PDRRMO", "disaster", "Aritao")), "municipal");
  assert.equal(tierOf(r("PDRRMO Nueva Vizcaya", "disaster", "Bayombong")), "provincial");
  assert.equal(tierOf(r("NV Provincial Hospital", "medical", "Bambang")), "provincial");
  assert.equal(tierOf(r("Nueva Vizcaya Prov. Hospital", "medical", "Bayombong")), "provincial");
  assert.equal(tierOf(r("DPWH Nueva Vizcaya DEO", "infrastructure", "All")), "provincial");
  assert.equal(tierOf(r("NDRRMC Operations Center", "disaster", "All")), "regional");
  assert.equal(tierOf(r("DPWH – Region II Hotline", "infrastructure", "All")), "regional");
});

test("the duplicates seen in Bambang share a key; distinct offices don't", () => {
  const same = (a, b) => duplicateKey(a) === duplicateKey(b);
  assert.ok(same(r("BFP Bambang", "fire", "Bambang"), r("BFP Bambang Fire Station", "fire", "Bambang")));
  assert.ok(same(r("MDRRMO Bambang", "disaster", "Bambang"), r("MDRRMO Bambang", "mdrrmo", "Bambang")));
  assert.ok(same(r("NDRRMC Hotline", "disaster", "All"), r("NDRRMC Operations Center", "disaster", "All")));
  assert.ok(same(r("NV Provincial Hospital", "medical", "Bambang"), r("Nueva Vizcaya Prov. Hospital", "medical", "Bayombong")));
  assert.ok(same(r("PDRRMO Nueva Vizcaya", "disaster", "All"), r("PDRRMO Nueva Vizcaya", "disaster", "Bayombong")));

  assert.ok(!same(r("BFP Bambang", "fire", "Bambang"), r("BFP Solano", "fire", "Solano")));
  assert.ok(!same(r("BFP Bambang", "fire", "Bambang"), r("PNP Bambang", "police", "Bambang")));
  assert.ok(!same(r("National Emergency Hotline", "general", "All"), r("NDRRMC Hotline", "disaster", "All")));
  assert.ok(!same(r("DPWH – Region II Hotline", "infrastructure", "All"), r("DPWH Nueva Vizcaya DEO", "infrastructure", "All")));
  assert.ok(!same(r("Dupax District Hospital", "medical", "Dupax del Norte"), r("Kasibu Municipal Hospital", "medical", "Kasibu")));
  assert.ok(!same(r("Diadi Emergency Hospital", "medical", "Diadi"), r("Diadi Clinic", "medical", "Diadi")));
});
