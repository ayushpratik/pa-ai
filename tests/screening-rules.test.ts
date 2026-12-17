import assert from "node:assert/strict";
import { test } from "node:test";
import {
  decide,
  normalizeCriteria,
  type Facts,
} from "../src/lib/screening-rules";

const criteria = normalizeCriteria({
  recordType: "person",
  gender: "male",
  schools: ["Indian Institute of Technology"],
  educationRule: "IIT or IIM",
  degrees: [],
  majors: [],
  gradYearFrom: 2012,
  gradYearTo: 2018,
  countries: ["ae"],
  titles: [],
  employers: [],
  other: ["strictly non-Muslim", "speaks Hindi"],
});

const match: Facts = {
  kind: "person",
  gender: "male",
  genderStated: true,
  countryCode: "AE",
  gradYear: 2015,
  education: "match",
  title: "unknown",
  employer: "unknown",
  other: "match",
};

const status = (facts: Partial<Facts>, type = "person") =>
  decide(criteria, type, { ...match, ...facts }).status;

test("religion is removed from criteria", () => {
  assert.deepEqual(criteria.other, ["speaks Hindi"]);
  assert.deepEqual(criteria.countries, ["AE"]);
});

test("gender", () => {
  assert.equal(status({}), "verified");
  assert.equal(status({ gender: "female" }), "rejected");
  assert.equal(status({ gender: null }), "flagged");
  assert.equal(status({ genderStated: false }), "flagged");
});

test("graduation year is inclusive", () => {
  assert.equal(status({ gradYear: 2011 }), "rejected");
  assert.equal(status({ gradYear: 2012 }), "verified");
  assert.equal(status({ gradYear: 2018 }), "verified");
  assert.equal(status({ gradYear: 2019 }), "rejected");
  assert.equal(status({ gradYear: null }), "flagged");
});

test("country and education", () => {
  assert.equal(status({ countryCode: "IN" }), "rejected");
  assert.equal(status({ education: "mismatch" }), "rejected");
  assert.equal(status({ education: "unknown" }), "flagged");
});

test("organisations never appear in a people search", () => {
  assert.equal(status({}, "organisation"), "rejected");
  assert.equal(status({ kind: "organisation" }), "rejected");
  assert.equal(decide(criteria, "company", null).status, "rejected");
});

test("a failed screening is never verified", () => {
  assert.equal(decide(criteria, "person", null).status, "flagged");
});
