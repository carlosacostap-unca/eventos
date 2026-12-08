import { describe, expect, it, vi } from "vitest";
vi.mock("server-only", () => ({}));
import { certificateBatchSlot } from "./scheduled-certificates";

const event = { inicio: "2026-12-08T09:10:00-03:00", fin: "2026-12-08T10:10:00-03:00" };
const at = (time: string) => Date.parse("2026-12-08T" + time + "-03:00");
describe("turnos de emisión por evento", () => {
  it("toma el inicio del evento como primer turno y usa intervalos de 15 minutos", () => {
    expect(certificateBatchSlot(event, at("09:09:59"))).toBeNull();
    expect(certificateBatchSlot(event, at("09:10:00"))).toBe(at("09:10:00"));
    expect(certificateBatchSlot(event, at("09:24:59"))).toBe(at("09:10:00"));
    expect(certificateBatchSlot(event, at("09:26:03"))).toBe(at("09:25:00"));
  });
  it("incluye el turno de cierre aunque el reloj lo observe unos segundos después", () => {
    expect(certificateBatchSlot(event, at("11:10:00"))).toBe(at("11:10:00"));
    expect(certificateBatchSlot(event, at("11:10:07"), at("11:09:58"))).toBe(at("11:10:00"));
    expect(certificateBatchSlot(event, at("11:11:00"))).toBeNull();
  });
  it("recoge los pendientes al finalizar la ventana aunque el último intervalo sea más corto", () => {
    const uneven = { ...event, fin: "2026-12-08T10:17:00-03:00" };
    expect(certificateBatchSlot(uneven, at("11:16:55"))).toBe(at("11:10:00"));
    expect(certificateBatchSlot(uneven, at("11:17:05"), at("11:16:55"))).toBe(at("11:17:00"));
    expect(certificateBatchSlot(uneven, at("11:25:00"))).toBeNull();
  });
});
