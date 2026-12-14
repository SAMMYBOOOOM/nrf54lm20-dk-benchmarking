import '@$$emscript'
export const $U = $declare('MODULE')

import * as Common from '@em.mcu/Common.em'
import * as Bme688 from '@nordic.mcu.nrf54/Bme688.em'

export function em$run() {

    let ok = Bme688.init()

    while (true) {
        printf`\n--- BME688 calibration test ---\n`()

        if (ok) {
            printf`Initialization: SUCCESS\n`()
            Bme688.printCalibration()
        }
        else {
            printf`Initialization: FAILED\n`()
        }

        Common.BusyWait.wait(2000000)
    }
}