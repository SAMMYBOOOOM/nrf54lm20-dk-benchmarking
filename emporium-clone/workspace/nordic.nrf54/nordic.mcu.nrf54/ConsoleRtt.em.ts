import '@$$emscript'
export const $U = $declare('MODULE', ConsoleUartI)
import * as ConsoleUartI from '@em.hal/ConsoleUartI.em'

// SEGGER RTT-compatible single up-channel, nonblocking skip mode.
// The symbol is namespaced by the EM compiler; locate it with nm -C.
e$`struct RttUp { const char* name; char* buffer; uint32_t size; volatile uint32_t wr; volatile uint32_t rd; uint32_t flags; }`
e$`struct RttControl { char id[16]; int32_t upCount; int32_t downCount; RttUp up; }`
e$`static char rtt_buffer[1024]`
e$`static RttControl _SEGGER_RTT`
e$`static_assert(sizeof(RttUp) == 24 && sizeof(RttControl) == 48, "RTT ABI")`

export function em$startup(): void {
    e$`_SEGGER_RTT.upCount = 1; _SEGGER_RTT.downCount = 0; _SEGGER_RTT.up.name = "Terminal"; _SEGGER_RTT.up.buffer = rtt_buffer; _SEGGER_RTT.up.size = sizeof(rtt_buffer); _SEGGER_RTT.up.wr = 0; _SEGGER_RTT.up.rd = 0; _SEGGER_RTT.up.flags = 0`
    e$`__DMB(); __builtin_memcpy(_SEGGER_RTT.id, "SEGGER RTT", 11); __DMB()`
}

export function flush(): void { }

export function put(data: u8): void {
    e$`uint32_t w = _SEGGER_RTT.up.wr; uint32_t next = (w + 1) % sizeof(rtt_buffer); if (next != _SEGGER_RTT.up.rd) { rtt_buffer[w] = (char)data; __DMB(); _SEGGER_RTT.up.wr = next; }`
}
