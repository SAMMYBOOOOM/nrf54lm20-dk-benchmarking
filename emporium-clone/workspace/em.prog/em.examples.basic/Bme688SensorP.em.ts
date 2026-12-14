import '@$$emscript'
export const $U = $declare('MODULE')

import * as AlarmMgr from '@em.utils/AlarmMgr.em'
import * as FiberMgr from '@em.utils/FiberMgr.em'
import * as T from '@em.utils/TimeTypes.em'
import * as Bme688 from '@nordic.mcu.nrf54/Bme688.em'

const alarm = $config<AlarmMgr.Obj>()
const sensorF = $config<FiberMgr.Obj>()

// AlarmMgr uses quarter-second ticks, rounded down at scheduling.
// Two ticks give approximately 250–500 ms for the conversion.
var converting: bool_t = false
var retries: u8 = 0

export namespace em$meta {
    export function em$construct() {
        sensorF.$$val = FiberMgr.em$meta.create($cb(sensorFB))
        alarm.$$val = AlarmMgr.em$meta.create(sensorF)
    }
}

function printDecimal(value: i32): void {
    if (value < 0) {
        printf`-`()
        value = -value
    }
    let whole: i32 = e$`value / 100`
    let fraction: i32 = e$`value % 100`
    printf`%d.`(whole)
    if (fraction < 10) printf`0`()
    printf`%d`(fraction)
}

export function em$run() {
    if (!Bme688.init()) {
        printf`BME688 device not ready\n`()
        return
    }
    if (!Bme688.readHumidityCalibration()) {
        printf`Humidity calibration FAILED\n`()
        return
    }
    if (!Bme688.readPressureCalibration()) {
        printf`Pressure calibration FAILED\n`()
        return
    }
    if (!Bme688.readGasCalibration()) {
        printf`Gas calibration FAILED\n`()
        return
    }
    if (!Bme688.configureGas()) {
        printf`Gas configuration FAILED\n`()
        return
    }
    alarm.$$.wakeupAligned(T.Secs30p2_initMsecs(10_000))
    FiberMgr.run()
}

function sensorFB(a: arg_t) {
    if (!converting) {

        if (!Bme688.startGasMeasurement()) {
            printf`BME688 measurement failed\n`()
            return
        }

        converting = true
        retries = 0
        alarm.$$.wakeup(T.Secs30p2_initMsecs(500))
        return
    }

    let status = Bme688.gasMeasurementStatus()

    if (status == 0 && retries < 2) {
        retries = retries + 1
        alarm.$$.wakeup(T.Secs30p2_initMsecs(250))
        return
    }

    converting = false

    if (status == 0) {
        printf`BME688 measurement timeout\n`()
        return
    }

    if (status < 0 || !Bme688.readGasMeasurement()) {
        printf`BME688 measurement failed\n`()
        return
    }

    let temp: i32 = Bme688.getTemperature()
    let rawHum: u32 = Bme688.getHumidity()
    let hum: i32 = e$`(int32_t)((rawHum + 5) / 10)`
    let press: i32 = Bme688.getPressure()
    let gas: u32 = Bme688.getGasResistance()

    printf`Temperature: `()
    printDecimal(temp)
    printf` C\n`()

    printf`Humidity: `()
    printDecimal(hum)
    printf` %%\n`()

    printf`Pressure: `()
    printDecimal(press)
    printf` hPa\n`()

    printf`Gas resistance: %d ohm\n\n`(gas)

    alarm.$$.wakeupAligned(T.Secs30p2_initMsecs(10_000))
}