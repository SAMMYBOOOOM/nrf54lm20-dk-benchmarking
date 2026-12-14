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

// Temperature compensation state.
// Also required for future pressure and humidity compensation.
var t_fine: i32
var temperature: i32
var rawTemperature: u32

// Configure temperature-only measurements.
export function configureTemperature(): bool_t {

    // Disable humidity oversampling.
    if (!Twim21.writeByte(0x76, 0x72, 0x00))
        return false

    // Disable gas measurements and heater.
    if (!Twim21.writeByte(0x76, 0x70, 0x08))
        return false

    if (!Twim21.writeByte(0x76, 0x71, 0x00))
        return false

    // Disable IIR filtering.
    if (!Twim21.writeByte(0x76, 0x75, 0x00))
        return false

    // Temperature oversampling x2.
    // Pressure oversampling disabled.
    // Sleep mode.
    if (!Twim21.writeByte(0x76, 0x74, 0x40))
        return false

    // Verify configuration register.
    let ctrl = Twim21.readByte(0x76, 0x74)

    printf`CTRL_MEAS: 0x%x\n`(ctrl)

    return ctrl == 0x40
}

// Bosch integer temperature compensation.
// Result is in hundredths of a degree Celsius.
function compensateTemperature(adc: u32): i32 {

    let v1: i32 = e$`((int32_t)adc >> 3) - ((int32_t)par_t1 << 1)`

    let v2: i32 = e$`(int32_t)(((int64_t)v1 * par_t2) >> 11)`

    let half: i32 = e$`v1 >> 1`

    let squared: i32 = e$`(int32_t)(((int64_t)half * half) >> 12)`

    let v3: i32 = e$`(int32_t)(((int64_t)squared * par_t3 * 16) >> 14)`

    t_fine = v2 + v3

    return e$`(t_fine * 5 + 128) >> 8`
}

// Trigger and acquire a temperature measurement.
export function measureTemperature(): bool_t {

    // Temperature oversampling x2, forced mode.
    if (!Twim21.writeByte(0x76, 0x74, 0x41))
        return false

    // Allow the conversion to complete.
    Common.BusyWait.wait(20000)

    // Wait for new data.
    let ready: bool_t = false

    for (const i of $range(100)) {

        let status = Twim21.readByte(0x76, 0x1d)

        if (status < 0)
            return false

        if (e$`(status & 0x80) != 0 && (status & 0x20) == 0`) {
            ready = true
            break
        }

        Common.BusyWait.wait(1000)
    }

    if (!ready) {
        printf`BME688 measurement timeout\n`()
        return false
    }

    // Read the three temperature ADC registers.
    if (!Twim21.readBytes(0x76, 0x22, 3))
        return false

    let msb = Twim21.getByte(0)
    let lsb = Twim21.getByte(1)
    let xlsb = Twim21.getByte(2)

    // Assemble the 20-bit ADC value.
    rawTemperature = e$`((uint32_t)msb << 12) | ((uint32_t)lsb << 4) | ((uint32_t)xlsb >> 4)`

    temperature = compensateTemperature(rawTemperature)

    return true
}

export function getRawTemperature(): u32 {
    return rawTemperature
}

export function getTemperature(): i32 {
    return temperature
}