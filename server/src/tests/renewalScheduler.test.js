jest.mock("../config/db", () => ({ query: jest.fn() }));
jest.mock("../services/desk", () => ({ latest: "FROM subscriptions s JOIN clients c ON c.id=s.client_id LEFT JOIN holds h ON h.subscription_id=s.id WHERE c.is_active=1", reminders: jest.fn() }));
const pool = require("../config/db");
const { reminders } = require("../services/desk");
const { runRenewalScan, startRenewalScheduler } = require("../services/renewalScheduler");

beforeEach(() => jest.clearAllMocks());
test("creates persistent in-app notices without mail credentials", async () => {
  pool.query.mockResolvedValue([{ affectedRows: 2 }]);
  expect(await runRenewalScan({ gymId: 17, sendEmail: false })).toEqual({ created: 2, emailConfigured: false });
  expect(pool.query.mock.calls[0][0]).toMatch(/INSERT IGNORE INTO renewal_notices/);
  expect(pool.query.mock.calls[0][0]).toMatch(/h.subscription_id IS NULL/);
  expect(pool.query.mock.calls[0][1]).toEqual([17,17]);
  expect(reminders).not.toHaveBeenCalled();
});
test("only runs the existing opt-in email worker when delivery is enabled", async () => {
  pool.query.mockResolvedValue([{ affectedRows: 0 }]);
  await runRenewalScan({ sendEmail: true });
  expect(reminders).toHaveBeenCalledWith(null);
});
test("startup scans immediately, and a running scan cannot overlap the next tick", async () => {
  jest.useFakeTimers();
  const output = jest.spyOn(console, "log").mockImplementation(() => {});
  let finish;
  const scan = jest.fn().mockImplementationOnce(() => new Promise(resolve => { finish = resolve; }))
    .mockResolvedValue({ created: 0 });
  const stop = startRenewalScheduler({ intervalMs: 1000, scan });
  try {
    await jest.advanceTimersByTimeAsync(0);
    expect(scan).toHaveBeenCalledTimes(1);
    await jest.advanceTimersByTimeAsync(5000);
    expect(scan).toHaveBeenCalledTimes(1);
    finish({ created: 1 });
    await jest.advanceTimersByTimeAsync(1000);
    expect(scan).toHaveBeenCalledTimes(2);
    await stop();
    await jest.advanceTimersByTimeAsync(3000);
    expect(scan).toHaveBeenCalledTimes(2);
  } finally {
    await stop();
    output.mockRestore();
    jest.useRealTimers();
  }
});
