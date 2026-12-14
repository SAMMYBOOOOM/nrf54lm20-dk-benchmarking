import '@$$emscript'
export const $U = $declare('MODULE')

import * as Bme688 from '@nordic.mcu.nrf54/Bme688.em'

export function em$run() {

    printf`--- BME688 gas configuration test ---\n`()

    if (!Bme688.init()) {
        printf`BME688 initialization FAILED\n`()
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

    Bme688.printGasCalibration()

    if (!Bme688.configureGas()) {
        printf`Gas configuration FAILED\n`()
        return
    }

    printf`Gas configuration SUCCESS\n`()

}