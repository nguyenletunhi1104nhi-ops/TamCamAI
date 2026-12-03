import assert from "node:assert/strict";

import {
  calendarEventsOverlap,
  checkCalendarConflict,
  findFreeTime,
  getExplicitIsoDate,
  isDuplicateCalendarEvent,
  normalizeCalendarEventDraft,
  validateCalendarEvent,
} from "../src/utils/internalCalendarUtils.js";

assert.equal(getExplicitIsoDate("Tạo lịch họp ngày 2026-12-03 từ 09:00 đến 10:00"), "2026-12-03");
assert.equal(getExplicitIsoDate("Họp với Mai ngày 2027-01-02"), "2027-01-02");
assert.equal(getExplicitIsoDate("Tạo lịch ngày 2027-02-30"), "");
assert.equal(getExplicitIsoDate("Tạo lịch ngày 03/12/2026"), null);

function testValidation() {
  const event = normalizeCalendarEventDraft(
    {
      title: "Hoc IELTS Reading",
      startDate: "2026-08-17",
      startTime: "20:00",
      endTime: "21:15",
    },
    "user-1"
  );

  assert.equal(validateCalendarEvent(event).ok, true);

  const invalid = normalizeCalendarEventDraft(
    {
      title: "Sai gio",
      startDate: "2026-08-17",
      startTime: "21:00",
      endTime: "20:00",
    },
    "user-1"
  );

  assert.equal(validateCalendarEvent(invalid).ok, false);
}

function testConflictBoundaries() {
  const base = {
    id: "event-1",
    title: "Lam viec",
    startDate: "2026-08-17",
    endDate: "2026-08-17",
    startTime: "08:00",
    endTime: "09:00",
  };
  const touchesEnd = {
    title: "Hoc bai",
    startDate: "2026-08-17",
    endDate: "2026-08-17",
    startTime: "09:00",
    endTime: "10:00",
  };
  const overlaps = {
    title: "Hop nhom",
    startDate: "2026-08-17",
    endDate: "2026-08-17",
    startTime: "08:30",
    endTime: "09:30",
  };

  assert.equal(calendarEventsOverlap(base, touchesEnd), false);
  assert.equal(calendarEventsOverlap(base, overlaps), true);
  assert.equal(checkCalendarConflict(overlaps, [base]).hasConflict, true);
  assert.equal(checkCalendarConflict(touchesEnd, [base]).hasConflict, false);
}

function testDuplicateIdentity() {
  const event = normalizeCalendarEventDraft(
    {
      title: "Cham cong",
      startDate: "2026-08-17",
      startTime: "07:55",
      endTime: "08:05",
    },
    "user-1"
  );
  const same = { ...event, description: "Noi dung khac" };
  const differentTime = { ...event, startTime: "08:00", endTime: "08:10" };

  assert.equal(isDuplicateCalendarEvent(event, same, "user-1"), true);
  assert.equal(isDuplicateCalendarEvent(event, differentTime, "user-1"), false);
}

function testFreeTime() {
  const result = findFreeTime({
    dates: ["2026-08-17"],
    durationMinutes: 60,
    workStart: 8 * 60,
    workEnd: 12 * 60,
    events: [
      {
        startDate: "2026-08-17",
        startTime: "08:00",
        endTime: "09:00",
      },
      {
        startDate: "2026-08-17",
        startTime: "10:00",
        endTime: "11:00",
      },
    ],
  });

  assert.deepEqual(result.slots[0], {
    startDate: "2026-08-17",
    endDate: "2026-08-17",
    startTime: "09:00",
    endTime: "10:00",
  });
  assert.deepEqual(result.slots[1], {
    startDate: "2026-08-17",
    endDate: "2026-08-17",
    startTime: "11:00",
    endTime: "12:00",
  });
}

testValidation();
testConflictBoundaries();
testDuplicateIdentity();
testFreeTime();

console.log("PASS internal calendar utility tests");
