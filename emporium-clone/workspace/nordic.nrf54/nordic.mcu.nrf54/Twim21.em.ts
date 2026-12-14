import '@$$emscript'
export const $U = $declare('MODULE')
import * as Common from '@em.mcu/Common.em'
import * as $R from '@nordic.distro.nrf54/REGS.em'

var txd: u8
var rxd: u8

// Buffer for register writes
var txreg: u8
var txval: u8

export function init(): void {
    e$`NRF_TWIM21_S->ENABLE = 0`
    e$`NRF_TWIM21_S->INTENCLR = 0xffffffff`

    // Configure SDA (P1.12) and SCL (P1.11)
    // with open-drain drive and internal pull-ups.
    e$`NRF_P1_S->PIN_CNF[12] = (GPIO_PIN_CNF_DRIVE1_D1 << GPIO_PIN_CNF_DRIVE1_Pos) | (GPIO_PIN_CNF_PULL_Pullup << GPIO_PIN_CNF_PULL_Pos)`
    e$`NRF_P1_S->PIN_CNF[11] = (GPIO_PIN_CNF_DRIVE1_D1 << GPIO_PIN_CNF_DRIVE1_Pos) | (GPIO_PIN_CNF_PULL_Pullup << GPIO_PIN_CNF_PULL_Pos)`

    // Corrected pin assignments
    e$`NRF_TWIM21_S->PSEL.SDA = 0x2c`
    e$`NRF_TWIM21_S->PSEL.SCL = 0x2b`

    // 100 kHz I2C clock
    e$`NRF_TWIM21_S->FREQUENCY = TWIM_FREQUENCY_FREQUENCY_K100`

    Common.BusyWait.wait(100000)

    // Check idle bus levels
    let sda: u32 = e$`(NRF_P1_S->IN >> 12) & 1`
    let scl: u32 = e$`(NRF_P1_S->IN >> 11) & 1`

    printf`SDA idle: %x\n`(sda)
    printf`SCL idle: %x\n`(scl)
}

// Returns 0..255 on success, -1 on bus error or timeout.
export function readByte(address: u8, reg: u8): i32 {
    txd = reg
    rxd = 0
    e$`NRF_TWIM21_S->ENABLE = 6; NRF_TWIM21_S->ADDRESS = address; NRF_TWIM21_S->EVENTS_STOPPED = 0; NRF_TWIM21_S->EVENTS_ERROR = 0; NRF_TWIM21_S->EVENTS_LASTTX = 0; NRF_TWIM21_S->EVENTS_LASTRX = 0; NRF_TWIM21_S->ERRORSRC = 7`
    e$`NRF_TWIM21_S->DMA.TX.PTR = (uint32_t)&txd; NRF_TWIM21_S->DMA.TX.MAXCNT = 1; NRF_TWIM21_S->DMA.RX.PTR = (uint32_t)&rxd; NRF_TWIM21_S->DMA.RX.MAXCNT = 1`
    e$`NRF_TWIM21_S->SHORTS = TWIM_SHORTS_LASTTX_DMA_RX_START_Msk | TWIM_SHORTS_LASTRX_STOP_Msk; __DMB(); NRF_TWIM21_S->TASKS_DMA.TX.START = 1`
    for (const i of $range(1000)) {
        if (e$`NRF_TWIM21_S->EVENTS_ERROR != 0`) {
            let err: u32 = e$`NRF_TWIM21_S->ERRORSRC`
            printf`TWIM21 ERRORSRC: 0x%x\n`(err)
            break
        }
        if (e$`NRF_TWIM21_S->EVENTS_STOPPED != 0`) {
            let ok: bool_t = e$`NRF_TWIM21_S->ERRORSRC == 0 && NRF_TWIM21_S->DMA.RX.AMOUNT == 1`
            e$`__DMB(); NRF_TWIM21_S->SHORTS = 0; NRF_TWIM21_S->ENABLE = 0`
            if (ok) return rxd
            return -1
        }
        Common.BusyWait.wait(10)
    }

    let stopped: u32 = e$`NRF_TWIM21_S->EVENTS_STOPPED`
    let lasttx: u32 = e$`NRF_TWIM21_S->EVENTS_LASTTX`
    let lastrx: u32 = e$`NRF_TWIM21_S->EVENTS_LASTRX`
    let txamount: u32 = e$`NRF_TWIM21_S->DMA.TX.AMOUNT`
    let rxamount: u32 = e$`NRF_TWIM21_S->DMA.RX.AMOUNT`

    printf`STOPPED: 0x%x\n`(stopped)
    printf`LASTTX: 0x%x\n`(lasttx)
    printf`LASTRX: 0x%x\n`(lastrx)
    printf`TX AMOUNT: 0x%x\n`(txamount)
    printf`RX AMOUNT: 0x%x\n`(rxamount)

    e$`NRF_TWIM21_S->SHORTS = 0; NRF_TWIM21_S->TASKS_STOP = 1`
    for (const i of $range(1000)) {
        if (e$`NRF_TWIM21_S->EVENTS_STOPPED != 0`) break
        Common.BusyWait.wait(10)
    }
    e$`NRF_TWIM21_S->ENABLE = 0`
    return -1
}

// Returns true on success, false on bus error or timeout.
export function writeByte(address: u8, reg: u8, value: u8): bool_t {
    txreg = reg
    txval = value

    e$`uint8_t write_buf[2] = {txreg, txval}`

    // Enable TWIM21 and select the target sensor.
    e$`NRF_TWIM21_S->ENABLE = 6`
    e$`NRF_TWIM21_S->ADDRESS = address`

    // Clear previous events and errors.
    e$`NRF_TWIM21_S->EVENTS_STOPPED = 0`
    e$`NRF_TWIM21_S->EVENTS_ERROR = 0`
    e$`NRF_TWIM21_S->EVENTS_LASTTX = 0`
    e$`NRF_TWIM21_S->ERRORSRC = 7`

    // Configure EasyDMA for a two-byte write.
    e$`NRF_TWIM21_S->DMA.TX.PTR = (uint32_t)write_buf`
    e$`NRF_TWIM21_S->DMA.TX.MAXCNT = 2`

    // Automatically stop after transmitting both bytes.
    e$`NRF_TWIM21_S->SHORTS = TWIM_SHORTS_LASTTX_STOP_Msk`

    e$`__DMB()`
    e$`NRF_TWIM21_S->TASKS_DMA.TX.START = 1`

    for (const i of $range(1000)) {
        if (e$`NRF_TWIM21_S->EVENTS_ERROR != 0`) {
            let err: u32 = e$`NRF_TWIM21_S->ERRORSRC`
            printf`TWIM21 write error: 0x%x\n`(err)
            break
        }

        if (e$`NRF_TWIM21_S->EVENTS_STOPPED != 0`) {
            let ok: bool_t = e$`NRF_TWIM21_S->ERRORSRC == 0 && NRF_TWIM21_S->DMA.TX.AMOUNT == 2`

            e$`__DMB()`
            e$`NRF_TWIM21_S->SHORTS = 0`
            e$`NRF_TWIM21_S->ENABLE = 0`

            return ok
        }

        Common.BusyWait.wait(10)
    }

    // Recover from an error or timeout.
    e$`NRF_TWIM21_S->SHORTS = 0`
    e$`NRF_TWIM21_S->TASKS_STOP = 1`

    for (const i of $range(1000)) {
        if (e$`NRF_TWIM21_S->EVENTS_STOPPED != 0`) break
        Common.BusyWait.wait(10)
    }

    e$`NRF_TWIM21_S->ENABLE = 0`

    return false
}

// Number of valid bytes in the receive buffer.
var burstLength: u8

// Persistent RAM buffer for EasyDMA.
function burstBufferAddress(): u32 {
    e$`static uint8_t burst_buf[64]`
    return e$`(uint32_t)burst_buf`
}

// Read 1..64 consecutive registers.
// Returns true on success, false on error or timeout.
export function readBytes(address: u8, reg: u8, length: u8): bool_t {
    burstLength = 0

    if (length == 0 || length > 64) return false

    txd = reg
    let rxptr: u32 = burstBufferAddress()

    // Enable TWIM21 and select the sensor.
    e$`NRF_TWIM21_S->ENABLE = 6`
    e$`NRF_TWIM21_S->ADDRESS = address`

    // Clear previous events and errors.
    e$`NRF_TWIM21_S->EVENTS_STOPPED = 0`
    e$`NRF_TWIM21_S->EVENTS_ERROR = 0`
    e$`NRF_TWIM21_S->EVENTS_LASTTX = 0`
    e$`NRF_TWIM21_S->EVENTS_LASTRX = 0`
    e$`NRF_TWIM21_S->ERRORSRC = 7`

    // Transmit one register address.
    e$`NRF_TWIM21_S->DMA.TX.PTR = (uint32_t)&txd`
    e$`NRF_TWIM21_S->DMA.TX.MAXCNT = 1`

    // Receive multiple consecutive bytes.
    e$`NRF_TWIM21_S->DMA.RX.PTR = rxptr`
    e$`NRF_TWIM21_S->DMA.RX.MAXCNT = length`

    // Repeated START after TX, STOP after RX.
    e$`NRF_TWIM21_S->SHORTS = TWIM_SHORTS_LASTTX_DMA_RX_START_Msk | TWIM_SHORTS_LASTRX_STOP_Msk`

    e$`__DMB()`
    e$`NRF_TWIM21_S->TASKS_DMA.TX.START = 1`

    for (const i of $range(2000)) {
        if (e$`NRF_TWIM21_S->EVENTS_ERROR != 0`) {
            let err: u32 = e$`NRF_TWIM21_S->ERRORSRC`
            printf`TWIM21 burst read error: 0x%x\n`(err)
            break
        }

        if (e$`NRF_TWIM21_S->EVENTS_STOPPED != 0`) {
            let ok: bool_t = e$`NRF_TWIM21_S->ERRORSRC == 0 && NRF_TWIM21_S->DMA.TX.AMOUNT == 1 && NRF_TWIM21_S->DMA.RX.AMOUNT == length`

            e$`__DMB()`
            e$`NRF_TWIM21_S->SHORTS = 0`
            e$`NRF_TWIM21_S->ENABLE = 0`

            if (ok) burstLength = length

            return ok
        }

        Common.BusyWait.wait(10)
    }

    // Recover from an error or timeout.
    e$`NRF_TWIM21_S->SHORTS = 0`
    e$`NRF_TWIM21_S->TASKS_STOP = 1`

    for (const i of $range(1000)) {
        if (e$`NRF_TWIM21_S->EVENTS_STOPPED != 0`) break
        Common.BusyWait.wait(10)
    }

    e$`NRF_TWIM21_S->ENABLE = 0`

    return false
}

// Retrieve a byte from the last successful burst read.
// Returns -1 if the index is invalid.
export function getByte(index: u8): i32 {
    if (index >= burstLength) return -1

    let rxptr: u32 = burstBufferAddress()

    return e$`((volatile uint8_t*)rxptr)[index]`
}