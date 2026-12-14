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

    if (!Bme688.readHumidityCalibration()) {
        printf`Humidity calibration FAILED\n`()
        return
    }

    printf`Humidity calibration SUCCESS\n`()

    Bme688.printCalibration()
    Bme688.printHumidityCalibration()

    if (!Bme688.configureHumidity()) {
        printf`Humidity configuration FAILED\n`()
        return
    }

    printf`Humidity configuration SUCCESS\n`()

    while (true) {

        printf`\n--- BME688 temperature and humidity ---\n`()

        if (Bme688.measureHumidity()) {

            let rawT = Bme688.getRawTemperature()
            let rawH = Bme688.getRawHumidity()

            let temp = Bme688.getTemperature()
            let hum = Bme688.getHumidity()

            printf`Raw temperature ADC: %d\n`(rawT)
            printf`Raw humidity ADC: %d\n`(rawH)

            // Format temperature.
            let magnitude: i32 = temp

            if (temp < 0)
                magnitude = -temp

            let tWhole: i32 = e$`magnitude / 100`
            let tFraction: i32 = e$`magnitude % 100`

            printf`Temperature: `()

            if (temp < 0)
                printf`-`()

            printf`%d.`(tWhole)

            if (tFraction < 10)
                printf`0`()

            printf`%d C\n`(tFraction)

            // Format humidity to two decimal places.
            let hWhole: u32 = e$`hum / 1000`
            let hFraction: u32 = e$`(hum % 1000) / 10`

            printf`Humidity: %d.`(hWhole)

            if (hFraction < 10)
                printf`0`()

            printf`%d RH\n`(hFraction)
        }
        else {
            printf`BME688 measurement FAILED\n`()
        }

        Common.BusyWait.wait(2000000)
    }
}