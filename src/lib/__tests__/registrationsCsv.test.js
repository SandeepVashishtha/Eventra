import { buildRegistrationsCSV } from "../api";

const attendee = (overrides = {}) => ({
  id: "r1",
  name: "Asha Rao",
  email: "asha@example.com",
  role: "Attendee",
  location: "Chennai",
  registeredAt: "2026-12-01",
  checkedIn: true,
  checkInTime: "2026-12-02 10:00",
  ...overrides,
});

const dataRow = (csv) => csv.split("\n")[1];

describe("buildRegistrationsCSV", () => {
  test("neutralises cells that a spreadsheet would run as a formula", () => {
    const csv = buildRegistrationsCSV({
      attendees: [
        attendee({
          name: '=HYPERLINK("http://evil.test","x")',
          role: "+1+1",
          location: "@SUM(A1)",
          email: "-2+3@example.com",
        }),
      ],
    });

    const row = dataRow(csv);
    expect(row).toContain(`"'=HYPERLINK(""http://evil.test"",""x"")"`);
    expect(row).toContain(`"'+1+1"`);
    expect(row).toContain(`"'@SUM(A1)"`);
    expect(row).toContain(`"'-2+3@example.com"`);
  });

  test("catches a formula hidden behind leading whitespace", () => {
    const row = dataRow(buildRegistrationsCSV({ attendees: [attendee({ name: "  =1+1" })] }));
    expect(row).toContain(`"'  =1+1"`);
  });

  test("keeps commas inside an email in one column", () => {
    const row = dataRow(buildRegistrationsCSV({ attendees: [attendee({ email: '"a,b"@example.com' })] }));
    expect(row).toContain(`"""a,b""@example.com"`);
  });

  test("does not crash when optional text fields are missing", () => {
    const row = dataRow(
      buildRegistrationsCSV({ attendees: [attendee({ name: null, role: undefined, location: undefined })] })
    );
    expect(row.startsWith(`"r1","",`)).toBe(true);
  });

  test("leaves ordinary values readable", () => {
    const row = dataRow(buildRegistrationsCSV({ attendees: [attendee()] }));
    expect(row).toBe(
      `"r1","Asha Rao","asha@example.com","Attendee","Chennai","2026-12-01","Yes","2026-12-02 10:00"`
    );
  });
});
