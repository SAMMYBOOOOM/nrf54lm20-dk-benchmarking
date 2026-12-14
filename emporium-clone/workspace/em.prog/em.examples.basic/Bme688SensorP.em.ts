import '@$$emscript'
export const $U = $declare('MODULE')

import * as Common from '@em.mcu/Common.em'
import * as Bme688 from '@nordic.mcu.nrf54/Bme688.em'

// Print a signed value with two decimal places.
// Input is scaled by 100.
function printDecimal(value: i32): void {

    if (value < 0) {
        printf`-`()
        value = -value
    }

    let whole: i32 = e$`value / 100`
    let fraction: i32 = e$`value % 100`

    printf`%d.`(whole)

    if (fraction < 10)
        printf`0`()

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

    while (true) {

        if (!Bme688.measureGas()) {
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

        // Temporary delay for functional testing.
        // Replace with a low-power sleep before benchmarking.
        for (const i of $range(10)) {
            Common.BusyWait.wait(1000000)
        }
    }
}