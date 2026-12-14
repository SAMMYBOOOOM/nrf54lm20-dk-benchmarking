import '@$$emscript'
export const $U = $declare('MODULE')

import * as Common from '@em.mcu/Common.em'
import * as Twim21 from '@nordic.mcu.nrf54/Twim21.em'

// Factory temperature calibration coefficients.
var par_t1: u16
var par_t2: i16
var par_t3: i8

// Read and decode temperature calibration coefficients.
export function readCalibration(): bool_t {

    // Read par_t2 and par_t3.
    if (!Twim21.readBytes(0x76, 0x8a, 3))
        return false

    let t2_lsb = Twim21.getByte(0)
    let t2_msb = Twim21.getByte(1)
    let t3_raw = Twim21.getByte(2)

    par_t2 = e$`(int16_t)((t2_msb << 8) | t2_lsb)`
    par_t3 = e$`(int8_t)t3_raw`

    // Read par_t1.
    if (!Twim21.readBytes(0x76, 0xe9, 2))
        return false

    let t1_lsb = Twim21.getByte(0)
    let t1_msb = Twim21.getByte(1)

    par_t1 = e$`(uint16_t)((t1_msb << 8) | t1_lsb)`

    return true
}

// Initialize the sensor.
export function init(): bool_t {
    Twim21.init()

    let id = Twim21.readByte(0x76, 0xd0)

    if (id != 0x61) {
        printf`BME688 chip ID check FAILED\n`()
        return false
    }

    // Software reset.
    if (!Twim21.writeByte(0x76, 0xe0, 0xb6)) {
        printf`BME688 reset FAILED\n`()
        return false
    }

    Common.BusyWait.wait(10000)

    if (Twim21.readByte(0x76, 0xd0) != 0x61)
        return false

    return readCalibration()
}

// Print stored calibration coefficients.
export function printCalibration(): void {
    printf`par_t1: %d\n`(par_t1)
    printf`par_t2: %d\n`(par_t2)
    printf`par_t3: %d\n`(par_t3)

    printf`par_t1 hex: 0x%x\n`(par_t1)
    printf`par_t2 hex: 0x%x\n`(par_t2)
    printf`par_t3 hex: 0x%x\n`(par_t3)
}