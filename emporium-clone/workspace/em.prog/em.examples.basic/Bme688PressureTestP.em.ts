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

    if (!Bme688.readPressureCalibration()) {
        printf`Pressure calibration FAILED\n`()
        return
    }

    printf`Pressure calibration SUCCESS\n`()

    Bme688.printPressureCalibration()

    if (!Bme688.configurePressure()) {
        printf`Pressure configuration FAILED\n`()
        return
    }

    printf`Pressure configuration SUCCESS\n`()

    while (true) {

        printf`\n--- BME688 environmental measurement ---\n`()

        if (Bme688.measurePressure()) {

            let rawT = Bme688.getRawTemperature()
            let rawH = Bme688.getRawHumidity()
            let rawP = Bme688.getRawPressure()

            let temp = Bme688.getTemperature()
            let hum = Bme688.getHumidity()
            let press = Bme688.getPressure()

            printf`Raw temperature ADC: %d\n`(rawT)
            printf`Raw humidity ADC: %d\n`(rawH)
            printf`Raw pressure ADC: %d\n`(rawP)

            // Temperature in degrees Celsius.
            let magnitude: i32 = temp

            if (temp < 0)
                magnitude = -temp

            let tWhole: i32 = e$`magnitude / 100`
            let tFrac: i32 = e$`magnitude % 100`

            printf`Temperature: `()

            if (temp < 0)
                printf`-`()

            printf`%d.`(tWhole)

            if (tFrac < 10)
                printf`0`()

            printf`%d C\n`(tFrac)

            // Humidity in percent RH.
            let hWhole: u32 = e$`hum / 1000`
            let hFrac: u32 = e$`(hum % 1000) / 10`

            printf`Humidity: %d.`(hWhole)

            if (hFrac < 10)
                printf`0`()

            printf`%d RH\n`(hFrac)

            // Convert pressure from Pa to hPa.
            let pWhole: u32 = e$`press / 100`
            let pFrac: u32 = e$`press % 100`

            printf`Pressure: %d.`(pWhole)

            if (pFrac < 10)
                printf`0`()

            printf`%d hPa\n`(pFrac)

            printf`Pressure: %d Pa\n`(press)
        }
        else {
            printf`Environmental measurement FAILED\n`()
        }

        Common.BusyWait.wait(2000000)
    }
}