import assert from "node:assert/strict";
import test from "node:test";

import { canManage, canView, getRoleLabel } from "../lib/permissions";

const admin = { role: "ADMIN" as const };
const teacher = { role: "TEACHER" as const };

test("role labels are localized", () => {
  assert.equal(getRoleLabel("ADMIN"), "管理员");
  assert.equal(getRoleLabel("TEACHER"), "教师");
});

test("admin can view and manage every checked resource", () => {
  assert.equal(canView(admin, "dashboard"), true);
  assert.equal(canManage(admin, "student", "delete"), true);
  assert.equal(canManage(admin, "announcement", "create"), true);
});

test("teacher can view all dashboard modules and only review allowed records", () => {
  assert.equal(canView(teacher, "students"), true);
  assert.equal(canView(teacher, "assistant"), true);
  assert.equal(canManage(teacher, "application", "review"), true);
  assert.equal(canManage(teacher, "registration", "review"), true);
  assert.equal(canManage(teacher, "fund", "review"), true);
  assert.equal(canManage(teacher, "student", "create"), false);
  assert.equal(canManage(teacher, "club", "delete"), false);
  assert.equal(canManage(teacher, "announcement", "delete"), false);
});
