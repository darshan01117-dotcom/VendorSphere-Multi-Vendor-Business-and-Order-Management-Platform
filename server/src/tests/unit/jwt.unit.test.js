import { parseDurationToMs, signAuthToken, verifyAuthToken } from "../../utils/jwt.js";

describe("Unit: JWT Signing, Verification & Duration Parsing", () => {
  test("signAuthToken issues verifiable token with sub and role claims", () => {
    const token = signAuthToken({ userId: "507f1f77bcf86cd799439011", role: "customer" });
    const decoded = verifyAuthToken(token);
    expect(decoded.sub).toBe("507f1f77bcf86cd799439011");
    expect(decoded.role).toBe("customer");
  });

  test("verifyAuthToken throws on tampered/invalid tokens", () => {
    expect(() => verifyAuthToken("invalid.jwt.token")).toThrow();
  });

  test("parseDurationToMs converts duration strings accurately", () => {
    expect(parseDurationToMs("15m")).toBe(15 * 60 * 1000);
    expect(parseDurationToMs("2h")).toBe(2 * 60 * 60 * 1000);
    expect(parseDurationToMs("7d")).toBe(7 * 24 * 60 * 60 * 1000);
  });
});
