// Copyright (c) 2026 Project Vizcaya Team. All rights reserved.
// One Vizcaya. Use is governed by the LICENSE file at the repository root.

"use strict";

const { test } = require("node:test");
const assert = require("node:assert/strict");
const { officeTypeOf, isHotline, tierOf, duplicateKey, seedId, keepOrder, carriedPhone } = require("./offices");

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

test("seedId is the id Sync Responder Directory gives an entry", () => {
  assert.equal(seedId(r("NDRRMC Hotline", "disaster", "All")), "all_disaster_ndrrmc_hotline");
  assert.equal(seedId(r("BFP Bambang", "fire", "Bambang")), "bambang_fire_bfp_bambang");
  assert.equal(seedId(r("PNP Alfonso Castañeda", "police", "Alfonso Castañeda")), "alfonso_casta_eda_police_pnp_alfonso_casta_eda");
});

test("the record kept for each decided duplicate pair (responder-duplicates.md)", () => {
  const keep = (...rs) => [...rs].sort(keepOrder)[0].id;
  const seeded = (name, type, municipality, phone, verified = true) =>
    ({ ...r(name, type, municipality, phone), verified, id: seedId(r(name, type, municipality)) });
  // Old web_admin static list, imported with random ids; no verified field.
  const old = (id, name, type, municipality, phone) => ({ ...r(name, type, municipality, phone), id });

  assert.equal(keep(old("Xq3kVb81Lm0pQr7sTu2W", "BFP Bambang Fire Station", "fire", "Bambang", "(078) 321-3022"),
    seeded("BFP Bambang", "fire", "Bambang", "09175444946")), "bambang_fire_bfp_bambang");
  assert.equal(keep(old("Ab9cDe8FgH7iJk6LmN5o", "MDRRMO Bambang", "mdrrmo", "Bambang", "09065630944"),
    seeded("MDRRMO Bambang", "disaster", "Bambang", "09560193138")), "bambang_disaster_mdrrmo_bambang");
  assert.equal(keep(seeded("NDRRMC Hotline", "disaster", "All", "09178990098"),
    seeded("NDRRMC Operations Center", "disaster", "All", "02-8911-5061")), "all_disaster_ndrrmc_operations_center");
});

test("keep order: verified, then the seeded record, then a confirmed number, then the fuller name", () => {
  const rec = (id, extra) => ({ ...r("BFP Bambang", "fire", "Bambang", "0917"), id, ...extra });
  const first = (...rs) => [...rs].sort(keepOrder)[0].id;
  assert.equal(first(rec("a", { verified: false }), rec("b", { verified: true, phone: "0917 #" })), "b");
  assert.equal(first(rec("hand", { verified: true, name: "BFP Bambang Fire Station Main" }),
    rec("bambang_fire_bfp_bambang", { verified: true })), "bambang_fire_bfp_bambang");
  // An old import's unconfirmed number (no "#") doesn't beat the seeded placeholder.
  assert.equal(first(rec("Old1", { name: "BFP Bambang Fire Station", phone: "(078) 321-3022" }),
    rec("bambang_fire_bfp_bambang", { verified: false, phone: "09171112222 #" })), "bambang_fire_bfp_bambang");
  assert.equal(first(rec("a", { phone: "0917 #" }), rec("b", {})), "b");
  assert.equal(first(rec("a", { name: "BFP Bambang" }), rec("b", { name: "BFP Bambang Fire Station" })), "b");
  assert.equal(first(rec("b", {}), rec("a", {})), "a");
});

test("a merge carries over only a verified hotline's number, as the kept record's second number", () => {
  const ops = { ...r("NDRRMC Operations Center", "disaster", "All", "02-8911-5061"), verified: true };
  const hotline = { ...r("NDRRMC Hotline", "disaster", "All", "09178990098"), verified: true };
  assert.equal(carriedPhone(ops, hotline), "09178990098");
  // Already there (the directory sync now sets it), or another second number: nothing.
  assert.equal(carriedPhone({ ...ops, altPhone: "09178990098" }, hotline), null);
  assert.equal(carriedPhone({ ...ops, altPhone: "0917000" }, hotline), null);
  assert.equal(carriedPhone({ ...ops, phone: "09178990098" }, hotline), null);
  // Not verified, unconfirmed, or not a hotline (an old import's number may be wrong).
  assert.equal(carriedPhone(ops, { ...hotline, verified: false }), null);
  assert.equal(carriedPhone(ops, { ...hotline, phone: "09178990098 #" }), null);
  assert.equal(carriedPhone({ ...r("MDRRMO Bambang", "disaster", "Bambang", "09560193138"), verified: true },
    { ...r("MDRRMO Bambang", "mdrrmo", "Bambang", "09065630944"), verified: true }), null);
});
