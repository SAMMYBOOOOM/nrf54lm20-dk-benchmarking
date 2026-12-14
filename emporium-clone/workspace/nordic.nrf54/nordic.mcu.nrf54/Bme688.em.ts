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

// Factory pressure calibration coefficients.
var par_p1: u16
var par_p2: i16
var par_p3: i8
var par_p4: i16
var par_p5: i16
var par_p6: i8
var par_p7: i8
var par_p8: i16
var par_p9: i16
var par_p10: u8

// Factory gas heater calibration coefficients.
var par_gh1: i8
var par_gh2: i16
var par_gh3: i8

// Gas heater calibration parameters.
var res_heat_range: u8
var res_heat_val: i8
var range_sw_err: i8

// Sensor variant identifier.
var variant_id: u8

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

// Read and decode pressure calibration coefficients.
export function readPressureCalibration(): bool_t {

    // Registers 0x8e through 0x95.
    if (!Twim21.readBytes(0x76, 0x8e, 8))
        return false

    let p1l = Twim21.getByte(0)
    let p1h = Twim21.getByte(1)
    let p2l = Twim21.getByte(2)
    let p2h = Twim21.getByte(3)
    let p3r = Twim21.getByte(4)
    let p4l = Twim21.getByte(6)
    let p4h = Twim21.getByte(7)

    par_p1 = e$`(uint16_t)((p1h << 8) | p1l)`
    par_p2 = e$`(int16_t)((p2h << 8) | p2l)`
    par_p3 = e$`(int8_t)p3r`
    par_p4 = e$`(int16_t)((p4h << 8) | p4l)`

    // Registers 0x96 through 0x99.
    if (!Twim21.readBytes(0x76, 0x96, 4))
        return false

    let p5l = Twim21.getByte(0)
    let p5h = Twim21.getByte(1)
    let p7r = Twim21.getByte(2)
    let p6r = Twim21.getByte(3)

    par_p5 = e$`(int16_t)((p5h << 8) | p5l)`
    par_p7 = e$`(int8_t)p7r`
    par_p6 = e$`(int8_t)p6r`

    // Registers 0x9c through 0xa0.
    if (!Twim21.readBytes(0x76, 0x9c, 5))
        return false

    let p8l = Twim21.getByte(0)
    let p8h = Twim21.getByte(1)
    let p9l = Twim21.getByte(2)
    let p9h = Twim21.getByte(3)
    let p10r = Twim21.getByte(4)

    par_p8 = e$`(int16_t)((p8h << 8) | p8l)`
    par_p9 = e$`(int16_t)((p9h << 8) | p9l)`
    par_p10 = p10r

    return par_p1 != 0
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

export function printPressureCalibration(): void {

    printf`par_p1: %d\n`(par_p1)
    printf`par_p2: %d\n`(par_p2)
    printf`par_p3: %d\n`(par_p3)
    printf`par_p4: %d\n`(par_p4)
    printf`par_p5: %d\n`(par_p5)
    printf`par_p6: %d\n`(par_p6)
    printf`par_p7: %d\n`(par_p7)
    printf`par_p8: %d\n`(par_p8)
    printf`par_p9: %d\n`(par_p9)
    printf`par_p10: %d\n`(par_p10)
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

// Pressure measurement state.
// Compensated pressure is in Pascals.
var pressure: u32
var rawPressure: u32

// Gas resistance measurement state.
// Compensated gas resistance is in ohms.
var gasResistance: u32
var rawGasResistance: u32
var gasRange: u8

// Gas measurement validity flags.
var gasValid: bool_t
var heaterStable: bool_t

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

// Configure temperature, humidity and pressure.
export function configurePressure(): bool_t {

    // Reuse the temperature and humidity configuration.
    if (!configureHumidity())
        return false

    // Temperature oversampling x2.
    // Pressure oversampling x2.
    // Sleep mode.
    if (!Twim21.writeByte(0x76, 0x74, 0x48))
        return false

    let ctrlHum = Twim21.readByte(0x76, 0x72)
    let ctrlMeas = Twim21.readByte(0x76, 0x74)

    printf`CTRL_HUM: 0x%x\n`(ctrlHum)
    printf`CTRL_MEAS: 0x%x\n`(ctrlMeas)

    return ctrlHum == 0x02 && ctrlMeas == 0x48
}

// Bosch integer pressure compensation.
// Result is in Pascals.
// Returns zero if compensation fails.
function compensatePressure(adc: u32): u32 {

    let v1: i32 = e$`(t_fine >> 1) - 64000`

    let quarter: i32 = e$`v1 >> 2`

    let squared: i32 = e$`(int32_t)(((int64_t)quarter * quarter) >> 11)`

    let v2: i32 = e$`(int32_t)(((int64_t)squared * par_p6) >> 2)`

    v2 = e$`v2 + ((int32_t)v1 * par_p5 * 2)`

    v2 = e$`(v2 >> 2) + ((int32_t)par_p4 * 65536)`

    squared = e$`(int32_t)(((int64_t)quarter * quarter) >> 13)`

    let p3Term: i32 = e$`(int32_t)(((int64_t)squared * par_p3 * 32) >> 3)`

    let p2Term: i32 = e$`(int32_t)(((int64_t)par_p2 * v1) >> 1)`

    v1 = e$`(p3Term + p2Term) >> 18`

    v1 = e$`(int32_t)(((int64_t)(32768 + v1) * par_p1) >> 15)`

    // Prevent division by zero.
    if (v1 <= 0)
        return 0

    let p: i32 = e$`1048576 - (int32_t)adc`

    p = e$`(int32_t)(((int64_t)p - (v2 >> 12)) * 3125)`

    if (p >= 0x40000000)
        p = e$`(p / v1) * 2`
    else
        p = e$`(int32_t)(((int64_t)p * 2) / v1)`

    let pShift3: i32 = e$`p >> 3`

    squared = e$`(int32_t)(((int64_t)pShift3 * pShift3) >> 13)`

    v1 = e$`(int32_t)(((int64_t)par_p9 * squared) >> 12)`

    v2 = e$`(int32_t)(((int64_t)(p >> 2) * par_p8) >> 13)`

    let pShift8: i32 = e$`p >> 8`

    let v3: i32 = e$`(int32_t)(((int64_t)pShift8 * pShift8 * pShift8 * par_p10) >> 17)`

    p = e$`p + ((v1 + v2 + v3 + ((int32_t)par_p7 * 128)) >> 4)`

    if (p <= 0)
        return 0

    return e$`(uint32_t)p`
}

// Trigger and acquire temperature, humidity and pressure.
export function measurePressure(): bool_t {

    // Temperature x2, pressure x2, forced mode.
    if (!Twim21.writeByte(0x76, 0x74, 0x49))
        return false

    // Allow all three conversions to complete.
    Common.BusyWait.wait(40000)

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

    // Read pressure, temperature and humidity
    // in a single eight-byte transaction.
    if (!Twim21.readBytes(0x76, 0x1f, 8))
        return false

    let pMsb = Twim21.getByte(0)
    let pLsb = Twim21.getByte(1)
    let pXlsb = Twim21.getByte(2)

    let tMsb = Twim21.getByte(3)
    let tLsb = Twim21.getByte(4)
    let tXlsb = Twim21.getByte(5)

    let hMsb = Twim21.getByte(6)
    let hLsb = Twim21.getByte(7)

    // Assemble 20-bit pressure ADC.
    rawPressure = e$`((uint32_t)pMsb << 12) | ((uint32_t)pLsb << 4) | ((uint32_t)pXlsb >> 4)`

    // Assemble 20-bit temperature ADC.
    rawTemperature = e$`((uint32_t)tMsb << 12) | ((uint32_t)tLsb << 4) | ((uint32_t)tXlsb >> 4)`

    // Assemble 16-bit humidity ADC.
    rawHumidity = e$`((uint32_t)hMsb << 8) | hLsb`

    // Temperature compensation updates t_fine.
    temperature = compensateTemperature(rawTemperature)

    // Both depend on the updated temperature.
    humidity = compensateHumidity(rawHumidity)
    pressure = compensatePressure(rawPressure)

    return pressure != 0
}

export function getRawPressure(): u32 {
    return rawPressure
}

export function getPressure(): u32 {
    return pressure
}

// Read and decode gas heater calibration coefficients.
export function readGasCalibration(): bool_t {

    // Read sensor variant ID.
    let variant = Twim21.readByte(0x76, 0xf0)

    if (variant < 0)
        return false

    variant_id = e$`(uint8_t)variant`

    // Read gas heater calibration registers.
    if (!Twim21.readBytes(0x76, 0xeb, 4))
        return false

    let gh2l = Twim21.getByte(0)
    let gh2h = Twim21.getByte(1)
    let gh1r = Twim21.getByte(2)
    let gh3r = Twim21.getByte(3)

    par_gh1 = e$`(int8_t)gh1r`
    par_gh2 = e$`(int16_t)((gh2h << 8) | gh2l)`
    par_gh3 = e$`(int8_t)gh3r`

    // Read heater resistance calibration.
    let heatVal = Twim21.readByte(0x76, 0x00)
    let heatRange = Twim21.readByte(0x76, 0x02)
    let rangeError = Twim21.readByte(0x76, 0x04)

    if (heatVal < 0 || heatRange < 0 || rangeError < 0)
        return false

    res_heat_val = e$`(int8_t)heatVal`

    res_heat_range = e$`(uint8_t)((heatRange & 0x30) >> 4)`

    range_sw_err = e$`((int8_t)(rangeError & 0xf0)) / 16`

    return true
}

// Print gas heater calibration coefficients.
export function printGasCalibration(): void {

    printf`Variant ID: 0x%x\n`(variant_id)

    printf`par_gh1: %d\n`(par_gh1)
    printf`par_gh2: %d\n`(par_gh2)
    printf`par_gh3: %d\n`(par_gh3)

    printf`res_heat_range: %d\n`(res_heat_range)
    printf`res_heat_val: %d\n`(res_heat_val)
    printf`range_sw_err: %d\n`(range_sw_err)
}

export function getVariantId(): u8 {
    return variant_id
}

// Calculate heater resistance for a target temperature.
// Assume ambient temperature is 25 degrees Celsius,
// matching the Zephyr BME680 driver.
function calculateHeaterResistance(target: u16): u8 {

    if (target > 400)
        target = 400

    let v1: i32 = e$`((25 * (int32_t)par_gh3) / 1000) * 256`

    let v2: i32 = e$`((int32_t)par_gh2 + 154009) * target * 5`

    v2 = e$`v2 / 100`
    v2 = e$`(v2 + 3276800) / 10`
    v2 = e$`((int32_t)par_gh1 + 784) * v2`

    let v3: i32 = e$`v1 + (v2 / 2)`

    let v4: i32 = e$`v3 / (res_heat_range + 4)`

    let v5: i32 = e$`131 * (int32_t)res_heat_val + 65536`

    let resistance: i32 = e$`((v4 / v5) - 250) * 34`

    return e$`(uint8_t)((resistance + 50) / 100)`
}

// Encode heater duration in milliseconds.
function calculateGasWait(duration: u16): u8 {

    if (duration >= 0xfc0)
        return 0xff

    let factor: u8 = 0

    while (duration > 0x3f) {

        duration = e$`duration / 4`
        factor = factor + 1
    }

    return e$`(uint8_t)(duration + factor * 64)`
}

// Configure temperature, humidity, pressure and gas resistance.
export function configureGas(): bool_t {

    // Reuse the existing environmental configuration.
    if (!configurePressure())
        return false

    // Only support the BME688 HIGH gas sensor variant.
    if (variant_id != 0x01) {
        printf`Unsupported gas sensor variant\n`()
        return false
    }

    // Match the Zephyr heater configuration.
    let heaterResistance = calculateHeaterResistance(320)
    let heaterDuration = calculateGasWait(197)

    printf`Calculated RES_HEAT_0: 0x%x\n`(heaterResistance)
    printf`Calculated GAS_WAIT_0: 0x%x\n`(heaterDuration)

    // Humidity oversampling x1.
    if (!Twim21.writeByte(0x76, 0x72, 0x01))
        return false

    // Disable IIR filtering.
    if (!Twim21.writeByte(0x76, 0x75, 0x00))
        return false

    // Configure heater profile 0.
    if (!Twim21.writeByte(0x76, 0x5a, heaterResistance))
        return false

    if (!Twim21.writeByte(0x76, 0x64, heaterDuration))
        return false

    // Enable the gas heater.
    if (!Twim21.writeByte(0x76, 0x70, 0x00))
        return false

    // Enable HIGH variant gas measurement using profile 0.
    if (!Twim21.writeByte(0x76, 0x71, 0x20))
        return false

    // Temperature oversampling x2.
    // Pressure oversampling x16.
    // Sleep mode.
    if (!Twim21.writeByte(0x76, 0x74, 0x54))
        return false

    // Verify the configuration registers.
    let ctrlHum = Twim21.readByte(0x76, 0x72)
    let ctrlMeas = Twim21.readByte(0x76, 0x74)
    let ctrlGas0 = Twim21.readByte(0x76, 0x70)
    let ctrlGas1 = Twim21.readByte(0x76, 0x71)
    let resHeat = Twim21.readByte(0x76, 0x5a)
    let gasWait = Twim21.readByte(0x76, 0x64)
    let config = Twim21.readByte(0x76, 0x75)

    printf`CTRL_HUM: 0x%x\n`(ctrlHum)
    printf`CTRL_MEAS: 0x%x\n`(ctrlMeas)
    printf`CTRL_GAS_0: 0x%x\n`(ctrlGas0)
    printf`CTRL_GAS_1: 0x%x\n`(ctrlGas1)
    printf`RES_HEAT_0: 0x%x\n`(resHeat)
    printf`GAS_WAIT_0: 0x%x\n`(gasWait)
    printf`CONFIG: 0x%x\n`(config)

    return ctrlHum == 0x01 &&
        ctrlMeas == 0x54 &&
        ctrlGas0 == 0x00 &&
        ctrlGas1 == 0x20 &&
        resHeat == heaterResistance &&
        gasWait == heaterDuration &&
        config == 0x00
}

// Bosch HIGH variant gas resistance compensation.
// Result is in ohms.
function compensateGasResistance(adc: u32, range: u8): u32 {

    let v1: u32 = e$`262144UL >> range`

    let v2: i32 = e$`((int32_t)adc - 512) * 3 + 4096`

    if (v2 <= 0)
        return 0

    let result: u32 = e$`(10000UL * v1) / (uint32_t)v2`

    return e$`result * 100`
}

// Trigger and acquire temperature, humidity,
// pressure and gas resistance.
export function measureGas(): bool_t {

    gasValid = false
    heaterStable = false

    // Temperature oversampling x2.
    // Pressure oversampling x16.
    // Forced measurement mode.
    if (!Twim21.writeByte(0x76, 0x74, 0x55))
        return false

    // Wait for the environmental conversions
    // and gas heater operation to complete.
    let ready: bool_t = false

    for (const i of $range(500)) {

        Common.BusyWait.wait(1000)

        let status = Twim21.readByte(0x76, 0x1d)

        if (status < 0)
            return false

        // New data available, with both measurement
        // and gas measurement no longer active.
        if (e$`(status & 0x80) != 0 && (status & 0x60) == 0`) {
            ready = true
            break
        }
    }

    if (!ready) {
        printf`BME688 measurement timeout\n`()
        return false
    }

    // Read all four measurements in one transaction.
    // Registers 0x1f through 0x2d.
    if (!Twim21.readBytes(0x76, 0x1f, 15))
        return false

    // Pressure ADC registers.
    let pMsb = Twim21.getByte(0)
    let pLsb = Twim21.getByte(1)
    let pXlsb = Twim21.getByte(2)

    // Temperature ADC registers.
    let tMsb = Twim21.getByte(3)
    let tLsb = Twim21.getByte(4)
    let tXlsb = Twim21.getByte(5)

    // Humidity ADC registers.
    let hMsb = Twim21.getByte(6)
    let hLsb = Twim21.getByte(7)

    // HIGH variant gas ADC registers.
    let gMsb = Twim21.getByte(13)
    let gLsb = Twim21.getByte(14)

    // Assemble 20-bit pressure ADC.
    rawPressure = e$`((uint32_t)pMsb << 12) | ((uint32_t)pLsb << 4) | ((uint32_t)pXlsb >> 4)`

    // Assemble 20-bit temperature ADC.
    rawTemperature = e$`((uint32_t)tMsb << 12) | ((uint32_t)tLsb << 4) | ((uint32_t)tXlsb >> 4)`

    // Assemble 16-bit humidity ADC.
    rawHumidity = e$`((uint32_t)hMsb << 8) | hLsb`

    // Assemble 10-bit gas resistance ADC.
    rawGasResistance = e$`((uint32_t)gMsb << 2) | ((uint32_t)gLsb >> 6)`

    // Extract gas measurement range.
    gasRange = e$`(uint8_t)(gLsb & 0x0f)`

    // Extract gas measurement status flags.
    gasValid = e$`(gLsb & 0x20) != 0`
    heaterStable = e$`(gLsb & 0x10) != 0`

    // Compensate temperature first to update t_fine.
    temperature = compensateTemperature(rawTemperature)

    // Compensate humidity and pressure.
    humidity = compensateHumidity(rawHumidity)
    pressure = compensatePressure(rawPressure)

    // Only compensate valid gas measurements.
    gasResistance = 0

    if (gasValid && heaterStable) {
        gasResistance = compensateGasResistance(
            rawGasResistance, gasRange)
    }

    return pressure != 0 &&
        gasValid &&
        heaterStable &&
        gasResistance != 0
}

export function getGasResistance(): u32 {
    return gasResistance
}

export function getRawGasResistance(): u32 {
    return rawGasResistance
}

export function getGasRange(): u8 {
    return gasRange
}

export function isGasValid(): bool_t {
    return gasValid
}

export function isHeaterStable(): bool_t {
    return heaterStable
}