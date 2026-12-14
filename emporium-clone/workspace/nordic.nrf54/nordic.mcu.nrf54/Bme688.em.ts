import '@$$emscript'
export const $U = $declare('MODULE')

import * as Common from '@em.mcu/Common.em'
import * as Twim21 from '@nordic.mcu.nrf54/Twim21.em'

// Factory temperature calibration coefficients.
var par_t1: u16
var par_t2: i16
var par_t3: i8

// Factory humidity calibration coefficients.
var par_h1: u16
var par_h2: u16
var par_h3: i8
var par_h4: i8
var par_h5: i8
var par_h6: u8
var par_h7: i8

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

// Read and decode humidity calibration coefficients.
export function readHumidityCalibration(): bool_t {

    if (!Twim21.readBytes(0x76, 0xe1, 8))
        return false

    let e1 = Twim21.getByte(0)
    let e2 = Twim21.getByte(1)
    let e3 = Twim21.getByte(2)
    let e4 = Twim21.getByte(3)
    let e5 = Twim21.getByte(4)
    let e6 = Twim21.getByte(5)
    let e7 = Twim21.getByte(6)
    let e8 = Twim21.getByte(7)

    par_h1 = e$`(uint16_t)((e3 << 4) | (e2 & 0x0f))`
    par_h2 = e$`(uint16_t)((e1 << 4) | (e2 >> 4))`

    par_h3 = e$`(int8_t)e4`
    par_h4 = e$`(int8_t)e5`
    par_h5 = e$`(int8_t)e6`
    par_h6 = e$`(uint8_t)e7`
    par_h7 = e$`(int8_t)e8`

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

export function printHumidityCalibration(): void {

    printf`par_h1: %d\n`(par_h1)
    printf`par_h2: %d\n`(par_h2)
    printf`par_h3: %d\n`(par_h3)
    printf`par_h4: %d\n`(par_h4)
    printf`par_h5: %d\n`(par_h5)
    printf`par_h6: %d\n`(par_h6)
    printf`par_h7: %d\n`(par_h7)
}

// Temperature compensation state.
// Also required for future pressure and humidity compensation.
var t_fine: i32
var temperature: i32
var rawTemperature: u32

// Humidity measurement state.
// Compensated humidity is in thousandths of percent RH.
var humidity: u32
var rawHumidity: u32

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

// Configure combined temperature and humidity measurements.
export function configureHumidity(): bool_t {

    // Reuse the existing temperature configuration.
    if (!configureTemperature())
        return false

    // Humidity oversampling x2.
    if (!Twim21.writeByte(0x76, 0x72, 0x02))
        return false

    // Temperature oversampling x2.
    // Pressure disabled.
    // Sleep mode.
    if (!Twim21.writeByte(0x76, 0x74, 0x40))
        return false

    let ctrlHum = Twim21.readByte(0x76, 0x72)
    let ctrlMeas = Twim21.readByte(0x76, 0x74)

    printf`CTRL_HUM: 0x%x\n`(ctrlHum)
    printf`CTRL_MEAS: 0x%x\n`(ctrlMeas)

    return ctrlHum == 0x02 && ctrlMeas == 0x40
}

// Bosch integer humidity compensation.
// Result is in thousandths of percent relative humidity.
function compensateHumidity(adc: u32): u32 {

    let tempScaled: i32 = e$`((t_fine * 5) + 128) >> 8`

    let v1: i32 = e$`(int32_t)adc - ((int32_t)par_h1 * 16) - (((tempScaled * par_h3) / 100) >> 1)`

    let h4Term: i32 = e$`(tempScaled * par_h4) / 100`

    let h5Term: i32 = e$`(tempScaled * ((tempScaled * par_h5) / 100)) >> 6`

    h5Term = e$`h5Term / 100`

    let v2: i32 = e$`((int32_t)par_h2 * (h4Term + h5Term + 16384)) >> 10`

    let v3: i32 = e$`v1 * v2`

    let v4: i32 = e$`(((int32_t)par_h6 * 128) + ((tempScaled * par_h7) / 100)) >> 4`

    let v5: i32 = e$`((v3 >> 14) * (v3 >> 14)) >> 10`

    let v6: i32 = e$`(v4 * v5) >> 1`

    let result: i32 = e$`(((v3 + v6) >> 10) * 1000) >> 12`

    // Clamp to the physical range of 0–100% RH.
    if (result < 0)
        result = 0

    if (result > 100000)
        result = 100000

    return e$`(uint32_t)result`
}

// Trigger and acquire temperature and humidity.
export function measureHumidity(): bool_t {

    // Trigger a forced-mode measurement.
    if (!Twim21.writeByte(0x76, 0x74, 0x41))
        return false

    // Allow both conversions to complete.
    Common.BusyWait.wait(30000)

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

    // Read temperature and humidity in one transaction.
    if (!Twim21.readBytes(0x76, 0x22, 5))
        return false

    let tMsb = Twim21.getByte(0)
    let tLsb = Twim21.getByte(1)
    let tXlsb = Twim21.getByte(2)

    let hMsb = Twim21.getByte(3)
    let hLsb = Twim21.getByte(4)

    // Assemble 20-bit temperature ADC.
    rawTemperature = e$`((uint32_t)tMsb << 12) | ((uint32_t)tLsb << 4) | ((uint32_t)tXlsb >> 4)`

    // Assemble 16-bit humidity ADC.
    rawHumidity = e$`((uint32_t)hMsb << 8) | hLsb`

    // Temperature must be compensated first.
    temperature = compensateTemperature(rawTemperature)

    // Humidity compensation uses the updated t_fine.
    humidity = compensateHumidity(rawHumidity)

    return true
}

export function getRawHumidity(): u32 {
    return rawHumidity
}

export function getHumidity(): u32 {
    return humidity
}