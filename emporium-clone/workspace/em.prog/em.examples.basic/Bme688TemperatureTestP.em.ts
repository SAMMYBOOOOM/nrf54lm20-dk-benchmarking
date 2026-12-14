import '@$$emscript'
export const $U = $declare('MODULE')

import * as Common from '@em.mcu/Common.em'
import * as Bme688 from '@nordic.mcu.nrf54/Bme688.em'

export function em$run() {

    if (!Bme688.init()) {
        printf`BME688 initialization FAILED\n`()
        return
    }

    printf`BME688 initialization SUCCESS\n`()

    Bme688.printCalibration()

    if (!Bme688.configureTemperature()) {
        printf`Temperature configuration FAILED\n`()
        return
    }

    printf`Temperature configuration SUCCESS\n`()

    while (true) {

        printf`\n--- BME688 temperature measurement ---\n`()

        if (Bme688.measureTemperature()) {

            let raw = Bme688.getRawTemperature()
            let temp = Bme688.getTemperature()

            printf`Raw temperature ADC: %d\n`(raw)
            printf`Raw temperature hex: 0x%x\n`(raw)

            // Format fixed-point temperature.
            let magnitude: i32 = temp

            if (temp < 0)
                magnitude = -temp

            let whole: i32 = e$`magnitude / 100`
            let fraction: i32 = e$`magnitude % 100`

            printf`Temperature: `()

            if (temp < 0)
                printf`-`()

            printf`%d.`(whole)

            if (fraction < 10)
                printf`0`()

            printf`%d C\n`(fraction)
        }
        else {
            printf`Temperature measurement FAILED\n`()
        }

        Common.BusyWait.wait(2000000)
    }
}